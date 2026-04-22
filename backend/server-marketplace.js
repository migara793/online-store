// Multi-Vendor Marketplace Server
const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (frontend)
app.use(express.static(path.join(__dirname, '../public')));

// Serve admin panel
app.use('/admin', express.static(path.join(__dirname, '../admin')));

// API Routes
const authRouter = require('./routes/auth');
const sellersRouter = require('./routes/sellers');
const productsEnhancedRouter = require('./routes/products-enhanced');
const ordersEnhancedRouter = require('./routes/orders-enhanced');
const wishlistRouter = require('./routes/wishlist');
const cartRouter = require('./routes/cart');
const messagesRouter = require('./routes/messages');
const paymentsRouter = require('./routes/payments');
const adminRouter = require('./routes/admin');

// Register routes
app.use('/api/auth', authRouter);
app.use('/api/sellers', sellersRouter);
app.use('/api/products', productsEnhancedRouter);
app.use('/api/orders', ordersEnhancedRouter);
app.use('/api/wishlist', wishlistRouter);
app.use('/api/cart', cartRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/admin', adminRouter);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'Multi-vendor marketplace server is running',
        version: '2.0.0',
        features: [
            'User Authentication',
            'Multi-vendor Support',
            'Product Variations',
            'Reviews & Ratings',
            'Wishlist',
            'Shopping Cart',
            'Buyer-Seller Messaging',
            'Payment Integration (Stripe)',
            'Advanced Search & Filtering'
        ]
    });
});

// Serve seller dashboard
app.get('/seller/*', (req, res) => {
    res.sendFile(path.join(__dirname, '../seller/index.html'));
});

// Catch-all route for frontend
app.get('*', (req, res) => {
    if (req.path.startsWith('/admin')) {
        res.sendFile(path.join(__dirname, '../admin/index.html'));
    } else if (req.path.startsWith('/seller')) {
        res.sendFile(path.join(__dirname, '../seller/index.html'));
    } else if (req.path.startsWith('/api')) {
        res.status(404).json({ error: 'API endpoint not found' });
    } else {
        res.sendFile(path.join(__dirname, '../public/index.html'));
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        error: 'Something went wrong!',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`🚀 Multi-Vendor Marketplace Server`);
    console.log(`${'='.repeat(60)}\n`);
    console.log(`📡 Server running on port ${PORT}`);
    console.log(`📱 Customer Site:  http://localhost:${PORT}`);
    console.log(`🔧 Admin Panel:    http://localhost:${PORT}/admin`);
    console.log(`🏪 Seller Dashboard: http://localhost:${PORT}/seller`);
    console.log(`🔌 API Base:       http://localhost:${PORT}/api`);
    console.log(`\n${'='.repeat(60)}`);
    console.log(`\n✨ Features Enabled:`);
    console.log(`   ✓ User Authentication & Profiles`);
    console.log(`   ✓ Multi-Vendor System`);
    console.log(`   ✓ Product Variations & Images`);
    console.log(`   ✓ Reviews & Ratings`);
    console.log(`   ✓ Wishlist & Shopping Cart`);
    console.log(`   ✓ Buyer-Seller Messaging`);
    console.log(`   ✓ Payment Integration (Stripe)`);
    console.log(`   ✓ Advanced Search & Filtering`);
    console.log(`   ✓ Order Management`);
    console.log(`   ✓ Coupon System\n`);
    console.log(`${'='.repeat(60)}\n`);
});

module.exports = app;
