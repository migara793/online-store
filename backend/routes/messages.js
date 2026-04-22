// Buyer-Seller Messaging Routes
const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

// ============================================
// GET USER CONVERSATIONS
// ============================================

router.get('/conversations', authenticateToken, async (req, res) => {
    try {
        const [conversations] = await db.query(`
            SELECT c.*,
                   buyer.fullname as buyer_name, buyer.profile_image as buyer_image,
                   seller.fullname as seller_name, seller.profile_image as seller_image,
                   s.shop_name, s.shop_logo,
                   p.name as product_name, p.id as product_id,
                   (SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = TRUE LIMIT 1) as product_image,
                   (SELECT COUNT(*) FROM messages WHERE conversation_id = c.id AND sender_id != ? AND is_read = FALSE) as unread_count,
                   (SELECT message FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message
            FROM conversations c
            LEFT JOIN users buyer ON c.buyer_id = buyer.id
            LEFT JOIN users seller ON c.seller_id = seller.id
            LEFT JOIN sellers s ON seller.id = s.user_id
            LEFT JOIN products p ON c.product_id = p.id
            WHERE c.buyer_id = ? OR c.seller_id = ?
            ORDER BY c.last_message_at DESC
        `, [req.user.id, req.user.id, req.user.id]);

        res.json(conversations);

    } catch (error) {
        console.error('Error fetching conversations:', error);
        res.status(500).json({ error: 'Failed to fetch conversations' });
    }
});

// ============================================
// GET CONVERSATION MESSAGES
// ============================================

router.get('/conversations/:id/messages', authenticateToken, async (req, res) => {
    try {
        // Verify user is part of conversation
        const [conversations] = await db.query(
            'SELECT * FROM conversations WHERE id = ? AND (buyer_id = ? OR seller_id = ?)',
            [req.params.id, req.user.id, req.user.id]
        );

        if (conversations.length === 0) {
            return res.status(404).json({ error: 'Conversation not found' });
        }

        // Get messages
        const [messages] = await db.query(`
            SELECT m.*,
                   u.fullname as sender_name, u.profile_image as sender_image
            FROM messages m
            LEFT JOIN users u ON m.sender_id = u.id
            WHERE m.conversation_id = ?
            ORDER BY m.created_at ASC
        `, [req.params.id]);

        // Mark messages as read
        await db.query(
            'UPDATE messages SET is_read = TRUE WHERE conversation_id = ? AND sender_id != ?',
            [req.params.id, req.user.id]
        );

        res.json(messages);

    } catch (error) {
        console.error('Error fetching messages:', error);
        res.status(500).json({ error: 'Failed to fetch messages' });
    }
});

// ============================================
// START NEW CONVERSATION / SEND MESSAGE
// ============================================

router.post('/conversations', authenticateToken, async (req, res) => {
    try {
        const { seller_id, product_id, subject, message } = req.body;

        if (!seller_id || !message) {
            return res.status(400).json({ error: 'Seller ID and message are required' });
        }

        // Verify seller exists
        const [sellers] = await db.query(
            'SELECT user_id FROM sellers WHERE user_id = ? AND status = "approved"',
            [seller_id]
        );

        if (sellers.length === 0) {
            return res.status(404).json({ error: 'Seller not found' });
        }

        // Check if conversation already exists
        let conversationId;
        const [existing] = await db.query(
            'SELECT id FROM conversations WHERE buyer_id = ? AND seller_id = ? AND (product_id = ? OR (product_id IS NULL AND ? IS NULL))',
            [req.user.id, seller_id, product_id, product_id]
        );

        if (existing.length > 0) {
            conversationId = existing[0].id;
        } else {
            // Create new conversation
            const [result] = await db.query(
                'INSERT INTO conversations (buyer_id, seller_id, product_id, subject, last_message_at) VALUES (?, ?, ?, ?, NOW())',
                [req.user.id, seller_id, product_id, subject]
            );
            conversationId = result.insertId;
        }

        // Add message
        const [messageResult] = await db.query(
            'INSERT INTO messages (conversation_id, sender_id, message) VALUES (?, ?, ?)',
            [conversationId, req.user.id, message]
        );

        // Update conversation last_message_at
        await db.query(
            'UPDATE conversations SET last_message_at = NOW() WHERE id = ?',
            [conversationId]
        );

        res.status(201).json({
            message: 'Message sent successfully',
            conversationId,
            messageId: messageResult.insertId
        });

    } catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({ error: 'Failed to send message' });
    }
});

// ============================================
// SEND MESSAGE IN EXISTING CONVERSATION
// ============================================

router.post('/conversations/:id/messages', authenticateToken, async (req, res) => {
    try {
        const { message, attachments } = req.body;

        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        // Verify user is part of conversation
        const [conversations] = await db.query(
            'SELECT * FROM conversations WHERE id = ? AND (buyer_id = ? OR seller_id = ?)',
            [req.params.id, req.user.id, req.user.id]
        );

        if (conversations.length === 0) {
            return res.status(404).json({ error: 'Conversation not found' });
        }

        // Add message
        const [result] = await db.query(
            'INSERT INTO messages (conversation_id, sender_id, message, attachments) VALUES (?, ?, ?, ?)',
            [req.params.id, req.user.id, message, attachments ? JSON.stringify(attachments) : null]
        );

        // Update conversation last_message_at
        await db.query(
            'UPDATE conversations SET last_message_at = NOW() WHERE id = ?',
            [req.params.id]
        );

        res.status(201).json({
            message: 'Message sent successfully',
            messageId: result.insertId
        });

    } catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({ error: 'Failed to send message' });
    }
});

// ============================================
// CLOSE CONVERSATION
// ============================================

router.put('/conversations/:id/close', authenticateToken, async (req, res) => {
    try {
        // Verify user is part of conversation
        const [conversations] = await db.query(
            'SELECT * FROM conversations WHERE id = ? AND (buyer_id = ? OR seller_id = ?)',
            [req.params.id, req.user.id, req.user.id]
        );

        if (conversations.length === 0) {
            return res.status(404).json({ error: 'Conversation not found' });
        }

        await db.query(
            'UPDATE conversations SET status = "closed" WHERE id = ?',
            [req.params.id]
        );

        res.json({ message: 'Conversation closed successfully' });

    } catch (error) {
        console.error('Error closing conversation:', error);
        res.status(500).json({ error: 'Failed to close conversation' });
    }
});

// ============================================
// REOPEN CONVERSATION
// ============================================

router.put('/conversations/:id/reopen', authenticateToken, async (req, res) => {
    try {
        // Verify user is part of conversation
        const [conversations] = await db.query(
            'SELECT * FROM conversations WHERE id = ? AND (buyer_id = ? OR seller_id = ?)',
            [req.params.id, req.user.id, req.user.id]
        );

        if (conversations.length === 0) {
            return res.status(404).json({ error: 'Conversation not found' });
        }

        await db.query(
            'UPDATE conversations SET status = "open" WHERE id = ?',
            [req.params.id]
        );

        res.json({ message: 'Conversation reopened successfully' });

    } catch (error) {
        console.error('Error reopening conversation:', error);
        res.status(500).json({ error: 'Failed to reopen conversation' });
    }
});

// ============================================
// GET UNREAD MESSAGE COUNT
// ============================================

router.get('/unread-count', authenticateToken, async (req, res) => {
    try {
        const [result] = await db.query(`
            SELECT COUNT(*) as count
            FROM messages m
            JOIN conversations c ON m.conversation_id = c.id
            WHERE (c.buyer_id = ? OR c.seller_id = ?)
            AND m.sender_id != ?
            AND m.is_read = FALSE
        `, [req.user.id, req.user.id, req.user.id]);

        res.json({ unread_count: result[0].count });

    } catch (error) {
        console.error('Error fetching unread count:', error);
        res.status(500).json({ error: 'Failed to fetch unread count' });
    }
});

module.exports = router;
