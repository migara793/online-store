# Online Store - Full E-Commerce Platform

A complete e-commerce platform with backend API, MySQL database, admin panel, and order management.

## ✅ Features Implemented

### Frontend
- ✅ Home page with featured products
- ✅ Products listing with search and category filtering
- ✅ Product detail pages
- ✅ Shopping cart with LocalStorage
- ✅ Checkout with form validation
- ✅ Responsive design (mobile/tablet/desktop)

### Backend (Node.js + Express)
- ✅ RESTful API endpoints
- ✅ MySQL database integration
- ✅ Products API (GET all, GET by ID, search, filter)
- ✅ Orders API (CREATE orders, GET order details)
- ✅ JWT Authentication for admin
- ✅ CORS enabled

### Database (MySQL)
- ✅ Products table with stock management
- ✅ Orders table with customer information
- ✅ Order items table (many-to-many relationship)
- ✅ Customers table
- ✅ Admin users table with bcrypt passwords
- ✅ 20 sample products preloaded

### Admin Panel
- ✅ Secure login system (JWT)
- ✅ Dashboard with statistics
- ✅ Products management (Add/Edit/Delete)
- ✅ Orders management (View/Update status)
- ✅ Stock management
- ✅ Order status tracking (pending/processing/shipped/delivered/cancelled)

## 🚀 Getting Started

### Prerequisites
- Docker & Docker Compose installed
- Port 8888 available
- Port 3307 available (MySQL)

### Installation

1. **Clone or navigate to the project:**
   ```bash
   cd ~/Desktop/online-store
   ```

2. **Start with Docker Compose (Recommended):**
   ```bash
   docker compose up -d
   ```

   Or manually start containers:
   ```bash
   # Create network
   docker network create online-store-network

   # Start MySQL
   docker run -d --name online-store-mysql \\
     --network online-store-network \\
     -e MYSQL_ROOT_PASSWORD=rootpassword \\
     -e MYSQL_DATABASE=online_store \\
     -p 3307:3306 \\
     -v $(pwd)/backend/database.sql:/docker-entrypoint-initdb.d/database.sql \\
     mysql:8.0

   # Wait for MySQL to be ready (30 seconds)
   sleep 30

   # Build and start backend
   docker build -t online-store-backend .
   docker run -d --name online-store-backend \\
     --network online-store-network \\
     -p 8888:5000 \\
     -e DB_HOST=online-store-mysql \\
     -e DB_USER=root \\
     -e DB_PASSWORD=rootpassword \\
     -e DB_NAME=online_store \\
     -e PORT=5000 \\
     online-store-backend
   ```

3. **Access the application:**
   - **Customer Site**: http://localhost:8888
   - **Admin Panel**: http://localhost:8888/admin

## 🔑 Admin Credentials

- **Username**: `admin`
- **Password**: `admin123`

## 📡 API Endpoints

### Products
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get product by ID
- `GET /api/products/featured/list` - Get featured products
- `GET /api/products?category=electronics` - Filter by category
- `GET /api/products?search=phone` - Search products

### Orders
- `POST /api/orders` - Create new order
- `GET /api/orders/:id` - Get order details

### Admin (Requires Authentication)
- `POST /api/admin/login` - Admin login
- `GET /api/admin/products` - Get all products
- `POST /api/admin/products` - Add new product
- `PUT /api/admin/products/:id` - Update product
- `DELETE /api/admin/products/:id` - Delete product
- `GET /api/admin/orders` - Get all orders
- `GET /api/admin/orders/:id` - Get order details
- `PUT /api/admin/orders/:id/status` - Update order status
- `GET /api/admin/dashboard/stats` - Get dashboard statistics

## 📊 Database Schema

### Products
- id, name, description, price, category, image, stock, created_at, updated_at

### Orders
- id, customer_id, fullname, email, phone, address, city, state, zip, country, subtotal, shipping, total, status, created_at, updated_at

### Order Items
- id, order_id, product_id, product_name, product_price, quantity, subtotal

### Customers
- id, email, fullname, phone, created_at

### Admin Users
- id, username, email, password (bcrypt hashed), created_at

## 🛠️ Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js, Express.js
- **Database**: MySQL 8.0
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcrypt
- **Containerization**: Docker & Docker Compose

## 📦 Project Structure

```
online-store/
├── backend/
│   ├── server.js           # Main server file
│   ├── db.js               # Database connection
│   ├── database.sql        # Database schema & seed data
│   ├── routes/
│   │   ├── products.js     # Products API routes
│   │   ├── orders.js       # Orders API routes
│   │   └── admin.js        # Admin API routes
│   └── middleware/
│       └── auth.js         # JWT authentication middleware
├── public/                 # Frontend files
│   ├── index.html
│   ├── products.html
│   ├── product-detail.html
│   ├── cart.html
│   ├── checkout.html
│   ├── css/
│   │   ├── style.css
│   │   └── responsive.css
│   └── js/
│       ├── products.js     # API integration
│       ├── cart.js         # Cart management
│       └── main.js         # Main functionality
├── admin/                  # Admin panel
│   ├── index.html
│   ├── admin.css
│   └── admin.js
├── package.json
├── Dockerfile
├── docker-compose.yml
└── .env

```

## 🔍 Testing

### Test the Customer Flow:
1. Browse products at http://localhost:8888
2. Add items to cart
3. Go to checkout
4. Fill in shipping information
5. Place order

### Test the Admin Panel:
1. Go to http://localhost:8888/admin
2. Login with admin/admin123
3. View dashboard statistics
4. Add/edit/delete products
5. View and manage orders

## 🐛 Troubleshooting

### Containers not starting:
```bash
# Check logs
docker logs online-store-mysql
docker logs online-store-backend

# Restart containers
docker restart online-store-mysql
docker restart online-store-backend
```

### Database connection issues:
```bash
# Connect to MySQL container
docker exec -it online-store-mysql mysql -uroot -prootpassword online_store

# Check if tables exist
SHOW TABLES;
```

### Port already in use:
```bash
# Find process using port
lsof -i :8888
lsof -i :3307

# Change ports in docker-compose.yml
```

## 📝 Environment Variables

Configure in `.env` or `docker-compose.yml`:

- `DB_HOST` - MySQL host (default: mysql)
- `DB_USER` - Database user (default: root)
- `DB_PASSWORD` - Database password (default: rootpassword)
- `DB_NAME` - Database name (default: online_store)
- `PORT` - Server port (default: 5000)
- `JWT_SECRET` - JWT secret key (change in production!)

## 🚀 Future Enhancements

- Payment gateway integration (Stripe/PayPal)
- User authentication & accounts
- Product reviews and ratings
- Email notifications for orders
- Image upload for products
- Advanced analytics
- Inventory alerts
- Coupon/discount system
- Wishlist functionality

## 📄 License

MIT License

---

**Developed with**: Node.js + Express + MySQL + Docker# online-store
