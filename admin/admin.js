// Admin Panel JavaScript
const API_BASE = '/api';
let authToken = localStorage.getItem('adminToken');

// Check if user is logged in
if (authToken) {
    showAdminPanel();
} else {
    showLoginPage();
}

// Login Form
document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    try {
        const response = await fetch(`${API_BASE}/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('adminToken', data.token);
            authToken = data.token;
            showAdminPanel();
        } else {
            document.getElementById('login-error').textContent = data.error || 'Login failed';
        }
    } catch (error) {
        document.getElementById('login-error').textContent = 'Connection error';
    }
});

// Logout
document.getElementById('logout-btn')?.addEventListener('click', () => {
    localStorage.removeItem('adminToken');
    authToken = null;
    showLoginPage();
});

function showLoginPage() {
    document.getElementById('login-page').style.display = 'flex';
    document.getElementById('admin-panel').style.display = 'none';
}

function showAdminPanel() {
    document.getElementById('login-page').style.display = 'none';
    document.getElementById('admin-panel').style.display = 'block';
    loadDashboard();
}

// Navigation
document.querySelectorAll('.nav-btn[data-page]').forEach(btn => {
    btn.addEventListener('click', () => {
        const page = btn.dataset.page;

        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        document.querySelectorAll('.admin-page').forEach(p => p.classList.remove('active'));
        document.getElementById(`${page}-page`).classList.add('active');

        if (page === 'dashboard') loadDashboard();
        if (page === 'products') loadProducts();
        if (page === 'orders') loadOrders();
    });
});

// Dashboard
async function loadDashboard() {
    try {
        const response = await fetch(`${API_BASE}/admin/dashboard/stats`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            const stats = await response.json();
            document.getElementById('stat-products').textContent = stats.totalProducts;
            document.getElementById('stat-orders').textContent = stats.totalOrders;
            document.getElementById('stat-revenue').textContent = `$${stats.totalRevenue.toFixed(2)}`;
            document.getElementById('stat-pending').textContent = stats.pendingOrders;
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

// Products Management
async function loadProducts() {
    try {
        const response = await fetch(`${API_BASE}/admin/products`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            const products = await response.json();
            displayProducts(products);
        }
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

function displayProducts(products) {
    const tbody = document.getElementById('products-tbody');
    tbody.innerHTML = products.map(p => `
        <tr>
            <td>${p.id}</td>
            <td><img src="${p.image || 'placeholder.jpg'}" class="product-img" alt="${p.name}"></td>
            <td>${p.name}</td>
            <td>${p.category}</td>
            <td>$${parseFloat(p.price).toFixed(2)}</td>
            <td>${p.stock}</td>
            <td>
                <button class="btn btn-success btn-sm" onclick="editProduct(${p.id})">Edit</button>
                <button class="btn btn-danger btn-sm" onclick="deleteProduct(${p.id})">Delete</button>
            </td>
        </tr>
    `).join('');
}

// Add Product Button
document.getElementById('add-product-btn')?.addEventListener('click', () => {
    document.getElementById('modal-title').textContent = 'Add Product';
    document.getElementById('product-form').reset();
    document.getElementById('product-id').value = '';
    document.getElementById('product-modal').classList.add('active');
});

// Product Form
document.getElementById('product-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const productId = document.getElementById('product-id').value;
    const productData = {
        name: document.getElementById('product-name').value,
        description: document.getElementById('product-description').value,
        price: parseFloat(document.getElementById('product-price').value),
        category: document.getElementById('product-category').value,
        image: document.getElementById('product-image').value,
        stock: parseInt(document.getElementById('product-stock').value) || 0
    };

    const method = productId ? 'PUT' : 'POST';
    const url = productId ? `${API_BASE}/admin/products/${productId}` : `${API_BASE}/admin/products`;

    try {
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(productData)
        });

        if (response.ok) {
            document.getElementById('product-modal').classList.remove('active');
            loadProducts();
            alert('Product saved successfully!');
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        alert('Error saving product');
    }
});

async function editProduct(id) {
    try {
        const response = await fetch(`${API_BASE}/products/${id}`);
        if (response.ok) {
            const product = await response.json();
            document.getElementById('modal-title').textContent = 'Edit Product';
            document.getElementById('product-id').value = product.id;
            document.getElementById('product-name').value = product.name;
            document.getElementById('product-description').value = product.description;
            document.getElementById('product-price').value = product.price;
            document.getElementById('product-category').value = product.category;
            document.getElementById('product-image').value = product.image;
            document.getElementById('product-stock').value = product.stock;
            document.getElementById('product-modal').classList.add('active');
        }
    } catch (error) {
        alert('Error loading product');
    }
}

async function deleteProduct(id) {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
        const response = await fetch(`${API_BASE}/admin/products/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            loadProducts();
            alert('Product deleted successfully!');
        }
    } catch (error) {
        alert('Error deleting product');
    }
}

// Orders Management
async function loadOrders() {
    try {
        const response = await fetch(`${API_BASE}/admin/orders`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            const orders = await response.json();
            displayOrders(orders);
        }
    } catch (error) {
        console.error('Error loading orders:', error);
    }
}

function displayOrders(orders) {
    const tbody = document.getElementById('orders-tbody');
    tbody.innerHTML = orders.map(o => `
        <tr>
            <td>#${o.id}</td>
            <td>${o.fullname}</td>
            <td>${o.email}</td>
            <td>$${parseFloat(o.total).toFixed(2)}</td>
            <td><span class="status-badge status-${o.status}">${o.status}</span></td>
            <td>${new Date(o.created_at).toLocaleDateString()}</td>
            <td>
                <button class="btn btn-success btn-sm" onclick="viewOrder(${o.id})">View</button>
                <select onchange="updateOrderStatus(${o.id}, this.value)" class="btn-sm">
                    <option value="">Change Status</option>
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                </select>
            </td>
        </tr>
    `).join('');
}

async function viewOrder(id) {
    try {
        const response = await fetch(`${API_BASE}/admin/orders/${id}`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            const order = await response.json();
            displayOrderDetails(order);
            document.getElementById('order-modal').classList.add('active');
        }
    } catch (error) {
        alert('Error loading order details');
    }
}

function displayOrderDetails(order) {
    const html = `
        <div class="order-info">
            <h3>Order #${order.id}</h3>
            <p><strong>Customer:</strong> ${order.fullname}</p>
            <p><strong>Email:</strong> ${order.email}</p>
            <p><strong>Phone:</strong> ${order.phone}</p>
            <p><strong>Address:</strong> ${order.address}, ${order.city}, ${order.state} ${order.zip}, ${order.country}</p>
            <p><strong>Status:</strong> <span class="status-badge status-${order.status}">${order.status}</span></p>
            <p><strong>Date:</strong> ${new Date(order.created_at).toLocaleString()}</p>
        </div>
        <div class="order-items">
            <h3>Order Items</h3>
            ${order.items.map(item => `
                <div class="order-item">
                    <span>${item.product_name} x ${item.quantity}</span>
                    <span>$${parseFloat(item.subtotal).toFixed(2)}</span>
                </div>
            `).join('')}
            <div class="order-item">
                <strong>Subtotal:</strong>
                <strong>$${parseFloat(order.subtotal).toFixed(2)}</strong>
            </div>
            <div class="order-item">
                <strong>Shipping:</strong>
                <strong>$${parseFloat(order.shipping).toFixed(2)}</strong>
            </div>
            <div class="order-item">
                <strong>Total:</strong>
                <strong>$${parseFloat(order.total).toFixed(2)}</strong>
            </div>
        </div>
    `;
    document.getElementById('order-details').innerHTML = html;
}

async function updateOrderStatus(orderId, status) {
    if (!status) return;

    try {
        const response = await fetch(`${API_BASE}/admin/orders/${orderId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ status })
        });

        if (response.ok) {
            loadOrders();
            alert('Order status updated!');
        }
    } catch (error) {
        alert('Error updating order status');
    }
}

// Close modals
document.querySelectorAll('.close').forEach(closeBtn => {
    closeBtn.addEventListener('click', function() {
        this.closest('.modal').classList.remove('active');
    });
});

window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.classList.remove('active');
    }
});