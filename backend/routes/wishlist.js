// Wishlist Routes
const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

// ============================================
// GET USER WISHLIST
// ============================================

router.get('/', authenticateToken, async (req, res) => {
    try {
        const [items] = await db.query(`
            SELECT w.id as wishlist_id, w.created_at as added_at,
                   p.id, p.name, p.price, p.compare_price, p.stock, p.status,
                   s.shop_name,
                   (SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = TRUE LIMIT 1) as primary_image
            FROM wishlists w
            JOIN products p ON w.product_id = p.id
            LEFT JOIN sellers s ON p.seller_id = s.id
            WHERE w.user_id = ?
            ORDER BY w.created_at DESC
        `, [req.user.id]);

        res.json(items);

    } catch (error) {
        console.error('Error fetching wishlist:', error);
        res.status(500).json({ error: 'Failed to fetch wishlist' });
    }
});

// ============================================
// ADD PRODUCT TO WISHLIST
// ============================================

router.post('/', authenticateToken, async (req, res) => {
    try {
        const { product_id } = req.body;

        if (!product_id) {
            return res.status(400).json({ error: 'Product ID is required' });
        }

        // Check if product exists
        const [products] = await db.query(
            'SELECT id FROM products WHERE id = ? AND status = "active"',
            [product_id]
        );

        if (products.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }

        // Check if already in wishlist
        const [existing] = await db.query(
            'SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?',
            [req.user.id, product_id]
        );

        if (existing.length > 0) {
            return res.status(409).json({ error: 'Product already in wishlist' });
        }

        const [result] = await db.query(
            'INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)',
            [req.user.id, product_id]
        );

        res.status(201).json({
            message: 'Product added to wishlist',
            wishlistId: result.insertId
        });

    } catch (error) {
        console.error('Error adding to wishlist:', error);
        res.status(500).json({ error: 'Failed to add to wishlist' });
    }
});

// ============================================
// REMOVE PRODUCT FROM WISHLIST
// ============================================

router.delete('/:productId', authenticateToken, async (req, res) => {
    try {
        const [result] = await db.query(
            'DELETE FROM wishlists WHERE user_id = ? AND product_id = ?',
            [req.user.id, req.params.productId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Product not in wishlist' });
        }

        res.json({ message: 'Product removed from wishlist' });

    } catch (error) {
        console.error('Error removing from wishlist:', error);
        res.status(500).json({ error: 'Failed to remove from wishlist' });
    }
});

// ============================================
// CHECK IF PRODUCT IN WISHLIST
// ============================================

router.get('/check/:productId', authenticateToken, async (req, res) => {
    try {
        const [items] = await db.query(
            'SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?',
            [req.user.id, req.params.productId]
        );

        res.json({ inWishlist: items.length > 0 });

    } catch (error) {
        console.error('Error checking wishlist:', error);
        res.status(500).json({ error: 'Failed to check wishlist' });
    }
});

// ============================================
// CLEAR WISHLIST
// ============================================

router.delete('/', authenticateToken, async (req, res) => {
    try {
        await db.query('DELETE FROM wishlists WHERE user_id = ?', [req.user.id]);

        res.json({ message: 'Wishlist cleared' });

    } catch (error) {
        console.error('Error clearing wishlist:', error);
        res.status(500).json({ error: 'Failed to clear wishlist' });
    }
});

module.exports = router;
