// Shopping Cart Routes
const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

// ============================================
// GET USER CART
// ============================================

router.get('/', authenticateToken, async (req, res) => {
    try {
        const [items] = await db.query(`
            SELECT c.id as cart_id, c.quantity, c.created_at,
                   p.id as product_id, p.name, p.price, p.stock, p.status,
                   s.id as seller_id, s.shop_name,
                   pv.id as variation_id, pv.variation_type, pv.variation_value, pv.price_adjustment, pv.stock as variation_stock,
                   (SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = TRUE LIMIT 1) as primary_image
            FROM cart_items c
            JOIN products p ON c.product_id = p.id
            LEFT JOIN sellers s ON p.seller_id = s.id
            LEFT JOIN product_variations pv ON c.variation_id = pv.id
            WHERE c.user_id = ?
            ORDER BY c.created_at DESC
        `, [req.user.id]);

        // Calculate totals
        let subtotal = 0;
        items.forEach(item => {
            const price = item.price + (item.price_adjustment || 0);
            subtotal += price * item.quantity;
        });

        res.json({
            items,
            subtotal,
            item_count: items.length
        });

    } catch (error) {
        console.error('Error fetching cart:', error);
        res.status(500).json({ error: 'Failed to fetch cart' });
    }
});

// ============================================
// ADD ITEM TO CART
// ============================================

router.post('/', authenticateToken, async (req, res) => {
    try {
        const { product_id, variation_id, quantity = 1 } = req.body;

        if (!product_id) {
            return res.status(400).json({ error: 'Product ID is required' });
        }

        if (quantity < 1) {
            return res.status(400).json({ error: 'Quantity must be at least 1' });
        }

        // Check if product exists and is active
        const [products] = await db.query(
            'SELECT id, stock FROM products WHERE id = ? AND status = "active"',
            [product_id]
        );

        if (products.length === 0) {
            return res.status(404).json({ error: 'Product not found or unavailable' });
        }

        // Check stock availability
        let availableStock = products[0].stock;

        if (variation_id) {
            const [variations] = await db.query(
                'SELECT stock FROM product_variations WHERE id = ? AND product_id = ?',
                [variation_id, product_id]
            );

            if (variations.length === 0) {
                return res.status(404).json({ error: 'Product variation not found' });
            }

            availableStock = variations[0].stock;
        }

        if (quantity > availableStock) {
            return res.status(400).json({ error: `Only ${availableStock} items available in stock` });
        }

        // Check if item already in cart
        const [existing] = await db.query(
            'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ? AND (variation_id = ? OR (variation_id IS NULL AND ? IS NULL))',
            [req.user.id, product_id, variation_id, variation_id]
        );

        if (existing.length > 0) {
            // Update quantity
            const newQuantity = existing[0].quantity + quantity;

            if (newQuantity > availableStock) {
                return res.status(400).json({ error: `Only ${availableStock} items available in stock` });
            }

            await db.query(
                'UPDATE cart_items SET quantity = ? WHERE id = ?',
                [newQuantity, existing[0].id]
            );

            return res.json({
                message: 'Cart updated',
                cartId: existing[0].id,
                quantity: newQuantity
            });
        }

        // Add new item
        const [result] = await db.query(
            'INSERT INTO cart_items (user_id, product_id, variation_id, quantity) VALUES (?, ?, ?, ?)',
            [req.user.id, product_id, variation_id, quantity]
        );

        res.status(201).json({
            message: 'Item added to cart',
            cartId: result.insertId
        });

    } catch (error) {
        console.error('Error adding to cart:', error);
        res.status(500).json({ error: 'Failed to add to cart' });
    }
});

// ============================================
// UPDATE CART ITEM QUANTITY
// ============================================

router.put('/:cartId', authenticateToken, async (req, res) => {
    try {
        const { quantity } = req.body;

        if (quantity < 1) {
            return res.status(400).json({ error: 'Quantity must be at least 1' });
        }

        // Get cart item
        const [cartItems] = await db.query(
            'SELECT c.*, p.stock, pv.stock as variation_stock FROM cart_items c JOIN products p ON c.product_id = p.id LEFT JOIN product_variations pv ON c.variation_id = pv.id WHERE c.id = ? AND c.user_id = ?',
            [req.params.cartId, req.user.id]
        );

        if (cartItems.length === 0) {
            return res.status(404).json({ error: 'Cart item not found' });
        }

        const availableStock = cartItems[0].variation_id ? cartItems[0].variation_stock : cartItems[0].stock;

        if (quantity > availableStock) {
            return res.status(400).json({ error: `Only ${availableStock} items available in stock` });
        }

        await db.query(
            'UPDATE cart_items SET quantity = ? WHERE id = ?',
            [quantity, req.params.cartId]
        );

        res.json({ message: 'Cart updated' });

    } catch (error) {
        console.error('Error updating cart:', error);
        res.status(500).json({ error: 'Failed to update cart' });
    }
});

// ============================================
// REMOVE ITEM FROM CART
// ============================================

router.delete('/:cartId', authenticateToken, async (req, res) => {
    try {
        const [result] = await db.query(
            'DELETE FROM cart_items WHERE id = ? AND user_id = ?',
            [req.params.cartId, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Cart item not found' });
        }

        res.json({ message: 'Item removed from cart' });

    } catch (error) {
        console.error('Error removing from cart:', error);
        res.status(500).json({ error: 'Failed to remove from cart' });
    }
});

// ============================================
// CLEAR CART
// ============================================

router.delete('/', authenticateToken, async (req, res) => {
    try {
        await db.query('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);

        res.json({ message: 'Cart cleared' });

    } catch (error) {
        console.error('Error clearing cart:', error);
        res.status(500).json({ error: 'Failed to clear cart' });
    }
});

module.exports = router;
