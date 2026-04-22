# Multi-Vendor Marketplace Setup Guide

## Overview

Your online store has been **transformed into a full multi-vendor marketplace** similar to eBay and AliExpress! This guide will help you set up and run the new system.

## What's New? 🚀

### Core Marketplace Features
✅ **Multi-Vendor System** - Multiple sellers can register and sell products
✅ **User Authentication** - Full registration/login system for customers and sellers
✅ **Product Variations** - Size, color, and SKU management
✅ **Multi-Image Support** - Multiple images per product
✅ **Reviews & Ratings** - Product and seller reviews
✅ **Advanced Search** - Filtering by price, category, brand, ratings
✅ **Wishlist** - Save favorite products
✅ **Shopping Cart** - Database-backed cart system
✅ **Buyer-Seller Messaging** - Direct communication between buyers and sellers
✅ **Payment Integration** - Stripe payment gateway ready
✅ **Coupon System** - Discount codes and promotions
✅ **Order Management** - Status tracking, cancellations, refunds
✅ **Seller Dashboard** - Analytics and order management for sellers
✅ **Commission System** - Platform takes commission on each sale

---

## Installation Steps

### 1. Install New Dependencies

```bash
cd ~/Desktop/online-store
npm install
```

This will install:
- `stripe` - Payment processing
- `nodemailer` - Email notifications
- All existing dependencies

### 2. Database Migration

**Important:** This will create a NEW database structure. Backup your old data if needed!

```bash
# Option 1: Using MySQL command line
mysql -u root -p < backend/database-marketplace.sql

# Option 2: Using Docker (if you're using Docker)
docker exec -i online-store-mysql mysql -uroot -prootpassword < backend/database-marketplace.sql
```

The new database includes:
- **users** - Customer, seller, and admin accounts
- **sellers** - Vendor profiles and shop information
- **products** - Enhanced with seller_id, variations, SKU
- **product_images** - Multiple images per product
- **product_variations** - Size, color, etc.
- **product_reviews** - Customer reviews and ratings
- **seller_reviews** - Seller ratings
- **orders** - Enhanced order management
- **order_items** - Individual items with seller tracking
- **cart_items** - Persistent shopping cart
- **wishlists** - Saved products
- **conversations & messages** - Buyer-seller messaging
- **coupons** - Discount system
- **transactions** - Payment tracking
- And more!

### 3. Environment Configuration

Update your `.env` file:

```bash
# Database
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=rootpassword
DB_NAME=online_store
DB_PORT=3306

# Server
PORT=5000
NODE_ENV=development

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production

# Stripe (Get keys from https://stripe.com/docs/keys)
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# Email (Optional - for notifications)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=noreply@yourmarketplace.com
```

### 4. Start the Server

```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:5000`

---

## Default Test Accounts

### Admin Account
- **Email:** admin@marketplace.com
- **Password:** admin123

### Test Customers
- **Email:** customer1@test.com | **Password:** admin123
- **Email:** customer2@test.com | **Password:** admin123

### Test Sellers
- **Email:** seller1@test.com | **Password:** admin123
- **Email:** seller2@test.com | **Password:** admin123
- **Email:** seller3@test.com | **Password:** admin123

---

## API Endpoints Overview

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Register new user (customer or seller)
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/change-password` - Change password
- `GET /api/auth/addresses` - Get user addresses
- `POST /api/auth/addresses` - Add address
- `GET /api/auth/orders` - Get user order history
- `GET /api/auth/orders/:id` - Get order details

### Sellers (`/api/sellers`)
- `POST /api/sellers/register` - Register as seller
- `GET /api/sellers/profile` - Get seller profile
- `PUT /api/sellers/profile` - Update seller profile
- `GET /api/sellers/dashboard/stats` - Seller statistics
- `GET /api/sellers/products` - Get seller products
- `POST /api/sellers/products` - Add product
- `PUT /api/sellers/products/:id` - Update product
- `DELETE /api/sellers/products/:id` - Delete product
- `GET /api/sellers/orders` - Get seller orders
- `GET /api/sellers/:id/public` - Get public seller info

### Products (`/api/products`)
- `GET /api/products` - Get all products (with filters)
  - Query params: `category`, `search`, `min_price`, `max_price`, `seller_id`, `brand`, `sort`, `page`, `limit`
- `GET /api/products/:id` - Get product details
- `GET /api/products/featured/list` - Featured products
- `GET /api/products/:id/variations` - Product variations
- `GET /api/products/:id/reviews` - Product reviews
- `POST /api/products/:id/reviews` - Add review (authenticated)
- `GET /api/products/:id/related` - Related products
- `GET /api/products/filters/brands` - Available brands
- `GET /api/products/filters/categories` - Available categories

### Shopping Cart (`/api/cart`)
- `GET /api/cart` - Get cart items
- `POST /api/cart` - Add item to cart
- `PUT /api/cart/:cartId` - Update cart item quantity
- `DELETE /api/cart/:cartId` - Remove item from cart
- `DELETE /api/cart` - Clear cart

### Wishlist (`/api/wishlist`)
- `GET /api/wishlist` - Get wishlist items
- `POST /api/wishlist` - Add item to wishlist
- `DELETE /api/wishlist/:productId` - Remove from wishlist
- `GET /api/wishlist/check/:productId` - Check if in wishlist

### Orders (`/api/orders`)
- `POST /api/orders/from-cart` - Create order from cart
- `POST /api/orders/apply-coupon` - Apply coupon code
- `PUT /api/orders/:id/cancel` - Cancel order
- `GET /api/orders/:id/history` - Order status history

### Messaging (`/api/messages`)
- `GET /api/messages/conversations` - Get conversations
- `GET /api/messages/conversations/:id/messages` - Get messages
- `POST /api/messages/conversations` - Start conversation
- `POST /api/messages/conversations/:id/messages` - Send message
- `GET /api/messages/unread-count` - Unread message count

### Payments (`/api/payments`)
- `POST /api/payments/create-intent` - Create Stripe payment intent
- `POST /api/payments/confirm` - Confirm payment
- `POST /api/payments/refund` - Process refund

### Admin (`/api/admin`)
- All existing admin endpoints
- Enhanced with multi-vendor management

---

## Frontend Integration Examples

### User Registration
```javascript
fetch('http://localhost:5000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'password123',
    fullname: 'John Doe',
    phone: '+1234567890',
    role: 'customer' // or 'seller'
  })
})
.then(res => res.json())
.then(data => {
  // Store token
  localStorage.setItem('token', data.token);
  localStorage.setItem('user', JSON.stringify(data.user));
});
```

### Get Products with Filters
```javascript
const params = new URLSearchParams({
  category: 'electronics',
  min_price: 50,
  max_price: 500,
  sort: 'price_asc',
  page: 1,
  limit: 20
});

fetch(`http://localhost:5000/api/products?${params}`)
  .then(res => res.json())
  .then(data => {
    console.log(data.products);
    console.log(data.pagination);
  });
```

### Add to Cart (Authenticated)
```javascript
const token = localStorage.getItem('token');

fetch('http://localhost:5000/api/cart', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    product_id: 1,
    variation_id: 2, // optional
    quantity: 1
  })
})
.then(res => res.json())
.then(data => console.log(data));
```

### Create Order
```javascript
const token = localStorage.getItem('token');

fetch('http://localhost:5000/api/orders/from-cart', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    shipping_address: {
      fullname: 'John Doe',
      email: 'john@example.com',
      phone: '+1234567890',
      address_line1: '123 Main St',
      city: 'New York',
      state: 'NY',
      zip: '10001',
      country: 'USA'
    },
    payment_method: 'stripe',
    customer_notes: 'Please deliver after 5 PM'
  })
})
.then(res => res.json())
.then(data => console.log(data));
```

---

## Stripe Setup

1. **Create Stripe Account**
   - Go to https://stripe.com
   - Sign up for free account

2. **Get API Keys**
   - Go to Developers → API Keys
   - Copy "Publishable key" and "Secret key"
   - Add to `.env` file

3. **Test Mode**
   - Use test card: `4242 4242 4242 4242`
   - Any future expiry date
   - Any CVC

4. **Webhook Setup** (for production)
   - Go to Developers → Webhooks
   - Add endpoint: `https://yourdomain.com/api/payments/webhook`
   - Select events: `payment_intent.succeeded`, `payment_intent.payment_failed`
   - Copy webhook secret to `.env`

---

## Next Steps

### Frontend Development Tasks

1. **User Authentication Pages**
   - Login page
   - Registration page
   - User profile page
   - Order history page

2. **Seller Dashboard**
   - Create `seller/` directory
   - Dashboard with stats
   - Product management UI
   - Order management UI
   - Messaging interface

3. **Enhanced Product Pages**
   - Product variations selector
   - Multiple image gallery
   - Reviews section
   - Related products

4. **Shopping Experience**
   - Persistent cart (database-backed)
   - Wishlist page
   - Advanced filters on products page
   - Search autocomplete

5. **Checkout Flow**
   - Stripe payment integration
   - Address management
   - Order confirmation
   - Coupon code input

6. **Messaging System**
   - Conversation list
   - Message thread view
   - Real-time notifications (optional: use WebSockets)

---

## Database Schema Highlights

### Key Tables

**users**
- Multi-role support (customer, seller, admin)
- Profile images
- Email verification

**sellers**
- Shop information
- Commission rates
- Ratings and statistics

**products**
- Linked to sellers
- SKU management
- Stock tracking
- Ratings aggregation

**product_variations**
- Size, color, etc.
- Individual pricing and stock

**orders & order_items**
- Split by seller
- Commission calculation
- Status tracking per item

**conversations & messages**
- Buyer-seller communication
- Read status tracking

---

## Troubleshooting

### Database Connection Issues
```bash
# Check MySQL is running
sudo systemctl status mysql

# Test connection
mysql -u root -p -h localhost
```

### Port Already in Use
```bash
# Find process using port 5000
lsof -i :5000

# Kill process
kill -9 <PID>
```

### Missing Dependencies
```bash
# Reinstall all dependencies
rm -rf node_modules package-lock.json
npm install
```

---

## Production Deployment Checklist

- [ ] Change JWT_SECRET to strong random string
- [ ] Set up production database
- [ ] Configure Stripe production keys
- [ ] Set up SSL certificate (HTTPS)
- [ ] Configure CORS for production domain
- [ ] Set up email service (SendGrid, AWS SES, etc.)
- [ ] Set up file storage (AWS S3, Cloudinary for images)
- [ ] Implement rate limiting
- [ ] Set up monitoring (Sentry, LogRocket)
- [ ] Configure backup strategy
- [ ] Set up CDN for static assets

---

## Support & Documentation

- **Backend API:** All routes in `backend/routes/`
- **Database Schema:** `backend/database-marketplace.sql`
- **Server Config:** `backend/server-marketplace.js`

For questions or issues, review the code comments in each route file.

---

**Your marketplace is ready to go! 🎉**

Start building the frontend UI to match these powerful backend features!
