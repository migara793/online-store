# Multi-Vendor Marketplace Dockerfile
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies (including stripe and nodemailer)
RUN npm install --production

# Copy application files
COPY backend/ ./backend/
COPY public/ ./public/
COPY admin/ ./admin/
COPY .env* ./

# Create seller directory (future frontend)
RUN mkdir -p ./seller

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s \
  CMD node -e "require('http').get('http://localhost:5000/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start marketplace server
CMD ["node", "backend/server-marketplace.js"]