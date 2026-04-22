// Enhanced Products API routes for marketplace
const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

// ============================================
// GET ALL PRODUCTS (with advanced filtering)
// ============================================

router.get('/', async (req, res) => {
    try {
        const {
            category,
            search,
            min_price,
            max_price,
            seller_id,
            brand,
            sort = 'newest',
            page = 1,
            limit = 20,
            is_featured
        } = req.query;

        let query = `
            SELECT p.*, s.shop_name as seller_name, s.rating as seller_rating,
                   (SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = TRUE LIMIT 1) as primary_image
            FROM products p
            LEFT JOIN sellers s ON p.seller_id = s.id
            WHERE p.status = 'active'
        `;
        const params = [];

        // Category filter
        if (category && category !== 'all') {
            query += ' AND p.category = ?';
            params.push(category);
        }

        // Search filter
        if (search) {
            query += ' AND (p.name LIKE ? OR p.description LIKE ? OR p.brand LIKE ? OR p.sku LIKE ?)';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm, searchTerm);
        }

        // Price range filter
        if (min_price) {
            query += ' AND p.price >= ?';
            params.push(parseFloat(min_price));
        }
        if (max_price) {
            query += ' AND p.price <= ?';
            params.push(parseFloat(max_price));
        }

        // Seller filter
        if (seller_id) {
            query += ' AND p.seller_id = ?';
            params.push(seller_id);
        }

        // Brand filter
        if (brand) {
            query += ' AND p.brand = ?';
            params.push(brand);
        }

        // Featured filter
        if (is_featured === 'true') {
            query += ' AND p.is_featured = TRUE';
        }

        // Sorting
        switch (sort) {
            case 'price_asc':
                query += ' ORDER BY p.price ASC';
                break;
            case 'price_desc':
                query += ' ORDER BY p.price DESC';
                break;
            case 'popular':
                query += ' ORDER BY p.sales_count DESC, p.views DESC';
                break;
            case 'rating':
                query += ' ORDER BY p.rating DESC, p.review_count DESC';
                break;
            case 'newest':
            default:
                query += ' ORDER BY p.created_at DESC';
        }

        // Pagination
        const offset = (parseInt(page) - 1) * parseInt(limit);
        query += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const [products] = await db.query(query, params);

        // Get total count for pagination
        let countQuery = 'SELECT COUNT(*) as total FROM products p WHERE p.status = "active"';
        const countParams = [];

        if (category && category !== 'all') {
            countQuery += ' AND p.category = ?';
            countParams.push(category);
        }
        if (search) {
            countQuery += ' AND (p.name LIKE ? OR p.description LIKE ? OR p.brand LIKE ?)';
            const searchTerm = `%${search}%`;
            countParams.push(searchTerm, searchTerm, searchTerm);
        }

        const [countResult] = await db.query(countQuery, countParams);
        const total = countResult[0].total;

        res.json({
            products,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });

    } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).json({ error: 'Failed to fetch products' });
    }
});

// ============================================
// GET SINGLE PRODUCT (with full details)
// ============================================

router.get('/:id', async (req, res) => {
    try {
        // Get product details
        const [products] = await db.query(`
            SELECT p.*, s.id as seller_id, s.shop_name, s.shop_logo, s.rating as seller_rating, s.total_orders as seller_total_orders
            FROM products p
            LEFT JOIN sellers s ON p.seller_id = s.id
            WHERE p.id = ?
        `, [req.params.id]);

        if (products.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }

        const product = products[0];

        // Get product images
        const [images] = await db.query(
            'SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC',
            [req.params.id]
        );

        // Get product variations
        const [variations] = await db.query(
            'SELECT * FROM product_variations WHERE product_id = ?',
            [req.params.id]
        );

        // Get product reviews (latest 5)
        const [reviews] = await db.query(`
            SELECT pr.*, u.fullname as user_name, u.profile_image as user_image
            FROM product_reviews pr
            LEFT JOIN users u ON pr.user_id = u.id
            WHERE pr.product_id = ? AND pr.status = 'approved'
            ORDER BY pr.created_at DESC
            LIMIT 5
        `, [req.params.id]);

        // Update view count
        await db.query('UPDATE products SET views = views + 1 WHERE id = ?', [req.params.id]);

        res.json({
            ...product,
            images,
            variations,
            reviews
        });

    } catch (error) {
        console.error('Error fetching product:', error);
        res.status(500).json({ error: 'Failed to fetch product' });
    }
});

// ============================================
// GET FEATURED PRODUCTS
// ============================================

router.get('/featured/list', async (req, res) => {
    try {
        const [products] = await db.query(`
            SELECT p.*, s.shop_name,
                   (SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = TRUE LIMIT 1) as primary_image
            FROM products p
            LEFT JOIN sellers s ON p.seller_id = s.id
            WHERE p.is_featured = TRUE AND p.status = 'active'
            ORDER BY p.created_at DESC
            LIMIT 12
        `);

        res.json(products);

    } catch (error) {
        console.error('Error fetching featured products:', error);
        res.status(500).json({ error: 'Failed to fetch featured products' });
    }
});

// ============================================
// GET PRODUCT VARIATIONS
// ============================================

router.get('/:id/variations', async (req, res) => {
    try {
        const [variations] = await db.query(
            'SELECT * FROM product_variations WHERE product_id = ?',
            [req.params.id]
        );

        res.json(variations);

    } catch (error) {
        console.error('Error fetching variations:', error);
        res.status(500).json({ error: 'Failed to fetch variations' });
    }
});

// ============================================
// GET PRODUCT IMAGES
// ============================================

router.get('/:id/images', async (req, res) => {
    try {
        const [images] = await db.query(
            'SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC',
            [req.params.id]
        );

        res.json(images);

    } catch (error) {
        console.error('Error fetching images:', error);
        res.status(500).json({ error: 'Failed to fetch images' });
    }
});

// ============================================
// GET PRODUCT REVIEWS
// ============================================

router.get('/:id/reviews', async (req, res) => {
    try {
        const { page = 1, limit = 10, sort = 'newest' } = req.query;

        let orderBy = 'pr.created_at DESC';
        if (sort === 'highest') orderBy = 'pr.rating DESC, pr.created_at DESC';
        if (sort === 'lowest') orderBy = 'pr.rating ASC, pr.created_at DESC';
        if (sort === 'helpful') orderBy = 'pr.helpful_count DESC, pr.created_at DESC';

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const [reviews] = await db.query(`
            SELECT pr.*, u.fullname as user_name, u.profile_image as user_image
            FROM product_reviews pr
            LEFT JOIN users u ON pr.user_id = u.id
            WHERE pr.product_id = ? AND pr.status = 'approved'
            ORDER BY ${orderBy}
            LIMIT ? OFFSET ?
        `, [req.params.id, parseInt(limit), offset]);

        // Get total count
        const [countResult] = await db.query(
            'SELECT COUNT(*) as total FROM product_reviews WHERE product_id = ? AND status = "approved"',
            [req.params.id]
        );

        // Get rating breakdown
        const [ratingBreakdown] = await db.query(`
            SELECT rating, COUNT(*) as count
            FROM product_reviews
            WHERE product_id = ? AND status = 'approved'
            GROUP BY rating
            ORDER BY rating DESC
        `, [req.params.id]);

        res.json({
            reviews,
            total: countResult[0].total,
            pages: Math.ceil(countResult[0].total / parseInt(limit)),
            ratingBreakdown
        });

    } catch (error) {
        console.error('Error fetching reviews:', error);
        res.status(500).json({ error: 'Failed to fetch reviews' });
    }
});

// ============================================
// ADD PRODUCT REVIEW (requires authentication)
// ============================================

router.post('/:id/reviews', authenticateToken, async (req, res) => {
    try {
        const { rating, title, comment, images } = req.body;

        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ error: 'Rating must be between 1 and 5' });
        }

        // Check if product exists
        const [products] = await db.query('SELECT id FROM products WHERE id = ?', [req.params.id]);
        if (products.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }

        // Check if user has already reviewed this product
        const [existing] = await db.query(
            'SELECT id FROM product_reviews WHERE product_id = ? AND user_id = ?',
            [req.params.id, req.user.id]
        );

        if (existing.length > 0) {
            return res.status(409).json({ error: 'You have already reviewed this product' });
        }

        // Check if user has purchased this product (for verified purchase badge)
        const [purchases] = await db.query(`
            SELECT oi.id
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.id
            WHERE o.user_id = ? AND oi.product_id = ? AND o.status = 'delivered'
            LIMIT 1
        `, [req.user.id, req.params.id]);

        const isVerifiedPurchase = purchases.length > 0;

        const [result] = await db.query(
            'INSERT INTO product_reviews (product_id, user_id, rating, title, comment, images, is_verified_purchase, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [req.params.id, req.user.id, rating, title, comment, images ? JSON.stringify(images) : null, isVerifiedPurchase, 'pending']
        );

        // Update product rating and review count
        await updateProductRating(req.params.id);

        res.status(201).json({
            message: 'Review submitted successfully and pending approval',
            reviewId: result.insertId
        });

    } catch (error) {
        console.error('Error adding review:', error);
        res.status(500).json({ error: 'Failed to add review' });
    }
});

// ============================================
// MARK REVIEW AS HELPFUL
// ============================================

router.post('/:productId/reviews/:reviewId/helpful', authenticateToken, async (req, res) => {
    try {
        await db.query(
            'UPDATE product_reviews SET helpful_count = helpful_count + 1 WHERE id = ? AND product_id = ?',
            [req.params.reviewId, req.params.productId]
        );

        res.json({ message: 'Review marked as helpful' });

    } catch (error) {
        console.error('Error marking review as helpful:', error);
        res.status(500).json({ error: 'Failed to mark review as helpful' });
    }
});

// ============================================
// GET RELATED PRODUCTS
// ============================================

router.get('/:id/related', async (req, res) => {
    try {
        const [products] = await db.query('SELECT category FROM products WHERE id = ?', [req.params.id]);

        if (products.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }

        const category = products[0].category;

        const [related] = await db.query(`
            SELECT p.*, s.shop_name,
                   (SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = TRUE LIMIT 1) as primary_image
            FROM products p
            LEFT JOIN sellers s ON p.seller_id = s.id
            WHERE p.category = ? AND p.id != ? AND p.status = 'active'
            ORDER BY p.rating DESC, p.sales_count DESC
            LIMIT 8
        `, [category, req.params.id]);

        res.json(related);

    } catch (error) {
        console.error('Error fetching related products:', error);
        res.status(500).json({ error: 'Failed to fetch related products' });
    }
});

// ============================================
// GET AVAILABLE BRANDS
// ============================================

router.get('/filters/brands', async (req, res) => {
    try {
        const [brands] = await db.query(`
            SELECT DISTINCT brand, COUNT(*) as count
            FROM products
            WHERE status = 'active' AND brand IS NOT NULL AND brand != ''
            GROUP BY brand
            ORDER BY count DESC, brand ASC
        `);

        res.json(brands);

    } catch (error) {
        console.error('Error fetching brands:', error);
        res.status(500).json({ error: 'Failed to fetch brands' });
    }
});

// ============================================
// GET AVAILABLE CATEGORIES WITH COUNTS
// ============================================

router.get('/filters/categories', async (req, res) => {
    try {
        const [categories] = await db.query(`
            SELECT category, COUNT(*) as count
            FROM products
            WHERE status = 'active'
            GROUP BY category
            ORDER BY count DESC, category ASC
        `);

        res.json(categories);

    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
});

// ============================================
// HELPER FUNCTIONS
// ============================================

async function updateProductRating(productId) {
    try {
        const [stats] = await db.query(`
            SELECT AVG(rating) as avg_rating, COUNT(*) as review_count
            FROM product_reviews
            WHERE product_id = ? AND status = 'approved'
        `, [productId]);

        await db.query(
            'UPDATE products SET rating = ?, review_count = ? WHERE id = ?',
            [stats[0].avg_rating || 0, stats[0].review_count || 0, productId]
        );
    } catch (error) {
        console.error('Error updating product rating:', error);
    }
}

module.exports = router;
