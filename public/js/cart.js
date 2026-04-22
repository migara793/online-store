// Cart Management using LocalStorage

// Get cart from localStorage
function getCart() {
    const cart = localStorage.getItem('cart');
    return cart ? JSON.parse(cart) : [];
}

// Save cart to localStorage
function saveCart(cart) {
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
}

// Add product to cart
function addToCart(productId) {
    const cart = getCart();
    cart.push(productId);
    saveCart(cart);

    // Show feedback (optional)
    showCartNotification('Product added to cart!');
}

// Remove one instance of product from cart
function removeFromCart(productId) {
    let cart = getCart();
    const index = cart.indexOf(productId);

    if (index > -1) {
        cart.splice(index, 1);
        saveCart(cart);
    }
}

// Remove all instances of a product from cart
function removeAllFromCart(productId) {
    let cart = getCart();
    cart = cart.filter(id => id !== productId);
    saveCart(cart);
}

// Clear entire cart
function clearCart() {
    localStorage.removeItem('cart');
    updateCartCount();
}

// Get cart item count
function getCartCount() {
    const cart = getCart();
    return cart.length;
}

// Update cart count in navigation
function updateCartCount() {
    const cartCountElements = document.querySelectorAll('#cart-count');
    const count = getCartCount();

    cartCountElements.forEach(element => {
        element.textContent = count;
    });
}

// Get cart total
function getCartTotal() {
    const cart = getCart();
    let total = 0;

    cart.forEach(productId => {
        const product = products.find(p => p.id === productId);
        if (product) {
            total += product.price;
        }
    });

    return total;
}

// Get cart items with quantities
function getCartItemsWithQuantity() {
    const cart = getCart();
    const cartItems = {};

    cart.forEach(productId => {
        if (cartItems[productId]) {
            cartItems[productId].quantity++;
        } else {
            const product = products.find(p => p.id === productId);
            if (product) {
                cartItems[productId] = {
                    product: product,
                    quantity: 1
                };
            }
        }
    });

    return cartItems;
}

// Show cart notification (simple alert, can be enhanced)
function showCartNotification(message) {
    // Create a simple notification element
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background-color: #10b981;
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 0.5rem;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    `;

    document.body.appendChild(notification);

    // Remove notification after 2 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 2000);
}

// Add CSS animations for notification
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Initialize cart count on page load
document.addEventListener('DOMContentLoaded', function() {
    updateCartCount();
});