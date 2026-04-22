// Database connection configuration
require('dotenv').config();

// Use fallback JSON database by default (MySQL not configured)
console.log('📁 Using JSON file database');
const fallbackDb = require('./db-fallback.js');

module.exports = fallbackDb;