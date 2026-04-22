// Products API Integration
const API_BASE = '/api';
let products = [];

// Fetch all products from API
async function fetchProducts(category = null, search = null) {
    try {
        let url = `${API_BASE}/products`;
        const params = new URLSearchParams();

        if (category && category !== 'all') {
            params.append('category', category);
        }
        if (search) {
            params.append('search', search);
        }

        if (params.toString()) {
            url += '?' + params.toString();
        }

        const response = await fetch(url);
        if (response.ok) {
            const data = await response.json();
            // API returns {products: [...], pagination: {...}}
            // Extract the products array
            products = data.products || data;
            return products;
        }
        return [];
    } catch (error) {
        console.error('Error fetching products:', error);
        return [];
    }
}

// Get product by ID from API
async function getProductById(id) {
    try {
        const response = await fetch(`${API_BASE}/products/${id}`);
        if (response.ok) {
            return await response.json();
        }
        return null;
    } catch (error) {
        console.error('Error fetching product:', error);
        return null;
    }
}

// Get products by category
async function getProductsByCategory(category) {
    return await fetchProducts(category);
}

// Get featured products
async function getFeaturedProducts() {
    try {
        const response = await fetch(`${API_BASE}/products/featured/list`);
        if (response.ok) {
            const data = await response.json();
            return data.products || data;
        }
        // Fallback: get first 8 products from regular endpoint
        const allProducts = await fetchProducts();
        return allProducts.slice(0, 8);
    } catch (error) {
        console.error('Error fetching featured products:', error);
        // Fallback: get first 8 products
        const allProducts = await fetchProducts();
        return allProducts.slice(0, 8);
    }
}

// Initialize products on page load
document.addEventListener('DOMContentLoaded', async () => {
    products = await fetchProducts();
});