// Main JavaScript file for homepage and general functionality

// Load featured products on homepage
document.addEventListener('DOMContentLoaded', function() {
    // Check if we're on the homepage
    const featuredProductsContainer = document.getElementById('featured-products');

    if (featuredProductsContainer) {
        loadFeaturedProducts();
    }

    // Handle category filter from URL (for products page)
    handleCategoryFromURL();
});

// Load featured products on homepage
async function loadFeaturedProducts() {
    const featuredProducts = await getFeaturedProducts();
    const container = document.getElementById('featured-products');

    if (container) {
        console.log('Featured products loaded:', featuredProducts.length);
        featuredProducts.forEach(p => console.log(`  - ID: ${p.id}, Name: ${p.name}`));

        container.innerHTML = featuredProducts.map(product => `
            <div class="product-card" data-product-id="${product.id}">
                <a href="product-detail.html?id=${product.id}" style="text-decoration: none; color: inherit;">
                    <div class="product-image">
                        <img src="${product.image}" alt="${product.name}">
                    </div>
                    <div class="product-info">
                        <h3>${product.name}</h3>
                        <p class="product-description">${product.description}</p>
                        <p class="product-price">$${parseFloat(product.price).toFixed(2)}</p>
                    </div>
                </a>
                <div class="product-actions" style="padding: 0 1.5rem 1.5rem;">
                    <a href="product-detail.html?id=${product.id}" class="btn btn-secondary">View Details</a>
                    <button onclick="addToCart(${product.id}); event.stopPropagation();" class="btn btn-primary">Add to Cart</button>
                </div>
            </div>
        `).join('');
    }
}

// Handle category filter from URL parameters
function handleCategoryFromURL() {
    const urlParams = new URLSearchParams(window.location.search);
    const category = urlParams.get('category');

    if (category) {
        const categoryFilter = document.getElementById('category-filter');
        if (categoryFilter) {
            categoryFilter.value = category;
            // Trigger filter change
            categoryFilter.dispatchEvent(new Event('change'));
        }
    }
}

// Format price
function formatPrice(price) {
    return `$${price.toFixed(2)}`;
}

// Smooth scroll to top
function scrollToTop() {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// Check if element is in viewport
function isInViewport(element) {
    const rect = element.getBoundingClientRect();
    return (
        rect.top >= 0 &&
        rect.left >= 0 &&
        rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
        rect.right <= (window.innerWidth || document.documentElement.clientWidth)
    );
}

// Add fade-in animation to elements when they come into view
function handleScrollAnimations() {
    const elements = document.querySelectorAll('.product-card, .category-card');

    elements.forEach(element => {
        if (isInViewport(element)) {
            element.style.opacity = '1';
            element.style.transform = 'translateY(0)';
        }
    });
}

// Initialize scroll animations
window.addEventListener('scroll', handleScrollAnimations);
window.addEventListener('load', handleScrollAnimations);

// Image lazy loading fallback
function handleImageError(img) {
    img.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect width="400" height="300" fill="%23f0f0f0"/%3E%3Ctext x="50%25" y="50%25" font-family="Arial" font-size="18" fill="%23999" text-anchor="middle" dy=".3em"%3EImage not available%3C/text%3E%3C/svg%3E';
}

// Add error handler to all product images
document.addEventListener('DOMContentLoaded', function() {
    const images = document.querySelectorAll('.product-image img, .cart-item-image img, .product-detail-image img');

    images.forEach(img => {
        img.addEventListener('error', function() {
            handleImageError(this);
        });
    });
});