# Docker Deployment Guide - Multi-Vendor Marketplace

## Quick Start (Deploy Now!)

### 1. Stop Old Containers (if running)
```bash
cd ~/Desktop/online-store

# Stop and remove old containers
docker stop online-store-mysql online-store-backend 2>/dev/null || true
docker rm online-store-mysql online-store-backend 2>/dev/null || true

# Or use docker-compose
docker-compose down
```

### 2. Clean Up Old Networks (Optional)
```bash
docker network rm online-store-network 2>/dev/null || true
```

### 3. Build and Start Marketplace
```bash
# Build and start all services
docker-compose up -d --build

# View logs
docker-compose logs -f
```

### 4. Wait for Services to Start
The database initialization takes about 30 seconds. Watch the logs:
```bash
docker-compose logs -f backend
```

Wait for:
```
🚀 Multi-Vendor Marketplace Server
📡 Server running on port 5000
```

### 5. Access Your Marketplace

- **Customer Site:** http://localhost:8888
- **API Health Check:** http://localhost:8888/api/health
- **Admin Panel:** http://localhost:8888/admin
- **Seller Dashboard:** http://localhost:8888/seller

---

## Verify Deployment

### Check Services Status
```bash
docker-compose ps
```

Should show:
```
NAME                  STATUS              PORTS
marketplace-backend   Up (healthy)        0.0.0.0:8888->5000/tcp
marketplace-mysql     Up (healthy)        0.0.0.0:3307->3306/tcp
```

### Test API
```bash
# Health check
curl http://localhost:8888/api/health

# Get products
curl http://localhost:8888/api/products?limit=5

# Register a user
curl -X POST http://localhost:8888/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "fullname": "Test User",
    "role": "customer"
  }'
```

### Check Database
```bash
# Connect to MySQL
docker exec -it marketplace-mysql mysql -uroot -prootpassword online_store

# Inside MySQL, run:
SHOW TABLES;
SELECT COUNT(*) FROM products;
SELECT COUNT(*) FROM users;
SELECT * FROM sellers;
```

---

## Container Management

### View Logs
```bash
# All services
docker-compose logs -f

# Backend only
docker-compose logs -f backend

# MySQL only
docker-compose logs -f mysql

# Last 100 lines
docker-compose logs --tail=100
```

### Restart Services
```bash
# Restart all
docker-compose restart

# Restart backend only
docker-compose restart backend

# Restart MySQL only
docker-compose restart mysql
```

### Stop Services
```bash
# Stop without removing
docker-compose stop

# Stop and remove containers
docker-compose down

# Stop and remove everything (including volumes - DATA WILL BE LOST!)
docker-compose down -v
```

### Access Container Shell
```bash
# Backend shell
docker exec -it marketplace-backend sh

# MySQL shell
docker exec -it marketplace-mysql bash
```

---

## Database Management

### Backup Database
```bash
# Create backup
docker exec marketplace-mysql mysqldump -uroot -prootpassword online_store > backup_$(date +%Y%m%d_%H%M%S).sql

# Or use docker-compose
docker-compose exec mysql mysqldump -uroot -prootpassword online_store > backup.sql
```

### Restore Database
```bash
# From backup file
docker exec -i marketplace-mysql mysql -uroot -prootpassword online_store < backup.sql
```

### Reset Database (Clean Start)
```bash
# Stop services
docker-compose down

# Remove MySQL data volume (WARNING: All data will be lost!)
docker volume rm online-store_mysql_data

# Start again (will recreate database from scratch)
docker-compose up -d --build
```

### Access MySQL Directly
```bash
docker exec -it marketplace-mysql mysql -uroot -prootpassword online_store
```

Useful queries:
```sql
-- Check tables
SHOW TABLES;

-- Count records
SELECT COUNT(*) FROM products;
SELECT COUNT(*) FROM users;
SELECT COUNT(*) FROM orders;

-- View sample data
SELECT * FROM products LIMIT 5;
SELECT * FROM sellers;
SELECT email, fullname, role FROM users;

-- Check seller products
SELECT p.name, p.price, s.shop_name
FROM products p
JOIN sellers s ON p.seller_id = s.id
LIMIT 10;
```

---

## Troubleshooting

### Problem: Containers won't start

**Solution:**
```bash
# Check if ports are in use
lsof -i :8888
lsof -i :3307

# Kill processes if needed
kill -9 <PID>

# Or change ports in docker-compose.yml
```

### Problem: Database connection failed

**Solution:**
```bash
# Check MySQL is healthy
docker-compose ps

# Check MySQL logs
docker-compose logs mysql

# Wait longer (database initialization takes time)
sleep 30

# Restart backend
docker-compose restart backend
```

### Problem: "Can't connect to MySQL server"

**Solution:**
```bash
# Increase sleep time in docker-compose.yml
# Change: command: sh -c "sleep 15 && npm start"
# To: command: sh -c "sleep 30 && npm start"

# Then restart
docker-compose down
docker-compose up -d --build
```

### Problem: Database tables not created

**Solution:**
```bash
# Manually import schema
docker exec -i marketplace-mysql mysql -uroot -prootpassword online_store < backend/database-marketplace.sql

# Or rebuild everything
docker-compose down -v
docker-compose up -d --build
```

### Problem: Permission errors

**Solution:**
```bash
# Fix file permissions
sudo chown -R $USER:$USER .

# Or run docker with sudo (not recommended)
sudo docker-compose up -d
```

### Problem: Out of disk space

**Solution:**
```bash
# Remove unused Docker resources
docker system prune -a

# Remove all volumes (WARNING: data loss!)
docker volume prune
```

---

## Environment Variables

Update in `docker-compose.yml` or create `.env.docker`:

```yaml
environment:
  # Database
  DB_HOST: mysql
  DB_USER: root
  DB_PASSWORD: rootpassword
  DB_NAME: online_store
  DB_PORT: 3306

  # Server
  PORT: 5000
  NODE_ENV: development

  # Security
  JWT_SECRET: your-super-secret-key-change-this

  # Stripe (get from https://stripe.com)
  STRIPE_SECRET_KEY: sk_test_your_key
  STRIPE_PUBLISHABLE_KEY: pk_test_your_key

  # Email (optional)
  EMAIL_HOST: smtp.gmail.com
  EMAIL_PORT: 587
  EMAIL_USER: your-email@gmail.com
  EMAIL_PASSWORD: your-app-password
```

---

## Production Deployment

For production, update `docker-compose.yml`:

```yaml
services:
  mysql:
    restart: always
    environment:
      MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD}
    volumes:
      - /var/lib/mysql:/var/lib/mysql  # Use host volume

  backend:
    restart: always
    environment:
      NODE_ENV: production
      JWT_SECRET: ${JWT_SECRET}
      STRIPE_SECRET_KEY: ${STRIPE_SECRET_KEY}
    # Add nginx reverse proxy
    # Add SSL certificates
```

---

## Monitoring

### Check Resource Usage
```bash
# Real-time stats
docker stats

# Specific container
docker stats marketplace-backend marketplace-mysql
```

### Health Checks
```bash
# Check backend health
curl http://localhost:8888/api/health

# Check MySQL health
docker exec marketplace-mysql mysqladmin ping -h localhost -uroot -prootpassword
```

### Container Logs with Timestamps
```bash
docker-compose logs -f -t
```

---

## Advanced Configuration

### Custom Network
```bash
# Create custom network
docker network create --driver bridge marketplace-net

# Update docker-compose.yml to use it
```

### Volume Management
```bash
# List volumes
docker volume ls

# Inspect volume
docker volume inspect online-store_mysql_data

# Backup volume
docker run --rm -v online-store_mysql_data:/data -v $(pwd):/backup alpine tar czf /backup/mysql_data_backup.tar.gz /data
```

### Multi-Stage Build (Optimize Image Size)
Update Dockerfile:
```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM node:18-alpine
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY . .
CMD ["node", "backend/server-marketplace.js"]
```

---

## Quick Commands Reference

```bash
# Start services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Rebuild and restart
docker-compose up -d --build

# Check status
docker-compose ps

# Access MySQL
docker exec -it marketplace-mysql mysql -uroot -prootpassword online_store

# Access backend shell
docker exec -it marketplace-backend sh

# Backup database
docker exec marketplace-mysql mysqldump -uroot -prootpassword online_store > backup.sql

# View resource usage
docker stats

# Clean up
docker system prune -a
```

---

## Test Accounts (Seeded in Database)

### Customers
- customer1@test.com / admin123
- customer2@test.com / admin123

### Sellers
- seller1@test.com / admin123
- seller2@test.com / admin123
- seller3@test.com / admin123

### Admin
- admin@marketplace.com / admin123

---

## Next Steps After Deployment

1. **Test the API**
   - Use curl commands from `API-TESTING-GUIDE.md`
   - Or use Postman

2. **Check Sample Data**
   - 20 sample products loaded
   - 3 seller shops created
   - 4 sample coupons active

3. **Start Building Frontend**
   - Update `public/` files to use new API
   - Create seller dashboard in `seller/`

4. **Configure Stripe**
   - Get API keys from stripe.com
   - Update docker-compose.yml
   - Restart containers

---

**Your marketplace is now running in Docker! 🐳**

Access it at: http://localhost:8888

For API documentation, see: `API-TESTING-GUIDE.md`
For setup details, see: `MARKETPLACE-SETUP.md`
