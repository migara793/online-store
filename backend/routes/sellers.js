// Seller/Vendor Management Routes
const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

// ============================================
// SELLER REGISTRATION
// ============================================

router.post('/register', authenticateToken,
    [
        body('shop_name').trim().isLength({ min: 3 }),
        body('shop_description').optional().trim(),
        body('business_type').isIn(['individual', 'company'])
    ],
    async (req, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            // Check if user role is seller
            const [users] = await db.query('SELECT role FROM users WHERE id = ?', [req.user.id]);
            if (users.length === 0 || users[0].role !== 'seller') {
                return res.status(403).json({ error: 'Only users with seller role can register as sellers' });
            }

            // Check if seller profile already exists
            const [existing] = await db.query('SELECT id FROM sellers WHERE user_id = ?', [req.user.id]);
            if (existing.length > 0) {
                return res.status(409).json({ error: 'Seller profile already exists' });
            }

            const { shop_name, shop_description, shop_logo, business_type, business_license, tax_id } = req.body;

            const [result] = await db.query(
                'INSERT INTO sellers (user_id, shop_name, shop_description, shop_logo, business_type, business_license, tax_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [req.user.id, shop_name, shop_description, shop_logo, business_type, business_license, tax_id, 'pending']
            );

            res.status(201).json({
                message: 'Seller registration submitted for approval',
                sellerId: result.insertId
            });

        } catch (error) {
            console.error('Seller registration error:', error);
            res.status(500).json({ error: 'Seller registration failed' });
        }
    }
);

// ============================================
// GET SELLER PROFILE
// ============================================

router.get('/profile', authenticateToken, async (req, res) => {
    try {
        const [sellers] = await db.query(
            'SELECT * FROM sellers WHERE user_id = ?',
            [req.user.id]
        );

        if (sellers.length === 0) {
            return res.status(404).json({ error: 'Seller profile not found' });
        }

        res.json(sellers[0]);

    } catch (error) {
        console.error('Error fetching seller profile:', error);
        res.status(500).json({ error: 'Failed to fetch seller profile' });
    }
});

// ============================================
// UPDATE SELLER PROFILE
// ============================================

router.put('/profile', authenticateToken, async (req, res) => {
    try {
        const { shop_name, shop_description, shop_logo, shop_banner, business_type, business_license, tax_id } = req.body;

        const [sellers] = await db.query('SELECT id FROM sellers WHERE user_id = ?', [req.user.id]);
        if (sellers.length === 0) {
            return res.status(404).json({ error: 'Seller profile not found' });
        }

        await db.query(
            'UPDATE sellers SET shop_name = ?, shop_description = ?, shop_logo = ?, shop_banner = ?, business_type = ?, business_license = ?, tax_id = ? WHERE user_id = ?',
            [shop_name, shop_description, shop_logo, shop_banner, business_type, business_license, tax_id, req.user.id]
        );

        res.json({ message: 'Seller profile updated successfully' });

    } catch (error) {
        console.error('Error updating seller profile:', error);
        res.status(500).json({ error: 'Failed to update seller profile' });
    }
});

// ============================================
// GET SELLER DASHBOARD STATS
// ============================================

router.get('/dashboard/stats', authenticateToken, async (req, res) => {
    try {
        const [sellers] = await db.query('SELECT id FROM sellers WHERE user_id = ?', [req.user.id]);
        if (sellers.length === 0) {
            return res.status(404).json({ error: 'Seller profile not found' });
        }

        const sellerId = sellers[0].id;

        // Total products
        const [productCount] = await db.query(
            'SELECT COUNT(*) as count FROM products WHERE seller_id = ?',
            [sellerId]
        );

        // Total orders
        const [orderCount] = await db.query(
            'SELECT COUNT(DISTINCT order_id) as count FROM order_items WHERE seller_id = ?',
            [sellerId]
        );

        // Total revenue
        const [revenue] = await db.query(
            'SELECT SUM(seller_payout) as total FROM order_items WHERE seller_id = ? AND status IN ("delivered", "shipped")',
            [sellerId]
        );

        // Pending orders
        const [pendingOrders] = await db.query(
            'SELECT COUNT(DISTINCT order_id) as count FROM order_items WHERE seller_id = ? AND status = "pending"',
            [sellerId]
        );

        // Active products
        const [activeProducts] = await db.query(
            'SELECT COUNT(*) as count FROM products WHERE seller_id = ? AND status = "active"',
            [sellerId]
        );

        // Low stock products
        const [lowStockProducts] = await db.query(
            'SELECT COUNT(*) as count FROM products WHERE seller_id = ? AND stock <= low_stock_threshold AND status = "active"',
            [sellerId]
        );

        res.json({
            totalProducts: productCount[0].count,
            activeProducts: activeProducts[0].count,
            totalOrders: orderCount[0].count,
            pendingOrders: pendingOrders[0].count,
            totalRevenue: revenue[0].total || 0,
            lowStockProducts: lowStockProducts[0].count
        });

    } catch (error) {
        console.error('Error fetching seller stats:', error);
        res.status(500).json({ error: 'Failed to fetch statistics' });
    }
});

// ============================================
// GET SELLER PRODUCTS
// ============================================

router.get('/products', authenticateToken, async (req, res) => {
    try {
        const [sellers] = await db.query('SELECT id FROM sellers WHERE user_id = ?', [req.user.id]);
        if (sellers.length === 0) {
            return res.status(404).json({ error: 'Seller profile not found' });
        }

        const [products] = await db.query(
            'SELECT * FROM products WHERE seller_id = ? ORDER BY created_at DESC',
            [sellers[0].id]
        );

        res.json(products);

    } catch (error) {
        console.error('Error fetching seller products:', error);
        res.status(500).json({ error: 'Failed to fetch products' });
    }
});

// ============================================
// ADD SELLER PRODUCT
// ============================================

router.post('/products', authenticateToken,
    [
        body('name').trim().notEmpty(),
        body('price').isFloat({ min: 0 }),
        body('category').trim().notEmpty(),
        body('stock').optional().isInt({ min: 0 })
    ],
    async (req, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const [sellers] = await db.query('SELECT id, status FROM sellers WHERE user_id = ?', [req.user.id]);
            if (sellers.length === 0) {
                return res.status(404).json({ error: 'Seller profile not found' });
            }

            if (sellers[0].status !== 'approved') {
                return res.status(403).json({ error: 'Seller account must be approved before adding products' });
            }

            const {
                name, description, short_description, price, compare_price, cost_price,
                category, brand, sku, barcode, stock, low_stock_threshold,
                weight, dimensions
            } = req.body;

            const [result] = await db.query(
                `INSERT INTO products
                (seller_id, name, description, short_description, price, compare_price, cost_price,
                category, brand, sku, barcode, stock, low_stock_threshold, weight, dimensions, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    sellers[0].id, name, description, short_description, price, compare_price, cost_price,
                    category, brand, sku, barcode, stock || 0, low_stock_threshold || 10,
                    weight, dimensions, 'pending_approval'
                ]
            );

            res.status(201).json({
                message: 'Product added successfully and pending approval',
                productId: result.insertId
            });

        } catch (error) {
            console.error('Error adding product:', error);
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({ error: 'SKU already exists' });
            }
            res.status(500).json({ error: 'Failed to add product' });
        }
    }
);

// ============================================
// UPDATE SELLER PRODUCT
// ============================================

router.put('/products/:id', authenticateToken, async (req, res) => {
    try {
        const [sellers] = await db.query('SELECT id FROM sellers WHERE user_id = ?', [req.user.id]);
        if (sellers.length === 0) {
            return res.status(404).json({ error: 'Seller profile not found' });
        }

        // Verify product belongs to seller
        const [products] = await db.query(
            'SELECT id FROM products WHERE id = ? AND seller_id = ?',
            [req.params.id, sellers[0].id]
        );

        if (products.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }

        const {
            name, description, short_description, price, compare_price, cost_price,
            category, brand, sku, barcode, stock, low_stock_threshold,
            weight, dimensions, status
        } = req.body;

        await db.query(
            `UPDATE products SET
            name = ?, description = ?, short_description = ?, price = ?, compare_price = ?, cost_price = ?,
            category = ?, brand = ?, sku = ?, barcode = ?, stock = ?, low_stock_threshold = ?,
            weight = ?, dimensions = ?, status = ?
            WHERE id = ?`,
            [
                name, description, short_description, price, compare_price, cost_price,
                category, brand, sku, barcode, stock, low_stock_threshold,
                weight, dimensions, status, req.params.id
            ]
        );

        res.json({ message: 'Product updated successfully' });

    } catch (error) {
        console.error('Error updating product:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'SKU already exists' });
        }
        res.status(500).json({ error: 'Failed to update product' });
    }
});

// ============================================
// DELETE SELLER PRODUCT
// ============================================

router.delete('/products/:id', authenticateToken, async (req, res) => {
    try {
        const [sellers] = await db.query('SELECT id FROM sellers WHERE user_id = ?', [req.user.id]);
        if (sellers.length === 0) {
            return res.status(404).json({ error: 'Seller profile not found' });
        }

        const [result] = await db.query(
            'DELETE FROM products WHERE id = ? AND seller_id = ?',
            [req.params.id, sellers[0].id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }

        res.json({ message: 'Product deleted successfully' });

    } catch (error) {
        console.error('Error deleting product:', error);
        res.status(500).json({ error: 'Failed to delete product' });
    }
});

// ============================================
// GET SELLER ORDERS
// ============================================

router.get('/orders', authenticateToken, async (req, res) => {
    try {
        const [sellers] = await db.query('SELECT id FROM sellers WHERE user_id = ?', [req.user.id]);
        if (sellers.length === 0) {
            return res.status(404).json({ error: 'Seller profile not found' });
        }

        const [orders] = await db.query(`
            SELECT
                o.id, o.order_number, o.created_at, o.status as order_status,
                o.shipping_fullname, o.shipping_email, o.shipping_phone,
                oi.id as item_id, oi.product_name, oi.quantity, oi.price, oi.subtotal,
                oi.status as item_status, oi.seller_payout
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.id
            WHERE oi.seller_id = ?
            ORDER BY o.created_at DESC
        `, [sellers[0].id]);

        res.json(orders);

    } catch (error) {
        console.error('Error fetching seller orders:', error);
        res.status(500).json({ error: 'Failed to fetch orders' });
    }
});

// ============================================
// GET SELLER ORDER DETAILS
// ============================================

router.get('/orders/:id', authenticateToken, async (req, res) => {
    try {
        const [sellers] = await db.query('SELECT id FROM sellers WHERE user_id = ?', [req.user.id]);
        if (sellers.length === 0) {
            return res.status(404).json({ error: 'Seller profile not found' });
        }

        const [orders] = await db.query(`
            SELECT o.*, oi.*
            FROM orders o
            JOIN order_items oi ON o.id = oi.order_id
            WHERE o.id = ? AND oi.seller_id = ?
        `, [req.params.id, sellers[0].id]);

        if (orders.length === 0) {
            return res.status(404).json({ error: 'Order not found' });
        }

        res.json(orders[0]);

    } catch (error) {
        console.error('Error fetching order details:', error);
        res.status(500).json({ error: 'Failed to fetch order details' });
    }
});

// ============================================
// UPDATE ORDER ITEM STATUS
// ============================================

router.put('/orders/:orderId/items/:itemId/status', authenticateToken, async (req, res) => {
    try {
        const { status } = req.body;
        const validStatuses = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'refunded'];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        const [sellers] = await db.query('SELECT id FROM sellers WHERE user_id = ?', [req.user.id]);
        if (sellers.length === 0) {
            return res.status(404).json({ error: 'Seller profile not found' });
        }

        const [result] = await db.query(
            'UPDATE order_items SET status = ? WHERE id = ? AND order_id = ? AND seller_id = ?',
            [status, req.params.itemId, req.params.orderId, sellers[0].id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Order item not found' });
        }

        res.json({ message: 'Order item status updated successfully' });

    } catch (error) {
        console.error('Error updating order item status:', error);
        res.status(500).json({ error: 'Failed to update status' });
    }
});

// ============================================
// GET SELLER BANK DETAILS
// ============================================

router.get('/bank-details', authenticateToken, async (req, res) => {
    try {
        const [sellers] = await db.query('SELECT id FROM sellers WHERE user_id = ?', [req.user.id]);
        if (sellers.length === 0) {
            return res.status(404).json({ error: 'Seller profile not found' });
        }

        const [bankDetails] = await db.query(
            'SELECT id, account_holder_name, bank_name, account_number, routing_number, swift_code, is_verified FROM seller_bank_details WHERE seller_id = ?',
            [sellers[0].id]
        );

        res.json(bankDetails.length > 0 ? bankDetails[0] : null);

    } catch (error) {
        console.error('Error fetching bank details:', error);
        res.status(500).json({ error: 'Failed to fetch bank details' });
    }
});

// ============================================
// ADD/UPDATE SELLER BANK DETAILS
// ============================================

router.post('/bank-details', authenticateToken, async (req, res) => {
    try {
        const [sellers] = await db.query('SELECT id FROM sellers WHERE user_id = ?', [req.user.id]);
        if (sellers.length === 0) {
            return res.status(404).json({ error: 'Seller profile not found' });
        }

        const { account_holder_name, bank_name, account_number, routing_number, swift_code } = req.body;

        // Check if bank details already exist
        const [existing] = await db.query(
            'SELECT id FROM seller_bank_details WHERE seller_id = ?',
            [sellers[0].id]
        );

        if (existing.length > 0) {
            // Update existing
            await db.query(
                'UPDATE seller_bank_details SET account_holder_name = ?, bank_name = ?, account_number = ?, routing_number = ?, swift_code = ?, is_verified = FALSE WHERE seller_id = ?',
                [account_holder_name, bank_name, account_number, routing_number, swift_code, sellers[0].id]
            );
            res.json({ message: 'Bank details updated successfully' });
        } else {
            // Insert new
            await db.query(
                'INSERT INTO seller_bank_details (seller_id, account_holder_name, bank_name, account_number, routing_number, swift_code) VALUES (?, ?, ?, ?, ?, ?)',
                [sellers[0].id, account_holder_name, bank_name, account_number, routing_number, swift_code]
            );
            res.status(201).json({ message: 'Bank details added successfully' });
        }

    } catch (error) {
        console.error('Error saving bank details:', error);
        res.status(500).json({ error: 'Failed to save bank details' });
    }
});

// ============================================
// GET PUBLIC SELLER INFO (for customers)
// ============================================

router.get('/:id/public', async (req, res) => {
    try {
        const [sellers] = await db.query(
            'SELECT id, shop_name, shop_description, shop_logo, shop_banner, rating, total_sales, total_orders, created_at FROM sellers WHERE id = ? AND status = "approved"',
            [req.params.id]
        );

        if (sellers.length === 0) {
            return res.status(404).json({ error: 'Seller not found' });
        }

        // Get seller products count
        const [productCount] = await db.query(
            'SELECT COUNT(*) as count FROM products WHERE seller_id = ? AND status = "active"',
            [req.params.id]
        );

        res.json({
            ...sellers[0],
            product_count: productCount[0].count
        });

    } catch (error) {
        console.error('Error fetching seller info:', error);
        res.status(500).json({ error: 'Failed to fetch seller info' });
    }
});

module.exports = router;
