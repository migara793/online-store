// User Authentication Routes
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const db = require('../db');
const { authenticateToken, JWT_SECRET } = require('../middleware/auth');

// ============================================
// USER REGISTRATION
// ============================================

router.post('/register',
    [
        body('email').isEmail().normalizeEmail(),
        body('password').isLength({ min: 6 }),
        body('fullname').trim().isLength({ min: 2 }),
        body('phone').optional().trim()
    ],
    async (req, res) => {
        try {
            // Validate input
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { email, password, fullname, phone, role } = req.body;

            // Check if user already exists
            const [existingUsers] = await db.query(
                'SELECT id FROM users WHERE email = ?',
                [email]
            );

            if (existingUsers.length > 0) {
                return res.status(409).json({ error: 'Email already registered' });
            }

            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);

            // Insert new user
            const userRole = role === 'seller' ? 'seller' : 'customer';
            const [result] = await db.query(
                'INSERT INTO users (email, password, fullname, phone, role, is_verified, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [email, hashedPassword, fullname, phone || null, userRole, false, 'active']
            );

            // Generate JWT token
            const token = jwt.sign(
                { id: result.insertId, email, role: userRole },
                JWT_SECRET,
                { expiresIn: '30d' }
            );

            res.status(201).json({
                message: 'Registration successful',
                token,
                user: {
                    id: result.insertId,
                    email,
                    fullname,
                    role: userRole,
                    is_verified: false
                }
            });

        } catch (error) {
            console.error('Registration error:', error);
            res.status(500).json({ error: 'Registration failed' });
        }
    }
);

// ============================================
// USER LOGIN
// ============================================

router.post('/login',
    [
        body('email').isEmail().normalizeEmail(),
        body('password').notEmpty()
    ],
    async (req, res) => {
        try {
            // Validate input
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { email, password } = req.body;

            // Find user
            const [users] = await db.query(
                'SELECT * FROM users WHERE email = ?',
                [email]
            );

            if (users.length === 0) {
                return res.status(401).json({ error: 'Invalid email or password' });
            }

            const user = users[0];

            // Check if account is active
            if (user.status !== 'active') {
                return res.status(403).json({ error: 'Account is suspended or banned' });
            }

            // Verify password
            const validPassword = await bcrypt.compare(password, user.password);

            if (!validPassword) {
                return res.status(401).json({ error: 'Invalid email or password' });
            }

            // Update last login
            await db.query(
                'UPDATE users SET last_login = NOW() WHERE id = ?',
                [user.id]
            );

            // Generate JWT token
            const token = jwt.sign(
                { id: user.id, email: user.email, role: user.role },
                JWT_SECRET,
                { expiresIn: '30d' }
            );

            // If user is a seller, get seller info
            let sellerInfo = null;
            if (user.role === 'seller') {
                const [sellers] = await db.query(
                    'SELECT id, shop_name, status, rating FROM sellers WHERE user_id = ?',
                    [user.id]
                );
                if (sellers.length > 0) {
                    sellerInfo = sellers[0];
                }
            }

            res.json({
                message: 'Login successful',
                token,
                user: {
                    id: user.id,
                    email: user.email,
                    fullname: user.fullname,
                    phone: user.phone,
                    role: user.role,
                    is_verified: user.is_verified,
                    profile_image: user.profile_image,
                    seller: sellerInfo
                }
            });

        } catch (error) {
            console.error('Login error:', error);
            res.status(500).json({ error: 'Login failed' });
        }
    }
);

// ============================================
// GET CURRENT USER PROFILE
// ============================================

router.get('/me', authenticateToken, async (req, res) => {
    try {
        const [users] = await db.query(
            'SELECT id, email, fullname, phone, role, is_verified, profile_image, created_at, last_login FROM users WHERE id = ?',
            [req.user.id]
        );

        if (users.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const user = users[0];

        // If user is a seller, get seller info
        if (user.role === 'seller') {
            const [sellers] = await db.query(
                'SELECT * FROM sellers WHERE user_id = ?',
                [user.id]
            );
            if (sellers.length > 0) {
                user.seller = sellers[0];
            }
        }

        res.json(user);

    } catch (error) {
        console.error('Error fetching user profile:', error);
        res.status(500).json({ error: 'Failed to fetch profile' });
    }
});

// ============================================
// UPDATE USER PROFILE
// ============================================

router.put('/profile', authenticateToken,
    [
        body('fullname').optional().trim().isLength({ min: 2 }),
        body('phone').optional().trim(),
        body('profile_image').optional().isURL()
    ],
    async (req, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { fullname, phone, profile_image } = req.body;
            const updates = [];
            const values = [];

            if (fullname) {
                updates.push('fullname = ?');
                values.push(fullname);
            }
            if (phone) {
                updates.push('phone = ?');
                values.push(phone);
            }
            if (profile_image) {
                updates.push('profile_image = ?');
                values.push(profile_image);
            }

            if (updates.length === 0) {
                return res.status(400).json({ error: 'No fields to update' });
            }

            values.push(req.user.id);

            await db.query(
                `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
                values
            );

            res.json({ message: 'Profile updated successfully' });

        } catch (error) {
            console.error('Error updating profile:', error);
            res.status(500).json({ error: 'Failed to update profile' });
        }
    }
);

// ============================================
// CHANGE PASSWORD
// ============================================

router.put('/change-password', authenticateToken,
    [
        body('currentPassword').notEmpty(),
        body('newPassword').isLength({ min: 6 })
    ],
    async (req, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { currentPassword, newPassword } = req.body;

            // Get current user password
            const [users] = await db.query(
                'SELECT password FROM users WHERE id = ?',
                [req.user.id]
            );

            if (users.length === 0) {
                return res.status(404).json({ error: 'User not found' });
            }

            // Verify current password
            const validPassword = await bcrypt.compare(currentPassword, users[0].password);
            if (!validPassword) {
                return res.status(401).json({ error: 'Current password is incorrect' });
            }

            // Hash new password
            const hashedPassword = await bcrypt.hash(newPassword, 10);

            // Update password
            await db.query(
                'UPDATE users SET password = ? WHERE id = ?',
                [hashedPassword, req.user.id]
            );

            res.json({ message: 'Password changed successfully' });

        } catch (error) {
            console.error('Error changing password:', error);
            res.status(500).json({ error: 'Failed to change password' });
        }
    }
);

// ============================================
// GET USER ADDRESSES
// ============================================

router.get('/addresses', authenticateToken, async (req, res) => {
    try {
        const [addresses] = await db.query(
            'SELECT * FROM user_addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC',
            [req.user.id]
        );

        res.json(addresses);

    } catch (error) {
        console.error('Error fetching addresses:', error);
        res.status(500).json({ error: 'Failed to fetch addresses' });
    }
});

// ============================================
// ADD ADDRESS
// ============================================

router.post('/addresses', authenticateToken,
    [
        body('address_line1').trim().notEmpty(),
        body('city').trim().notEmpty(),
        body('state').trim().notEmpty(),
        body('zip').trim().notEmpty(),
        body('country').trim().notEmpty()
    ],
    async (req, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { address_line1, address_line2, city, state, zip, country, is_default } = req.body;

            // If this is set as default, unset other defaults
            if (is_default) {
                await db.query(
                    'UPDATE user_addresses SET is_default = FALSE WHERE user_id = ?',
                    [req.user.id]
                );
            }

            const [result] = await db.query(
                'INSERT INTO user_addresses (user_id, address_line1, address_line2, city, state, zip, country, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [req.user.id, address_line1, address_line2 || null, city, state, zip, country, is_default || false]
            );

            res.status(201).json({
                message: 'Address added successfully',
                addressId: result.insertId
            });

        } catch (error) {
            console.error('Error adding address:', error);
            res.status(500).json({ error: 'Failed to add address' });
        }
    }
);

// ============================================
// UPDATE ADDRESS
// ============================================

router.put('/addresses/:id', authenticateToken, async (req, res) => {
    try {
        const { address_line1, address_line2, city, state, zip, country, is_default } = req.body;

        // Verify address belongs to user
        const [addresses] = await db.query(
            'SELECT id FROM user_addresses WHERE id = ? AND user_id = ?',
            [req.params.id, req.user.id]
        );

        if (addresses.length === 0) {
            return res.status(404).json({ error: 'Address not found' });
        }

        // If this is set as default, unset other defaults
        if (is_default) {
            await db.query(
                'UPDATE user_addresses SET is_default = FALSE WHERE user_id = ?',
                [req.user.id]
            );
        }

        await db.query(
            'UPDATE user_addresses SET address_line1 = ?, address_line2 = ?, city = ?, state = ?, zip = ?, country = ?, is_default = ? WHERE id = ?',
            [address_line1, address_line2 || null, city, state, zip, country, is_default || false, req.params.id]
        );

        res.json({ message: 'Address updated successfully' });

    } catch (error) {
        console.error('Error updating address:', error);
        res.status(500).json({ error: 'Failed to update address' });
    }
});

// ============================================
// DELETE ADDRESS
// ============================================

router.delete('/addresses/:id', authenticateToken, async (req, res) => {
    try {
        const [result] = await db.query(
            'DELETE FROM user_addresses WHERE id = ? AND user_id = ?',
            [req.params.id, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Address not found' });
        }

        res.json({ message: 'Address deleted successfully' });

    } catch (error) {
        console.error('Error deleting address:', error);
        res.status(500).json({ error: 'Failed to delete address' });
    }
});

// ============================================
// GET USER ORDER HISTORY
// ============================================

router.get('/orders', authenticateToken, async (req, res) => {
    try {
        const [orders] = await db.query(`
            SELECT o.*,
                   COUNT(oi.id) as item_count
            FROM orders o
            LEFT JOIN order_items oi ON o.id = oi.order_id
            WHERE o.user_id = ?
            GROUP BY o.id
            ORDER BY o.created_at DESC
        `, [req.user.id]);

        res.json(orders);

    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ error: 'Failed to fetch orders' });
    }
});

// ============================================
// GET SINGLE ORDER DETAILS
// ============================================

router.get('/orders/:id', authenticateToken, async (req, res) => {
    try {
        const [orders] = await db.query(
            'SELECT * FROM orders WHERE id = ? AND user_id = ?',
            [req.params.id, req.user.id]
        );

        if (orders.length === 0) {
            return res.status(404).json({ error: 'Order not found' });
        }

        const [items] = await db.query(`
            SELECT oi.*, p.image as product_image_url
            FROM order_items oi
            LEFT JOIN products p ON oi.product_id = p.id
            WHERE oi.order_id = ?
        `, [req.params.id]);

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
