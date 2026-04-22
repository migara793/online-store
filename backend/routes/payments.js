// Payment Processing Routes (Stripe Integration)
const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

// Note: In production, install stripe package: npm install stripe
// const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// ============================================
// CREATE PAYMENT INTENT
// ============================================

router.post('/create-intent', authenticateToken, async (req, res) => {
    try {
        const { amount, currency = 'usd', order_id } = req.body;

        if (!amount || amount <= 0) {
            return res.status(400).json({ error: 'Invalid amount' });
        }

        // TODO: Uncomment when Stripe is configured
        /*
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(amount * 100), // Convert to cents
            currency,
            metadata: {
                user_id: req.user.id,
                order_id: order_id || ''
            }
        });

        res.json({
            clientSecret: paymentIntent.client_secret,
            paymentIntentId: paymentIntent.id
        });
        */

        // Mock response for development
        res.json({
            clientSecret: 'mock_client_secret_' + Date.now(),
            paymentIntentId: 'mock_pi_' + Date.now(),
            message: 'Stripe integration pending. Install stripe package and configure keys.'
        });

    } catch (error) {
        console.error('Error creating payment intent:', error);
        res.status(500).json({ error: 'Failed to create payment intent' });
    }
});

// ============================================
// CONFIRM PAYMENT
// ============================================

router.post('/confirm', authenticateToken, async (req, res) => {
    try {
        const { payment_intent_id, order_id } = req.body;

        if (!payment_intent_id || !order_id) {
            return res.status(400).json({ error: 'Payment intent ID and order ID required' });
        }

        // TODO: Uncomment when Stripe is configured
        /*
        const paymentIntent = await stripe.paymentIntents.retrieve(payment_intent_id);

        if (paymentIntent.status !== 'succeeded') {
            return res.status(400).json({ error: 'Payment not successful' });
        }
        */

        // Update order payment status
        await db.query(
            'UPDATE orders SET payment_status = "paid", payment_intent_id = ?, paid_at = NOW() WHERE id = ? AND user_id = ?',
            [payment_intent_id, order_id, req.user.id]
        );

        // Create transaction record
        const [order] = await db.query('SELECT total FROM orders WHERE id = ?', [order_id]);

        await db.query(
            'INSERT INTO transactions (order_id, transaction_type, amount, payment_method, gateway, gateway_transaction_id, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [order_id, 'charge', order[0].total, 'card', 'stripe', payment_intent_id, 'completed']
        );

        res.json({ message: 'Payment confirmed successfully' });

    } catch (error) {
        console.error('Error confirming payment:', error);
        res.status(500).json({ error: 'Failed to confirm payment' });
    }
});

// ============================================
// PROCESS REFUND
// ============================================

router.post('/refund', authenticateToken, async (req, res) => {
    try {
        const { order_id, amount, reason } = req.body;

        // Verify order belongs to user or user is admin
        const [orders] = await db.query(
            'SELECT o.*, u.role FROM orders o JOIN users u ON o.user_id = u.id WHERE o.id = ? AND (o.user_id = ? OR u.role = "admin")',
            [order_id, req.user.id]
        );

        if (orders.length === 0) {
            return res.status(404).json({ error: 'Order not found' });
        }

        const order = orders[0];

        if (order.payment_status !== 'paid') {
            return res.status(400).json({ error: 'Order payment not completed' });
        }

        // TODO: Uncomment when Stripe is configured
        /*
        const refund = await stripe.refunds.create({
            payment_intent: order.payment_intent_id,
            amount: amount ? Math.round(amount * 100) : undefined, // Partial or full refund
            reason: reason || 'requested_by_customer'
        });

        if (refund.status !== 'succeeded') {
            return res.status(400).json({ error: 'Refund failed' });
        }
        */

        // Update order status
        await db.query(
            'UPDATE orders SET payment_status = "refunded", status = "refunded" WHERE id = ?',
            [order_id]
        );

        // Create refund transaction record
        await db.query(
            'INSERT INTO transactions (order_id, transaction_type, amount, payment_method, gateway, gateway_transaction_id, status, metadata) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [order_id, 'refund', amount || order.total, 'card', 'stripe', 'mock_refund_' + Date.now(), 'completed', JSON.stringify({ reason })]
        );

        res.json({ message: 'Refund processed successfully' });

    } catch (error) {
        console.error('Error processing refund:', error);
        res.status(500).json({ error: 'Failed to process refund' });
    }
});

// ============================================
// GET PAYMENT METHODS (for saved cards - future feature)
// ============================================

router.get('/methods', authenticateToken, async (req, res) => {
    try {
        // TODO: Implement when Stripe customer and payment methods are set up
        res.json({
            methods: [],
            message: 'Saved payment methods feature coming soon'
        });

    } catch (error) {
        console.error('Error fetching payment methods:', error);
        res.status(500).json({ error: 'Failed to fetch payment methods' });
    }
});

// ============================================
// WEBHOOK HANDLER (for Stripe webhooks)
// ============================================

router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    try {
        // TODO: Uncomment when Stripe is configured
        /*
        const sig = req.headers['stripe-signature'];
        const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

        let event;
        try {
            event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
        } catch (err) {
            return res.status(400).send(`Webhook Error: ${err.message}`);
        }

        // Handle the event
        switch (event.type) {
            case 'payment_intent.succeeded':
                const paymentIntent = event.data.object;
                // Handle successful payment
                await handlePaymentSuccess(paymentIntent);
                break;

            case 'payment_intent.payment_failed':
                const failedPayment = event.data.object;
                // Handle failed payment
                await handlePaymentFailure(failedPayment);
                break;

            default:
                console.log(`Unhandled event type ${event.type}`);
        }
        */

        res.json({ received: true });

    } catch (error) {
        console.error('Webhook error:', error);
        res.status(500).json({ error: 'Webhook handler failed' });
    }
});

// Helper functions
async function handlePaymentSuccess(paymentIntent) {
    try {
        const orderId = paymentIntent.metadata.order_id;
        if (orderId) {
            await db.query(
                'UPDATE orders SET payment_status = "paid", paid_at = NOW() WHERE id = ?',
                [orderId]
            );
        }
    } catch (error) {
        console.error('Error handling payment success:', error);
    }
}

async function handlePaymentFailure(paymentIntent) {
    try {
        const orderId = paymentIntent.metadata.order_id;
        if (orderId) {
            await db.query(
                'UPDATE orders SET payment_status = "failed" WHERE id = ?',
                [orderId]
            );
        }
    } catch (error) {
        console.error('Error handling payment failure:', error);
    }
}

module.exports = router;
