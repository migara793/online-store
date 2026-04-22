-- Online Store Database Schema

-- Create Database
CREATE DATABASE IF NOT EXISTS online_store;
USE online_store;

-- Products Table
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    category VARCHAR(100) NOT NULL,
    image VARCHAR(500),
    stock INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_category (category)
);

-- Admin Users Table
CREATE TABLE IF NOT EXISTS admin_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Customers Table
CREATE TABLE IF NOT EXISTS customers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    fullname VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Orders Table
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT,
    fullname VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    address TEXT NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    zip VARCHAR(20) NOT NULL,
    country VARCHAR(100) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    shipping DECIMAL(10, 2) NOT NULL,
    total DECIMAL(10, 2) NOT NULL,
    status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- Order Items Table
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT,
    product_name VARCHAR(255) NOT NULL,
    product_price DECIMAL(10, 2) NOT NULL,
    quantity INT NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

-- Insert Default Admin User (username: admin, password: admin123)
-- Password hash for 'admin123' using bcrypt
INSERT INTO admin_users (username, email, password)
VALUES ('admin', 'admin@store.com', '$2a$10$5K7MqYNE3JMsEYx8oQxdEOKWZGzxXkMTqzJQZ9PqP6fELqKZqZ6uW')
ON DUPLICATE KEY UPDATE username=username;

-- Insert Sample Products
INSERT INTO products (name, description, price, category, image, stock) VALUES
('Wireless Headphones', 'Premium noise-cancelling wireless headphones with 30-hour battery life.', 199.99, 'electronics', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&q=80', 50),
('Smartphone Pro', 'Latest flagship smartphone with advanced camera system and 5G connectivity.', 899.99, 'electronics', 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=500&q=80', 30),
('Laptop Ultra', 'Powerful ultrabook with 16GB RAM, 512GB SSD, and stunning display.', 1299.99, 'electronics', 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=500&q=80', 20),
('Smart Watch', 'Fitness tracking smartwatch with heart rate monitor and GPS.', 299.99, 'electronics', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80', 40),
('Wireless Earbuds', 'Compact true wireless earbuds with active noise cancellation.', 149.99, 'electronics', 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=500&q=80', 60),
('Classic White Sneakers', 'Comfortable and stylish white leather sneakers for everyday wear.', 79.99, 'fashion', 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=500&q=80', 100),
('Denim Jacket', 'Vintage-style denim jacket with comfortable fit and durable material.', 89.99, 'fashion', 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=500&q=80', 75),
('Cotton T-Shirt Pack', 'Pack of 3 premium cotton t-shirts in assorted colors.', 34.99, 'fashion', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500&q=80', 150),
('Designer Sunglasses', 'Polarized sunglasses with UV protection and modern design.', 129.99, 'fashion', 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=500&q=80', 80),
('Leather Backpack', 'Genuine leather backpack with laptop compartment and multiple pockets.', 149.99, 'fashion', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80', 45),
('Coffee Maker', 'Programmable coffee maker with thermal carafe and auto-brew feature.', 79.99, 'home', 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=500&q=80', 90),
('Desk Lamp', 'Modern LED desk lamp with adjustable brightness and USB charging port.', 39.99, 'home', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500&q=80', 120),
('Throw Blanket', 'Soft and cozy throw blanket made from premium microfiber material.', 29.99, 'home', 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=500&q=80', 200),
('Wall Clock', 'Minimalist wall clock with silent movement and modern design.', 44.99, 'home', 'https://images.unsplash.com/photo-1563861826100-9cb868fdbe1c?w=500&q=80', 85),
('Indoor Plant Set', 'Set of 3 easy-care indoor plants with decorative pots.', 54.99, 'home', 'https://images.unsplash.com/photo-1459156212016-c812468e2115?w=500&q=80', 65),
('JavaScript Mastery', 'Comprehensive guide to modern JavaScript programming and best practices.', 39.99, 'books', 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=500&q=80', 110),
('The Art of Design', 'Exploring principles of visual design and creative thinking.', 44.99, 'books', 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=500&q=80', 95),
('Mindfulness Guide', 'Practical guide to meditation and mindful living for beginners.', 24.99, 'books', 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=500&q=80', 130),
('Cooking Essentials', 'Master the fundamentals of cooking with easy-to-follow recipes.', 34.99, 'books', 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=500&q=80', 105),
('Travel Photography', 'Capture stunning travel moments with professional photography techniques.', 49.99, 'books', 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=500&q=80', 70)
ON DUPLICATE KEY UPDATE name=name;