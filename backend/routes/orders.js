// Orders API routes
const express = require('express');
const router = express.Router();
const db = require('../db');

// POST - Create new order
router.post('/', async (req, res) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const {
            fullname,
            email,
            phone,
            address,
            city,
            state,
            zip,
            country,
            items,
            subtotal,
            shipping,
            total
        } = req.body;

        // Validate required fields
        if (!fullname || !email || !phone || !address || !city || !state || !zip || !country || !items || items.length === 0) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Check or create customer
        let customerId = null;
        const [customers] = await connection.query('SELECT id FROM customers WHERE email = ?', [email]);

        if (customers.length > 0) {
            customerId = customers[0].id;
        } else {
            const [result] = await connection.query(
                'INSERT INTO customers (email, fullname, phone) VALUES (?, ?, ?)',
                [email, fullname, phone]
            );
            customerId = result.insertId;
        }

        // Create order
        const [orderResult] = await connection.query(
            `INSERT INTO orders (customer_id, fullname, email, phone, address, city, state, zip, country, subtotal, shipping, total, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
            [customerId, fullname, email, phone, address, city, state, zip, country, subtotal, shipping, total]
        );

        const orderId = orderResult.insertId;

        // Create order items
        for (const item of items) {
            await connection.query(
                `INSERT INTO order_items (order_id, product_id, product_name, product_price, quantity, subtotal)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [orderId, item.product_id, item.product_name, item.product_price, item.quantity, item.subtotal]
            );

            // Update product stock
            await connection.query(
                'UPDATE products SET stock = stock - ? WHERE id = ?',
                [item.quantity, item.product_id]
            );
        }

        await connection.commit();

        res.status(201).json({
            message: 'Order created successfully',
            orderId: orderId
        });

    } catch (error) {
        await connection.rollback();
        console.error('Error creating order:', error);
        res.status(500).json({ error: 'Failed to create order' });
    } finally {
        connection.release();
    }
});

// GET - Get order by ID
router.get('/:id', async (req, res) => {
    try {
        const [orders] = await db.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);

        if (orders.length === 0) {
            return res.status(404).json({ error: 'Order not found' });
        }

        const [items] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [req.params.id]);

        res.json({
            ...orders[0],
            items
        });

    } catch (error) {
        console.error('Error fetching order:', error);
        res.status(500).json({ error: 'Failed to fetch order' });
    }
});

module.exports = router;