# API Testing Guide

Quick guide to test all marketplace features using cURL or Postman.

## 1. User Registration & Authentication

### Register as Customer
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "password123",
    "fullname": "Test User",
    "phone": "+1234567890",
    "role": "customer"
  }'
```

### Register as Seller
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testseller@example.com",
    "password": "password123",
    "fullname": "Test Seller",
    "phone": "+1234567890",
    "role": "seller"
  }'
```

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "password123"
  }'
```

**Response includes `token` - save this for authenticated requests!**

## 2. Seller Operations

### Register Seller Profile (requires seller account)
```bash
TOKEN="your_jwt_token_here"

curl -X POST http://localhost:5000/api/sellers/register \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "shop_name": "Tech World",
    "shop_description": "Best electronics in town",
    "business_type": "company"
  }'
```

### Get Seller Dashboard Stats
```bash
curl -X GET http://localhost:5000/api/sellers/dashboard/stats \
  -H "Authorization: Bearer $TOKEN"
```

### Add Product (as seller)
```bash
curl -X POST http://localhost:5000/api/sellers/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Wireless Mouse",
    "description": "Ergonomic wireless mouse with long battery life",
    "short_description": "Wireless mouse",
    "price": 29.99,
    "compare_price": 39.99,
    "category": "electronics",
    "brand": "TechBrand",
    "sku": "MOUSE-001",
    "stock": 100
  }'
```

## 3. Browse Products

### Get All Products
```bash
curl -X GET "http://localhost:5000/api/products?page=1&limit=10"
```

### Filter Products
```bash
curl -X GET "http://localhost:5000/api/products?category=electronics&min_price=20&max_price=100&sort=price_asc"
```

### Search Products
```bash
curl -X GET "http://localhost:5000/api/products?search=wireless"
```

### Get Product Details
```bash
curl -X GET http://localhost:5000/api/products/1
```

### Get Featured Products
```bash
curl -X GET http://localhost:5000/api/products/featured/list
```

## 4. Shopping Cart

### Add to Cart
```bash
curl -X POST http://localhost:5000/api/cart \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "product_id": 1,
    "quantity": 2
  }'
```

### Get Cart
```bash
curl -X GET http://localhost:5000/api/cart \
  -H "Authorization: Bearer $TOKEN"
```

### Update Cart Item
```bash
curl -X PUT http://localhost:5000/api/cart/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "quantity": 3
  }'
```

### Remove from Cart
```bash
curl -X DELETE http://localhost:5000/api/cart/1 \
  -H "Authorization: Bearer $TOKEN"
```

## 5. Wishlist

### Add to Wishlist
```bash
curl -X POST http://localhost:5000/api/wishlist \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "product_id": 1
  }'
```

### Get Wishlist
```bash
curl -X GET http://localhost:5000/api/wishlist \
  -H "Authorization: Bearer $TOKEN"
```

### Remove from Wishlist
```bash
curl -X DELETE http://localhost:5000/api/wishlist/1 \
  -H "Authorization: Bearer $TOKEN"
```

## 6. Orders

### Create Order from Cart
```bash
curl -X POST http://localhost:5000/api/orders/from-cart \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "shipping_address": {
      "fullname": "John Doe",
      "email": "john@example.com",
      "phone": "+1234567890",
      "address_line1": "123 Main Street",
      "address_line2": "Apt 4B",
      "city": "New York",
      "state": "NY",
      "zip": "10001",
      "country": "USA"
    },
    "payment_method": "cod",
    "customer_notes": "Please call before delivery"
  }'
```

### Apply Coupon Code
```bash
curl -X POST http://localhost:5000/api/orders/apply-coupon \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "coupon_code": "WELCOME10",
    "cart_total": 100
  }'
```

### Get User Orders
```bash
curl -X GET http://localhost:5000/api/auth/orders \
  -H "Authorization: Bearer $TOKEN"
```

### Get Order Details
```bash
curl -X GET http://localhost:5000/api/auth/orders/1 \
  -H "Authorization: Bearer $TOKEN"
```

### Cancel Order
```bash
curl -X PUT http://localhost:5000/api/orders/1/cancel \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "reason": "Changed my mind"
  }'
```

## 7. Reviews

### Add Product Review
```bash
curl -X POST http://localhost:5000/api/products/1/reviews \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "rating": 5,
    "title": "Excellent Product!",
    "comment": "This product exceeded my expectations. Highly recommended!"
  }'
```

### Get Product Reviews
```bash
curl -X GET "http://localhost:5000/api/products/1/reviews?page=1&limit=10&sort=newest"
```

### Mark Review as Helpful
```bash
curl -X POST http://localhost:5000/api/products/1/reviews/1/helpful \
  -H "Authorization: Bearer $TOKEN"
```

## 8. Messaging

### Start Conversation with Seller
```bash
curl -X POST http://localhost:5000/api/messages/conversations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "seller_id": 4,
    "product_id": 1,
    "subject": "Question about the product",
    "message": "Is this product available in blue color?"
  }'
```

### Get Conversations
```bash
curl -X GET http://localhost:5000/api/messages/conversations \
  -H "Authorization: Bearer $TOKEN"
```

### Get Messages in Conversation
```bash
curl -X GET http://localhost:5000/api/messages/conversations/1/messages \
  -H "Authorization: Bearer $TOKEN"
```

### Send Message
```bash
curl -X POST http://localhost:5000/api/messages/conversations/1/messages \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Yes, we have blue color in stock!"
  }'
```

## 9. User Profile & Addresses

### Get Profile
```bash
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer $TOKEN"
```

### Update Profile
```bash
curl -X PUT http://localhost:5000/api/auth/profile \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "fullname": "John Updated Doe",
    "phone": "+1987654321"
  }'
```

### Add Address
```bash
curl -X POST http://localhost:5000/api/auth/addresses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "address_line1": "456 Oak Avenue",
    "city": "Boston",
    "state": "MA",
    "zip": "02101",
    "country": "USA",
    "is_default": true
  }'
```

### Get User Addresses
```bash
curl -X GET http://localhost:5000/api/auth/addresses \
  -H "Authorization: Bearer $TOKEN"
```

## 10. Available Coupons (from seed data)

Test these coupon codes:

- **WELCOME10** - 10% off on orders over $50
- **SAVE20** - 20% off on orders over $100
- **FREESHIP** - Free shipping on orders over $30
- **FLASH50** - $50 off on orders over $200

## Testing Workflow Example

1. **Register as customer** → Get token
2. **Browse products** → Find product IDs
3. **Add products to cart**
4. **View cart** → Verify items
5. **Create order** → Use "COD" for testing without Stripe
6. **View order details**
7. **Add product review** (if order delivered)

For seller workflow:
1. **Register as seller** → Get token
2. **Create seller profile**
3. **Add products**
4. **View seller dashboard stats**
5. **Manage orders**

## Postman Collection

Import this in Postman for easier testing:

1. Create new collection "Marketplace API"
2. Add environment variable: `BASE_URL = http://localhost:5000`
3. Add environment variable: `TOKEN = <your_jwt_token>`
4. Use `{{BASE_URL}}` and `{{TOKEN}}` in requests

## Health Check

```bash
curl http://localhost:5000/api/health
```

This should return server status and all enabled features.

---

**Happy Testing! 🚀**
