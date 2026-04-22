// Enhanced Orders API Routes for Marketplace
const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

// ============================================
// CREATE ORDER FROM CART
// ============================================

router.post('/from-cart', authenticateToken,
    [
        body('shipping_address').notEmpty(),
        body('payment_method').isIn(['stripe', 'paypal', 'cod'])
    ],
    async (req, res) => {
        const connection = await db.getConnection();

        try {
            await connection.beginTransaction();

            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                await connection.rollback();
                return res.status(400).json({ errors: errors.array() });
            }

            const {
                shipping_address,
                billing_address,
                billing_same_as_shipping = true,
                payment_method,
                customer_notes,
                coupon_code
            } = req.body;

            // Get cart items
            const [cartItems] = await connection.query(`
                SELECT c.*, p.*, pv.price_adjustment, pv.variation_type, pv.variation_value
                FROM cart_items c
                JOIN products p ON c.product_id = p.id
                LEFT JOIN product_variations pv ON c.variation_id = pv.id
                WHERE c.user_id = ?
            `, [req.user.id]);

            if (cartItems.length === 0) {
                await connection.rollback();
                return res.status(400).json({ error: 'Cart is empty' });
            }

            // Calculate totals
            let subtotal = 0;
            for (const item of cartItems) {
                const price = item.price + (item.price_adjustment || 0);
                subtotal += price * item.quantity;

                // Check stock availability
                const availableStock = item.variation_id ? item.variation_stock : item.stock;
                if (item.quantity > availableStock) {
                    await connection.rollback();
                    return res.status(400).json({
                        error: `Insufficient stock for ${item.name}. Only ${availableStock} available.`
                    });
                }
            }

            // Calculate shipping (simple flat rate for now)
            const shipping_cost = subtotal > 100 ? 0 : 10.00;

            // Apply coupon if provided
            let discount = 0;
            if (coupon_code) {
                const [coupons] = await connection.query(
                    'SELECT * FROM coupons WHERE code = ? AND status = "active" AND (valid_from IS NULL OR valid_from <= NOW()) AND (valid_until IS NULL OR valid_until >= NOW())',
                    [coupon_code]
                );

                if (coupons.length > 0) {
                    const coupon = coupons[0];

                    // Check usage limit
                    if (coupon.usage_limit && coupon.usage_count >= coupon.usage_limit) {
                        await connection.rollback();
                        return res.status(400).json({ error: 'Coupon usage limit reached' });
                    }

                    // Check per user limit
                    const [userUsage] = await connection.query(
                        'SELECT COUNT(*) as count FROM coupon_usage WHERE coupon_id = ? AND user_id = ?',
                        [coupon.id, req.user.id]
                    );

                    if (userUsage[0].count >= coupon.per_user_limit) {
                        await connection.rollback();
                        return res.status(400).json({ error: 'You have already used this coupon' });
                    }

                    // Check minimum purchase
                    if (subtotal < coupon.min_purchase) {
                        await connection.rollback();
                        return res.status(400).json({ error: `Minimum purchase of $${coupon.min_purchase} required` });
                    }

                    // Calculate discount
                    if (coupon.type === 'percentage') {
                        discount = (subtotal * coupon.value) / 100;
                        if (coupon.max_discount && discount > coupon.max_discount) {
                            discount = coupon.max_discount;
                        }
                    } else if (coupon.type === 'fixed_amount') {
                        discount = coupon.value;
                    } else if (coupon.type === 'free_shipping') {
                        discount = shipping_cost;
                    }
                }
            }

            const tax = 0; // TODO: Implement tax calculation based on location
            const total = subtotal + shipping_cost + tax - discount;

            // Generate order number
            const orderNumber = 'ORD-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9).toUpperCase();

            // Create order
            const [orderResult] = await connection.query(
                `INSERT INTO orders
                (user_id, order_number, shipping_fullname, shipping_email, shipping_phone,
                shipping_address_line1, shipping_address_line2, shipping_city, shipping_state, shipping_zip, shipping_country,
                billing_same_as_shipping, billing_address_line1, billing_address_line2, billing_city, billing_state, billing_zip, billing_country,
                subtotal, shipping_cost, tax, discount, total, payment_method, payment_status, status, customer_notes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    req.user.id, orderNumber,
                    shipping_address.fullname, shipping_address.email, shipping_address.phone,
                    shipping_address.address_line1, shipping_address.address_line2, shipping_address.city,
                    shipping_address.state, shipping_address.zip, shipping_address.country,
                    billing_same_as_shipping,
                    billing_address?.address_line1, billing_address?.address_line2, billing_address?.city,
                    billing_address?.state, billing_address?.zip, billing_address?.country,
                    subtotal, shipping_cost, tax, discount, total, payment_method,
                    payment_method === 'cod' ? 'pending' : 'pending', 'pending', customer_notes
                ]
            );

            const orderId = orderResult.insertId;

            // Create order items and update stock
            for (const item of cartItems) {
                const price = item.price + (item.price_adjustment || 0);
                const itemSubtotal = price * item.quantity;

                // Get seller commission rate
                const [sellers] = await connection.query(
                    'SELECT commission_rate FROM sellers WHERE id = ?',
                    [item.seller_id]
                );
                const commissionRate = sellers[0]?.commission_rate || 15;
                const commission = (itemSubtotal * commissionRate) / 100;
                const sellerPayout = itemSubtotal - commission;

                // Prepare variation details
                let variationDetails = null;
                if (item.variation_id) {
                    variationDetails = JSON.stringify({
                        [item.variation_type]: item.variation_value
                    });
                }

                // Get product image
                const [images] = await connection.query(
                    'SELECT image_url FROM product_images WHERE product_id = ? AND is_primary = TRUE LIMIT 1',
                    [item.product_id]
                );

                await connection.query(
                    `INSERT INTO order_items
                    (order_id, seller_id, product_id, product_name, product_sku, product_image, variation_details,
                    price, quantity, subtotal, commission, seller_payout, status)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        orderId, item.seller_id, item.product_id, item.name, item.sku,
                        images[0]?.image_url, variationDetails,
                        price, item.quantity, itemSubtotal, commission, sellerPayout, 'pending'
                    ]
                );

                // Update product stock
                if (item.variation_id) {
                    await connection.query(
                        'UPDATE product_variations SET stock = stock - ? WHERE id = ?',
                        [item.quantity, item.variation_id]
                    );
                } else {
                    await connection.query(
                        'UPDATE products SET stock = stock - ?, sales_count = sales_count + 1 WHERE id = ?',
                        [item.quantity, item.product_id]
                    );
                }
            }

            // Record coupon usage
            if (coupon_code && discount > 0) {
                const [coupons] = await connection.query('SELECT id FROM coupons WHERE code = ?', [coupon_code]);
                if (coupons.length > 0) {
                    await connection.query(
                        'INSERT INTO coupon_usage (coupon_id, user_id, order_id, discount_amount) VALUES (?, ?, ?, ?)',
                        [coupons[0].id, req.user.id, orderId, discount]
                    );
                    await connection.query(
                        'UPDATE coupons SET usage_count = usage_count + 1 WHERE id = ?',
                        [coupons[0].id]
                    );
                }
            }

            // Create order status history
            await connection.query(
                'INSERT INTO order_status_history (order_id, status, notes, created_by) VALUES (?, ?, ?, ?)',
                [orderId, 'pending', 'Order created', req.user.id]
            );

            // Clear cart
            await connection.query('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);

            await connection.commit();

            res.status(201).json({
                message: 'Order created successfully',
                order: {
                    id: orderId,
                    order_number: orderNumber,
                    total,
                    payment_method
                }
            });

        } catch (error) {
            await connection.rollback();
            console.error('Error creating order:', error);
            res.status(500).json({ error: 'Failed to create order' });
        } finally {
            connection.release();
        }
    }
);

// ============================================
// APPLY COUPON CODE
// ============================================

router.post('/apply-coupon', authenticateToken, async (req, res) => {
    try {
        const { coupon_code, cart_total } = req.body;

        const [coupons] = await db.query(
            'SELECT * FROM coupons WHERE code = ? AND status = "active" AND (valid_from IS NULL OR valid_from <= NOW()) AND (valid_until IS NULL OR valid_until >= NOW())',
            [coupon_code]
        );

        if (coupons.length === 0) {
            return res.status(404).json({ error: 'Invalid or expired coupon code' });
        }

        const coupon = coupons[0];

        // Check usage limits
        if (coupon.usage_limit && coupon.usage_count >= coupon.usage_limit) {
            return res.status(400).json({ error: 'Coupon usage limit reached' });
        }

        const [userUsage] = await db.query(
            'SELECT COUNT(*) as count FROM coupon_usage WHERE coupon_id = ? AND user_id = ?',
            [coupon.id, req.user.id]
        );

        if (userUsage[0].count >= coupon.per_user_limit) {
            return res.status(400).json({ error: 'You have already used this coupon' });
        }

        // Check minimum purchase
        if (cart_total < coupon.min_purchase) {
            return res.status(400).json({ error: `Minimum purchase of $${coupon.min_purchase} required` });
        }

        // Calculate discount
        let discount = 0;
        if (coupon.type === 'percentage') {
            discount = (cart_total * coupon.value) / 100;
            if (coupon.max_discount && discount > coupon.max_discount) {
                discount = coupon.max_discount;
            }
        } else if (coupon.type === 'fixed_amount') {
            discount = coupon.value;
        }

        res.json({
            valid: true,
            coupon: {
                code: coupon.code,
                description: coupon.description,
                type: coupon.type,
                value: coupon.value,
                discount
            }
        });

    } catch (error) {
        console.error('Error applying coupon:', error);
        res.status(500).json({ error: 'Failed to apply coupon' });
    }
});

// ============================================
// CANCEL ORDER
// ============================================

router.put('/:id/cancel', authenticateToken, async (req, res) => {
    try {
        const { reason } = req.body;

        const [orders] = await db.query(
            'SELECT * FROM orders WHERE id = ? AND user_id = ?',
            [req.params.id, req.user.id]
        );

        if (orders.length === 0) {
            return res.status(404).json({ error: 'Order not found' });
        }

        const order = orders[0];

        if (!['pending', 'confirmed'].includes(order.status)) {
            return res.status(400).json({ error: 'Order cannot be cancelled at this stage' });
        }

        // Update order status
        await db.query(
            'UPDATE orders SET status = "cancelled", admin_notes = ? WHERE id = ?',
            [reason || 'Cancelled by customer', req.params.id]
        );

        // Update order items status
        await db.query(
            'UPDATE order_items SET status = "cancelled" WHERE order_id = ?',
            [req.params.id]
        );

        // Restore stock
        const [items] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [req.params.id]);

        for (const item of items) {
            const variationDetails = item.variation_details ? JSON.parse(item.variation_details) : null;

            if (variationDetails) {
                // Find and update variation stock
                const [variations] = await db.query(
                    'SELECT id FROM product_variations WHERE product_id = ? LIMIT 1',
                    [item.product_id]
                );
                if (variations.length > 0) {
                    await db.query(
                        'UPDATE product_variations SET stock = stock + ? WHERE id = ?',
                        [item.quantity, variations[0].id]
                    );
                }
            } else {
                await db.query(
                    'UPDATE products SET stock = stock + ? WHERE id = ?',
                    [item.quantity, item.product_id]
                );
            }
        }

        // Add to status history
        await db.query(
            'INSERT INTO order_status_history (order_id, status, notes, created_by) VALUES (?, ?, ?, ?)',
            [req.params.id, 'cancelled', reason || 'Cancelled by customer', req.user.id]
        );

        res.json({ message: 'Order cancelled successfully' });

    } catch (error) {
        console.error('Error cancelling order:', error);
        res.status(500).json({ error: 'Failed to cancel order' });
    }
});

// ============================================
// GET ORDER STATUS HISTORY
// ============================================

router.get('/:id/history', authenticateToken, async (req, res) => {
    try {
        // Verify order belongs to user
        const [orders] = await db.query(
            'SELECT id FROM orders WHERE id = ? AND user_id = ?',
            [req.params.id, req.user.id]
        );

        if (orders.length === 0) {
            return res.status(404).json({ error: 'Order not found' });
        }

        const [history] = await db.query(`
            SELECT h.*, u.fullname as updated_by_name
            FROM order_status_history h
            LEFT JOIN users u ON h.created_by = u.id
            WHERE h.order_id = ?
            ORDER BY h.created_at DESC
        `, [req.params.id]);

        res.json(history);

    } catch (error) {
        console.error('Error fetching order history:', error);
        res.status(500).json({ error: 'Failed to fetch order history' });
    }
});

module.exports = router;
