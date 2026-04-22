-- Multi-Vendor Marketplace Database Schema
-- Extends the basic online store to support eBay/AliExpress-like functionality

-- Drop existing database and recreate (for clean migration)
DROP DATABASE IF EXISTS online_store;
CREATE DATABASE online_store;
USE online_store;

-- ============================================
-- USER MANAGEMENT TABLES
-- ============================================

-- Users Table (for customers, sellers, and admins)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    fullname VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    role ENUM('customer', 'seller', 'admin') DEFAULT 'customer',
    is_verified BOOLEAN DEFAULT FALSE,
    verification_token VARCHAR(255),
    reset_token VARCHAR(255),
    reset_token_expiry DATETIME,
    profile_image VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    status ENUM('active', 'suspended', 'banned') DEFAULT 'active',
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_status (status)
);

-- User Addresses Table (multiple addresses per user)
CREATE TABLE user_addresses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    address_line1 VARCHAR(255) NOT NULL,
    address_line2 VARCHAR(255),
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    zip VARCHAR(20) NOT NULL,
    country VARCHAR(100) NOT NULL,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id)
);

-- ============================================
-- SELLER/VENDOR MANAGEMENT
-- ============================================

-- Sellers/Vendors Profile Table
CREATE TABLE sellers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNIQUE NOT NULL,
    shop_name VARCHAR(255) NOT NULL,
    shop_description TEXT,
    shop_logo VARCHAR(500),
    shop_banner VARCHAR(500),
    business_type ENUM('individual', 'company') DEFAULT 'individual',
    business_license VARCHAR(255),
    tax_id VARCHAR(100),
    commission_rate DECIMAL(5, 2) DEFAULT 15.00, -- Platform commission %
    status ENUM('pending', 'approved', 'suspended', 'rejected') DEFAULT 'pending',
    rating DECIMAL(3, 2) DEFAULT 0.00,
    total_sales DECIMAL(12, 2) DEFAULT 0.00,
    total_orders INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_status (status),
    INDEX idx_rating (rating)
);

-- Seller Bank Details (for payouts)
CREATE TABLE seller_bank_details (
    id INT AUTO_INCREMENT PRIMARY KEY,
    seller_id INT NOT NULL,
    account_holder_name VARCHAR(255) NOT NULL,
    bank_name VARCHAR(255) NOT NULL,
    account_number VARCHAR(100) NOT NULL,
    routing_number VARCHAR(100),
    swift_code VARCHAR(50),
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
    INDEX idx_seller_id (seller_id)
);

-- ============================================
-- PRODUCT MANAGEMENT
-- ============================================

-- Products Table (Enhanced for multi-vendor)
CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    seller_id INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    short_description VARCHAR(500),
    price DECIMAL(10, 2) NOT NULL,
    compare_price DECIMAL(10, 2), -- Original price for showing discounts
    cost_price DECIMAL(10, 2), -- For seller's reference
    category VARCHAR(100) NOT NULL,
    brand VARCHAR(100),
    sku VARCHAR(100) UNIQUE,
    barcode VARCHAR(100),
    stock INT DEFAULT 0,
    low_stock_threshold INT DEFAULT 10,
    weight DECIMAL(8, 2), -- in kg
    dimensions VARCHAR(100), -- e.g., "10x20x30 cm"
    status ENUM('active', 'inactive', 'out_of_stock', 'pending_approval') DEFAULT 'pending_approval',
    is_featured BOOLEAN DEFAULT FALSE,
    views INT DEFAULT 0,
    sales_count INT DEFAULT 0,
    rating DECIMAL(3, 2) DEFAULT 0.00,
    review_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
    INDEX idx_seller_id (seller_id),
    INDEX idx_category (category),
    INDEX idx_status (status),
    INDEX idx_sku (sku),
    INDEX idx_rating (rating),
    FULLTEXT idx_search (name, description, brand)
);

-- Product Images Table (multiple images per product)
CREATE TABLE product_images (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    image_url VARCHAR(500) NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_product_id (product_id)
);

-- Product Variations Table (size, color, etc.)
CREATE TABLE product_variations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    variation_type VARCHAR(50) NOT NULL, -- e.g., 'size', 'color'
    variation_value VARCHAR(100) NOT NULL, -- e.g., 'Large', 'Red'
    price_adjustment DECIMAL(10, 2) DEFAULT 0.00,
    sku VARCHAR(100),
    stock INT DEFAULT 0,
    image_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_product_id (product_id),
    UNIQUE KEY unique_variation (product_id, variation_type, variation_value)
);

-- Product Tags (for better search)
CREATE TABLE product_tags (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    tag VARCHAR(100) NOT NULL,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_product_id (product_id),
    INDEX idx_tag (tag)
);

-- ============================================
-- REVIEWS & RATINGS
-- ============================================

-- Product Reviews Table
CREATE TABLE product_reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    user_id INT NOT NULL,
    order_id INT,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    title VARCHAR(255),
    comment TEXT,
    images TEXT, -- JSON array of image URLs
    is_verified_purchase BOOLEAN DEFAULT FALSE,
    helpful_count INT DEFAULT 0,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_product_id (product_id),
    INDEX idx_user_id (user_id),
    INDEX idx_rating (rating),
    INDEX idx_status (status)
);

-- Seller Reviews Table
CREATE TABLE seller_reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    seller_id INT NOT NULL,
    user_id INT NOT NULL,
    order_id INT,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    categories JSON, -- {"communication": 5, "shipping": 4, "quality": 5}
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_seller_id (seller_id),
    INDEX idx_user_id (user_id)
);

-- ============================================
-- ORDERS MANAGEMENT
-- ============================================

-- Orders Table (Enhanced)
CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    order_number VARCHAR(50) UNIQUE NOT NULL,

    -- Shipping Information
    shipping_fullname VARCHAR(255) NOT NULL,
    shipping_email VARCHAR(255) NOT NULL,
    shipping_phone VARCHAR(50) NOT NULL,
    shipping_address_line1 VARCHAR(255) NOT NULL,
    shipping_address_line2 VARCHAR(255),
    shipping_city VARCHAR(100) NOT NULL,
    shipping_state VARCHAR(100) NOT NULL,
    shipping_zip VARCHAR(20) NOT NULL,
    shipping_country VARCHAR(100) NOT NULL,

    -- Billing Information (if different from shipping)
    billing_same_as_shipping BOOLEAN DEFAULT TRUE,
    billing_address_line1 VARCHAR(255),
    billing_address_line2 VARCHAR(255),
    billing_city VARCHAR(100),
    billing_state VARCHAR(100),
    billing_zip VARCHAR(20),
    billing_country VARCHAR(100),

    -- Pricing
    subtotal DECIMAL(10, 2) NOT NULL,
    shipping_cost DECIMAL(10, 2) NOT NULL,
    tax DECIMAL(10, 2) DEFAULT 0.00,
    discount DECIMAL(10, 2) DEFAULT 0.00,
    total DECIMAL(10, 2) NOT NULL,

    -- Payment
    payment_method VARCHAR(50), -- 'stripe', 'paypal', 'cod'
    payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',
    payment_intent_id VARCHAR(255), -- Stripe payment intent ID
    paid_at TIMESTAMP NULL,

    -- Order Status
    status ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded') DEFAULT 'pending',

    -- Tracking
    tracking_number VARCHAR(255),
    carrier VARCHAR(100),
    shipped_at TIMESTAMP NULL,
    delivered_at TIMESTAMP NULL,

    -- Notes
    customer_notes TEXT,
    admin_notes TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user_id (user_id),
    INDEX idx_order_number (order_number),
    INDEX idx_status (status),
    INDEX idx_payment_status (payment_status),
    INDEX idx_created_at (created_at)
);

-- Order Items Table (Enhanced)
CREATE TABLE order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    seller_id INT NOT NULL,
    product_id INT,
    product_name VARCHAR(255) NOT NULL,
    product_sku VARCHAR(100),
    product_image VARCHAR(500),
    variation_details TEXT, -- JSON: {"size": "Large", "color": "Red"}
    price DECIMAL(10, 2) NOT NULL,
    quantity INT NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    commission DECIMAL(10, 2) DEFAULT 0.00, -- Platform commission amount
    seller_payout DECIMAL(10, 2) DEFAULT 0.00,
    status ENUM('pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'refunded') DEFAULT 'pending',
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE SET NULL,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
    INDEX idx_order_id (order_id),
    INDEX idx_seller_id (seller_id),
    INDEX idx_product_id (product_id)
);

-- Order Status History
CREATE TABLE order_status_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    status VARCHAR(50) NOT NULL,
    notes TEXT,
    created_by INT, -- user_id who made the change
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    INDEX idx_order_id (order_id)
);

-- ============================================
-- SHOPPING CART & WISHLIST
-- ============================================

-- Shopping Cart Table
CREATE TABLE cart_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    variation_id INT,
    quantity INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (variation_id) REFERENCES product_variations(id) ON DELETE CASCADE,
    UNIQUE KEY unique_cart_item (user_id, product_id, variation_id),
    INDEX idx_user_id (user_id)
);

-- Wishlist Table
CREATE TABLE wishlists (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    UNIQUE KEY unique_wishlist_item (user_id, product_id),
    INDEX idx_user_id (user_id)
);

-- ============================================
-- MESSAGING SYSTEM
-- ============================================

-- Conversations Table
CREATE TABLE conversations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    buyer_id INT NOT NULL,
    seller_id INT NOT NULL,
    product_id INT,
    subject VARCHAR(255),
    status ENUM('open', 'closed') DEFAULT 'open',
    last_message_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
    UNIQUE KEY unique_conversation (buyer_id, seller_id, product_id),
    INDEX idx_buyer_id (buyer_id),
    INDEX idx_seller_id (seller_id)
);

-- Messages Table
CREATE TABLE messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    conversation_id INT NOT NULL,
    sender_id INT NOT NULL,
    message TEXT NOT NULL,
    attachments TEXT, -- JSON array of file URLs
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_conversation_id (conversation_id),
    INDEX idx_sender_id (sender_id)
);

-- ============================================
-- PAYMENT & TRANSACTIONS
-- ============================================

-- Transactions Table
CREATE TABLE transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    transaction_type ENUM('charge', 'refund', 'payout') NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    payment_method VARCHAR(50),
    gateway VARCHAR(50), -- 'stripe', 'paypal'
    gateway_transaction_id VARCHAR(255),
    status ENUM('pending', 'completed', 'failed', 'cancelled') DEFAULT 'pending',
    metadata TEXT, -- JSON for additional data
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    INDEX idx_order_id (order_id),
    INDEX idx_status (status)
);

-- Seller Payouts Table
CREATE TABLE seller_payouts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    seller_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
    payout_method VARCHAR(50),
    payout_reference VARCHAR(255),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP NULL,
    FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
    INDEX idx_seller_id (seller_id),
    INDEX idx_status (status)
);

-- ============================================
-- NOTIFICATIONS
-- ============================================

-- Notifications Table
CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    type VARCHAR(50) NOT NULL, -- 'order', 'message', 'review', 'product'
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    link VARCHAR(500),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_is_read (is_read)
);

-- Email Queue Table
CREATE TABLE email_queue (
    id INT AUTO_INCREMENT PRIMARY KEY,
    recipient_email VARCHAR(255) NOT NULL,
    recipient_name VARCHAR(255),
    subject VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    template VARCHAR(100),
    status ENUM('pending', 'sent', 'failed') DEFAULT 'pending',
    attempts INT DEFAULT 0,
    error_message TEXT,
    scheduled_at TIMESTAMP NULL,
    sent_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_status (status),
    INDEX idx_scheduled_at (scheduled_at)
);

-- ============================================
-- COUPONS & DISCOUNTS
-- ============================================

-- Coupons Table
CREATE TABLE coupons (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    description VARCHAR(255),
    type ENUM('percentage', 'fixed_amount', 'free_shipping') NOT NULL,
    value DECIMAL(10, 2) NOT NULL,
    min_purchase DECIMAL(10, 2) DEFAULT 0.00,
    max_discount DECIMAL(10, 2),
    usage_limit INT,
    usage_count INT DEFAULT 0,
    per_user_limit INT DEFAULT 1,
    valid_from TIMESTAMP NULL,
    valid_until TIMESTAMP NULL,
    status ENUM('active', 'inactive', 'expired') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_code (code),
    INDEX idx_status (status)
);

-- Coupon Usage Tracking
CREATE TABLE coupon_usage (
    id INT AUTO_INCREMENT PRIMARY KEY,
    coupon_id INT NOT NULL,
    user_id INT NOT NULL,
    order_id INT NOT NULL,
    discount_amount DECIMAL(10, 2) NOT NULL,
    used_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    INDEX idx_coupon_id (coupon_id),
    INDEX idx_user_id (user_id)
);

-- ============================================
-- ANALYTICS & REPORTS
-- ============================================

-- Product Views Tracking
CREATE TABLE product_views (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    user_id INT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_product_id (product_id),
    INDEX idx_viewed_at (viewed_at)
);

-- Search Queries (for analytics and improving search)
CREATE TABLE search_queries (
    id INT AUTO_INCREMENT PRIMARY KEY,
    query VARCHAR(255) NOT NULL,
    user_id INT,
    results_count INT DEFAULT 0,
    searched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_query (query),
    INDEX idx_searched_at (searched_at)
);

-- ============================================
-- SEED DATA
-- ============================================

-- Insert Admin User
INSERT INTO users (email, password, fullname, role, is_verified, status) VALUES
('admin@marketplace.com', '$2a$10$5K7MqYNE3JMsEYx8oQxdEOKWZGzxXkMTqzJQZ9PqP6fELqKZqZ6uW', 'Admin User', 'admin', TRUE, 'active');

-- Insert Test Customers
INSERT INTO users (email, password, fullname, phone, role, is_verified, status) VALUES
('customer1@test.com', '$2a$10$5K7MqYNE3JMsEYx8oQxdEOKWZGzxXkMTqzJQZ9PqP6fELqKZqZ6uW', 'John Customer', '+1234567890', 'customer', TRUE, 'active'),
('customer2@test.com', '$2a$10$5K7MqYNE3JMsEYx8oQxdEOKWZGzxXkMTqzJQZ9PqP6fELqKZqZ6uW', 'Jane Buyer', '+1987654321', 'customer', TRUE, 'active');

-- Insert Test Sellers
INSERT INTO users (email, password, fullname, phone, role, is_verified, status) VALUES
('seller1@test.com', '$2a$10$5K7MqYNE3JMsEYx8oQxdEOKWZGzxXkMTqzJQZ9PqP6fELqKZqZ6uW', 'Tech Store Owner', '+1555000111', 'seller', TRUE, 'active'),
('seller2@test.com', '$2a$10$5K7MqYNE3JMsEYx8oQxdEOKWZGzxXkMTqzJQZ9PqP6fELqKZqZ6uW', 'Fashion Boutique', '+1555000222', 'seller', TRUE, 'active'),
('seller3@test.com', '$2a$10$5K7MqYNE3JMsEYx8oQxdEOKWZGzxXkMTqzJQZ9PqP6fELqKZqZ6uW', 'Home Decor Pro', '+1555000333', 'seller', TRUE, 'active');

-- Create Seller Profiles
INSERT INTO sellers (user_id, shop_name, shop_description, status, rating) VALUES
(4, 'TechMart Electronics', 'Your one-stop shop for all electronics and gadgets', 'approved', 4.8),
(5, 'Fashion Avenue', 'Trendy fashion and accessories for everyone', 'approved', 4.6),
(6, 'HomeStyle Living', 'Beautiful home decor and lifestyle products', 'approved', 4.9);

-- Insert Sample Products
INSERT INTO products (seller_id, name, description, short_description, price, compare_price, category, brand, sku, stock, status, is_featured, rating, review_count) VALUES
(1, 'Wireless Noise-Cancelling Headphones', 'Premium wireless headphones with active noise cancellation, 30-hour battery life, and superior sound quality. Perfect for music lovers and frequent travelers.', 'Premium wireless headphones with ANC', 199.99, 249.99, 'electronics', 'TechSound', 'TS-WH-001', 50, 'active', TRUE, 4.7, 128),
(1, 'Smartphone Pro Max 5G', 'Latest flagship smartphone with 6.7" AMOLED display, 5G connectivity, triple camera system (108MP main), and all-day battery life.', 'Flagship 5G smartphone with pro cameras', 899.99, 999.99, 'electronics', 'PhoneTech', 'PT-SP-002', 30, 'active', TRUE, 4.8, 256),
(1, 'Ultra-Thin Laptop 16GB', 'Powerful ultrabook with Intel i7 processor, 16GB RAM, 512GB SSD, and stunning 14" display. Weighs only 2.5 lbs.', 'Lightweight laptop with powerful specs', 1299.99, 1499.99, 'electronics', 'LapPro', 'LP-UL-003', 20, 'active', TRUE, 4.9, 89),
(1, 'Smart Fitness Watch', 'Advanced fitness tracker with heart rate monitoring, GPS, sleep tracking, and 7-day battery life. Water resistant up to 50m.', 'Fitness smartwatch with health tracking', 299.99, 349.99, 'electronics', 'FitGear', 'FG-SW-004', 40, 'active', FALSE, 4.5, 203),
(1, 'True Wireless Earbuds Pro', 'Premium earbuds with active noise cancellation, wireless charging case, and 24-hour total battery life. Crystal clear calls.', 'ANC wireless earbuds with wireless charging', 149.99, 199.99, 'electronics', 'AudioMax', 'AM-EB-005', 60, 'active', FALSE, 4.6, 145),

(2, 'Classic White Leather Sneakers', 'Timeless white leather sneakers with comfortable cushioned sole. Perfect for casual and semi-formal occasions.', 'Comfortable white leather sneakers', 79.99, 99.99, 'fashion', 'StreetStyle', 'SS-SN-101', 100, 'active', TRUE, 4.4, 67),
(2, 'Vintage Denim Jacket', 'Classic denim jacket with vintage wash. Premium quality denim that gets better with age. Available in multiple sizes.', 'Premium vintage denim jacket', 89.99, 119.99, 'fashion', 'DenimCo', 'DC-DJ-102', 75, 'active', FALSE, 4.7, 92),
(2, 'Premium Cotton T-Shirt Pack', 'Pack of 3 soft cotton t-shirts in black, white, and gray. Preshrunk and tagless for maximum comfort.', '3-pack premium cotton tees', 34.99, 49.99, 'fashion', 'BasicWear', 'BW-TS-103', 150, 'active', FALSE, 4.3, 234),
(2, 'Polarized Designer Sunglasses', 'UV400 polarized sunglasses with metal frame. Includes protective case and cleaning cloth. Multiple color options.', 'Polarized sunglasses with UV protection', 129.99, 179.99, 'fashion', 'VisionStyle', 'VS-SG-104', 80, 'active', TRUE, 4.6, 156),
(2, 'Genuine Leather Backpack', 'Handcrafted leather backpack with laptop compartment (fits 15"), multiple pockets, and adjustable straps.', 'Premium leather backpack for work', 149.99, 199.99, 'fashion', 'LeatherCraft', 'LC-BP-105', 45, 'active', FALSE, 4.8, 78),

(3, 'Programmable Coffee Maker', '12-cup programmable coffee maker with thermal carafe, auto-brew, and 2-hour auto shutoff. Easy to clean.', 'Programmable 12-cup coffee maker', 79.99, 99.99, 'home', 'BrewMaster', 'BM-CM-201', 90, 'active', FALSE, 4.5, 112),
(3, 'Modern LED Desk Lamp', 'Adjustable LED desk lamp with 5 brightness levels, USB charging port, and touch control. Eye-caring technology.', 'LED desk lamp with USB charging', 39.99, 59.99, 'home', 'LightUp', 'LU-DL-202', 120, 'active', FALSE, 4.4, 89),
(3, 'Ultra-Soft Microfiber Throw Blanket', 'Luxuriously soft throw blanket (50"x60") made from premium microfiber. Perfect for couch or bed. Machine washable.', 'Soft microfiber throw blanket', 29.99, 44.99, 'home', 'CozyHome', 'CH-TB-203', 200, 'active', TRUE, 4.7, 301),
(3, 'Minimalist Wall Clock 12"', 'Silent non-ticking wall clock with modern design. Battery operated (battery included). Perfect for any room.', 'Silent minimalist wall clock', 44.99, 64.99, 'home', 'TimeStyle', 'TS-WC-204', 85, 'active', FALSE, 4.6, 67),
(3, 'Indoor Plant Set with Pots', 'Set of 3 easy-care indoor plants (Snake Plant, Pothos, Peace Lily) with modern ceramic pots. Purifies air naturally.', '3-plant set with decorative pots', 54.99, 74.99, 'home', 'GreenLife', 'GL-PS-205', 65, 'active', FALSE, 4.8, 134),

(1, 'Bluetooth Speaker Waterproof', 'Portable waterproof Bluetooth speaker with 360° sound, 12-hour battery, and built-in microphone. IPX7 rated.', 'Waterproof portable Bluetooth speaker', 59.99, 79.99, 'electronics', 'SoundWave', 'SW-BS-006', 110, 'active', FALSE, 4.5, 178),
(2, 'Canvas Messenger Bag', 'Vintage canvas messenger bag with leather accents. Fits 13" laptop. Adjustable shoulder strap.', 'Vintage canvas laptop messenger bag', 64.99, 89.99, 'fashion', 'UrbanCarry', 'UC-MB-106', 95, 'active', FALSE, 4.4, 54),
(3, 'Aromatherapy Essential Oil Diffuser', 'Ultrasonic essential oil diffuser with 7 LED color lights, auto shutoff, and whisper-quiet operation. 300ml capacity.', 'Essential oil diffuser with LED lights', 34.99, 49.99, 'home', 'ZenAroma', 'ZA-OD-206', 140, 'active', TRUE, 4.6, 223),
(1, '4K Webcam with Microphone', 'Professional 4K webcam with dual microphones, auto-focus, and low-light correction. Perfect for streaming and video calls.', '4K webcam for streaming and calls', 89.99, 119.99, 'electronics', 'WebCamPro', 'WP-WC-007', 70, 'active', FALSE, 4.7, 95),
(2, 'Wool Beanie Winter Hat', 'Soft merino wool beanie with fleece lining. One size fits most. Available in 5 colors.', 'Warm wool beanie with fleece lining', 24.99, 34.99, 'fashion', 'WarmWear', 'WW-BN-107', 180, 'active', FALSE, 4.5, 167);

-- Insert Product Images
INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES
-- Headphones
(1, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80', TRUE, 1),
(1, 'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&q=80', FALSE, 2),
-- Smartphone
(2, 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&q=80', TRUE, 1),
(2, 'https://images.unsplash.com/photo-1592286927505-b21f7fd4d203?w=800&q=80', FALSE, 2),
-- Laptop
(3, 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&q=80', TRUE, 1),
-- Smartwatch
(4, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80', TRUE, 1),
-- Earbuds
(5, 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&q=80', TRUE, 1),
-- Sneakers
(6, 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800&q=80', TRUE, 1),
-- Denim Jacket
(7, 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&q=80', TRUE, 1),
-- T-shirts
(8, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&q=80', TRUE, 1),
-- Sunglasses
(9, 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&q=80', TRUE, 1),
-- Backpack
(10, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80', TRUE, 1),
-- Coffee Maker
(11, 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=800&q=80', TRUE, 1),
-- Desk Lamp
(12, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&q=80', TRUE, 1),
-- Throw Blanket
(13, 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&q=80', TRUE, 1),
-- Wall Clock
(14, 'https://images.unsplash.com/photo-1563861826100-9cb868fdbe1c?w=800&q=80', TRUE, 1),
-- Plants
(15, 'https://images.unsplash.com/photo-1459156212016-c812468e2115?w=800&q=80', TRUE, 1);

-- Insert Product Variations (example for some products)
INSERT INTO product_variations (product_id, variation_type, variation_value, price_adjustment, stock) VALUES
-- Headphones colors
(1, 'color', 'Black', 0.00, 25),
(1, 'color', 'White', 0.00, 15),
(1, 'color', 'Silver', 0.00, 10),
-- Smartphone storage
(2, 'storage', '128GB', 0.00, 15),
(2, 'storage', '256GB', 100.00, 10),
(2, 'storage', '512GB', 200.00, 5),
-- Sneakers sizes
(6, 'size', 'US 8', 0.00, 20),
(6, 'size', 'US 9', 0.00, 25),
(6, 'size', 'US 10', 0.00, 25),
(6, 'size', 'US 11', 0.00, 20),
(6, 'size', 'US 12', 0.00, 10),
-- Denim Jacket sizes
(7, 'size', 'Small', 0.00, 20),
(7, 'size', 'Medium', 0.00, 25),
(7, 'size', 'Large', 0.00, 20),
(7, 'size', 'X-Large', 0.00, 10);

-- Insert Sample Reviews
INSERT INTO product_reviews (product_id, user_id, rating, title, comment, is_verified_purchase, helpful_count, status) VALUES
(1, 2, 5, 'Amazing sound quality!', 'Best headphones I have ever owned. The noise cancellation is incredible and battery life is as advertised. Highly recommend!', TRUE, 23, 'approved'),
(1, 3, 4, 'Great but a bit pricey', 'Sound quality is excellent and very comfortable for long use. Only downside is the price, but you get what you pay for.', TRUE, 12, 'approved'),
(2, 2, 5, 'Best phone on the market', 'Camera quality is outstanding. The 5G is super fast. Battery easily lasts all day with heavy use.', TRUE, 45, 'approved'),
(3, 3, 5, 'Perfect for work and travel', 'Super lightweight and powerful. The screen is beautiful and battery life is great. Perfect laptop for professionals.', TRUE, 18, 'approved'),
(6, 2, 4, 'Comfortable and stylish', 'Really comfortable sneakers that go with everything. True to size. Would buy again.', TRUE, 8, 'approved');

-- Insert Sample Coupons
INSERT INTO coupons (code, description, type, value, min_purchase, usage_limit, valid_from, valid_until, status) VALUES
('WELCOME10', 'Welcome discount for new customers', 'percentage', 10.00, 50.00, 1000, NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY), 'active'),
('SAVE20', '20% off on orders over $100', 'percentage', 20.00, 100.00, 500, NOW(), DATE_ADD(NOW(), INTERVAL 15 DAY), 'active'),
('FREESHIP', 'Free shipping on all orders', 'free_shipping', 0.00, 30.00, NULL, NOW(), DATE_ADD(NOW(), INTERVAL 60 DAY), 'active'),
('FLASH50', '$50 off on orders over $200', 'fixed_amount', 50.00, 200.00, 100, NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY), 'active');
