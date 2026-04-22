#!/bin/bash

echo "=========================================="
echo "Multi-Vendor Marketplace Deployment"
echo "=========================================="
echo ""

# Stop old containers
echo "1. Stopping old containers..."
docker stop online-store-mysql online-store-backend marketplace-mysql marketplace-backend 2>/dev/null || true
docker rm online-store-mysql online-store-backend marketplace-mysql marketplace-backend 2>/dev/null || true
docker-compose down 2>/dev/null || docker compose down 2>/dev/null || true

echo ""
echo "2. Building and starting services..."
echo "   This may take a few minutes on first run..."
docker compose up -d --build

echo ""
echo "3. Waiting for services to start..."
sleep 30

echo ""
echo "4. Checking container status..."
docker compose ps

echo ""
echo "5. Testing API health..."
sleep 10
curl -s http://localhost:8888/api/health | json_pp || echo "API not ready yet, give it a few more seconds..."

echo ""
echo "=========================================="
echo "Deployment Complete!"
echo "=========================================="
echo ""
echo "Access URLs:"
echo "  - Customer Site:  http://localhost:8888"
echo "  - Admin Panel:    http://localhost:8888/admin"
echo "  - Seller Dashboard: http://localhost:8888/seller"
echo "  - API Health:     http://localhost:8888/api/health"
echo ""
echo "Test Accounts:"
echo "  - Admin: admin@marketplace.com / admin123"
echo "  - Seller: seller1@test.com / admin123"
echo "  - Customer: customer1@test.com / admin123"
echo ""
echo "View logs with: docker compose logs -f"
echo "Stop services with: docker compose down"
echo ""
