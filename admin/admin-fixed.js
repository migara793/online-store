// Admin Panel JavaScript - Fixed Version
const API_BASE = '/api';
let authToken = localStorage.getItem('adminToken');

console.log('Admin panel loaded. Auth token:', authToken ? 'Present' : 'Missing');

// Check if user is logged in
if (authToken) {
    showAdminPanel();
} else {
    showLoginPage();
}

// Login Form
document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    console.log('Login form submitted');

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    try {
        const response = await fetch(`${API_BASE}/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();
        console.log('Login response:', data);

        if (response.ok) {
            localStorage.setItem('adminToken', data.token);
            authToken = data.token;
            showAdminPanel();
        } else {
            document.getElementById('login-error').textContent = data.error || 'Login failed';
        }
    } catch (error) {
        console.error('Login error:', error);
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
        console.log('Switching to page:', page);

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
    console.log('Loading dashboard...');
    try {
        const response = await fetch(`${API_BASE}/admin/dashboard/stats`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            const stats = await response.json();
            console.log('Dashboard stats:', stats);
            document.getElementById('stat-products').textContent = stats.totalProducts;
            document.getElementById('stat-orders').textContent = stats.totalOrders;
            document.getElementById('stat-revenue').textContent = `$${(stats.totalRevenue || 0).toFixed(2)}`;
            document.getElementById('stat-pending').textContent = stats.pendingOrders;
        } else {
            console.error('Failed to load dashboard:', response.status);
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

// Products Management
async function loadProducts() {
    console.log('Loading products...');
    try {
        const response = await fetch(`${API_BASE}/admin/products`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            const products = await response.json();
            console.log('Loaded products:', products.length);
            displayProducts(products);
        } else {
            console.error('Failed to load products:', response.status);
        }
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

function displayProducts(products) {
    const tbody = document.getElementById('products-tbody');
    if (!tbody) {
        console.error('Products table body not found');
        return;
    }

    tbody.innerHTML = products.map(p => `
        <tr>
            <td>${p.id}</td>
            <td><img src="${p.image || 'https://via.placeholder.com/50'}" class="product-img" alt="${p.name}" style="width:50px;height:50px;object-fit:cover;"></td>
            <td>${p.name}</td>
            <td>${p.category}</td>
            <td>$${parseFloat(p.price).toFixed(2)}</td>
            <td>${p.stock}</td>
            <td>
                <button class="btn btn-sm edit-btn" data-id="${p.id}">Edit</button>
                <button class="btn btn-danger btn-sm delete-btn" data-id="${p.id}">Delete</button>
            </td>
        </tr>
    `).join('');

    // Add event listeners to all edit buttons
    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-id');
            console.log('Edit button clicked for product:', id);
            editProduct(id);
        });
    });

    // Add event listeners to all delete buttons
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-id');
            console.log('Delete button clicked for product:', id);
            deleteProduct(id);
        });
    });
}

// Add Product Button
const addProductBtn = document.getElementById('add-product-btn');
if (addProductBtn) {
    addProductBtn.addEventListener('click', () => {
        console.log('Add product button clicked');
        document.getElementById('modal-title').textContent = 'Add Product';
        document.getElementById('product-form').reset();
        document.getElementById('product-id').value = '';
        const modal = document.getElementById('product-modal');
        modal.style.display = 'block';
        modal.classList.add('active');
        console.log('Modal should be visible now');
    });
}

// Product Form
const productForm = document.getElementById('product-form');
if (productForm) {
    productForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        console.log('Product form submitted');

        const productId = document.getElementById('product-id').value;
        const productData = {
            name: document.getElementById('product-name').value,
            description: document.getElementById('product-description').value,
            price: parseFloat(document.getElementById('product-price').value),
            category: document.getElementById('product-category').value,
            image: document.getElementById('product-image').value,
            stock: parseInt(document.getElementById('product-stock').value) || 0
        };

        console.log('Product data:', productData);

        const method = productId ? 'PUT' : 'POST';
        const url = productId ? `${API_BASE}/admin/products/${productId}` : `${API_BASE}/admin/products`;

        console.log('Sending request:', method, url);

        try {
            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${authToken}`
                },
                body: JSON.stringify(productData)
            });

            const result = await response.json();
            console.log('Response:', result);

            if (response.ok) {
                const modal = document.getElementById('product-modal');
                modal.style.display = 'none';
                modal.classList.remove('active');
                loadProducts();
                alert('Product saved successfully!');
            } else {
                console.error('Error response:', result);
                alert('Error: ' + (result.error || 'Failed to save product'));
            }
        } catch (error) {
            console.error('Error saving product:', error);
            alert('Error saving product');
        }
    });
}

async function editProduct(id) {
    console.log('Loading product for edit:', id);
    try {
        const response = await fetch(`${API_BASE}/products/${id}`);
        if (response.ok) {
            const product = await response.json();
            console.log('Product data:', product);

            document.getElementById('modal-title').textContent = 'Edit Product';
            document.getElementById('product-id').value = product.id;
            document.getElementById('product-name').value = product.name;
            document.getElementById('product-description').value = product.description || '';
            document.getElementById('product-price').value = product.price;
            document.getElementById('product-category').value = product.category;
            document.getElementById('product-image').value = product.image || '';
            document.getElementById('product-stock').value = product.stock;

            const modal = document.getElementById('product-modal');
            modal.style.display = 'block';
            modal.classList.add('active');
        } else {
            console.error('Failed to load product:', response.status);
            alert('Failed to load product');
        }
    } catch (error) {
        console.error('Error loading product:', error);
        alert('Error loading product');
    }
}

async function deleteProduct(id) {
    if (!confirm('Are you sure you want to delete this product?')) return;

    console.log('Deleting product:', id);
    try {
        const response = await fetch(`${API_BASE}/admin/products/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            loadProducts();
            alert('Product deleted successfully!');
        } else {
            const error = await response.json();
            console.error('Delete error:', error);
            alert('Error deleting product');
        }
    } catch (error) {
        console.error('Error deleting product:', error);
        alert('Error deleting product');
    }
}

// Orders Management
async function loadOrders() {
    console.log('Loading orders...');
    try {
        const response = await fetch(`${API_BASE}/admin/orders`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            const orders = await response.json();
            console.log('Loaded orders:', orders.length);
            displayOrders(orders);
        } else {
            console.error('Failed to load orders:', response.status);
        }
    } catch (error) {
        console.error('Error loading orders:', error);
    }
}

function displayOrders(orders) {
    const tbody = document.getElementById('orders-tbody');
    if (!tbody) {
        console.error('Orders table body not found');
        return;
    }

    tbody.innerHTML = orders.map(o => `
        <tr>
            <td>#${o.id}</td>
            <td>${o.fullname || o.shipping_fullname}</td>
            <td>${o.email || o.shipping_email}</td>
            <td>$${parseFloat(o.total).toFixed(2)}</td>
            <td><span class="status-badge status-${o.status}">${o.status}</span></td>
            <td>${new Date(o.created_at).toLocaleDateString()}</td>
            <td>
                <button class="btn btn-sm view-order-btn" data-id="${o.id}">View</button>
                <select class="btn-sm order-status-select" data-id="${o.id}">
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

    // Add event listeners
    document.querySelectorAll('.view-order-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-id');
            viewOrder(id);
        });
    });

    document.querySelectorAll('.order-status-select').forEach(select => {
        select.addEventListener('change', () => {
            const id = select.getAttribute('data-id');
            const status = select.value;
            if (status) updateOrderStatus(id, status);
        });
    });
}

async function viewOrder(id) {
    console.log('Viewing order:', id);
    try {
        const response = await fetch(`${API_BASE}/admin/orders/${id}`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            const order = await response.json();
            displayOrderDetails(order);
            const modal = document.getElementById('order-modal');
            modal.style.display = 'block';
            modal.classList.add('active');
        } else {
            alert('Error loading order details');
        }
    } catch (error) {
        console.error('Error loading order:', error);
        alert('Error loading order details');
    }
}

function displayOrderDetails(order) {
    const html = `
        <div class="order-info">
            <h3>Order #${order.id}</h3>
            <p><strong>Customer:</strong> ${order.fullname || order.shipping_fullname}</p>
            <p><strong>Email:</strong> ${order.email || order.shipping_email}</p>
            <p><strong>Phone:</strong> ${order.phone || order.shipping_phone}</p>
            <p><strong>Address:</strong> ${order.address || order.shipping_address_line1}, ${order.city || order.shipping_city}, ${order.state || order.shipping_state} ${order.zip || order.shipping_zip}</p>
            <p><strong>Status:</strong> <span class="status-badge status-${order.status}">${order.status}</span></p>
            <p><strong>Date:</strong> ${new Date(order.created_at).toLocaleString()}</p>
        </div>
        <div class="order-items">
            <h3>Order Items</h3>
            ${(order.items || []).map(item => `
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
                <strong>$${parseFloat(order.shipping || order.shipping_cost || 0).toFixed(2)}</strong>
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
    console.log('Updating order status:', orderId, status);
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
        } else {
            const error = await response.json();
            console.error('Update error:', error);
            alert('Error updating order status');
        }
    } catch (error) {
        console.error('Error updating order status:', error);
        alert('Error updating order status');
    }
}

// Close modals
document.querySelectorAll('.close').forEach(closeBtn => {
    closeBtn.addEventListener('click', function() {
        const modal = this.closest('.modal');
        modal.style.display = 'none';
        modal.classList.remove('active');
    });
});

window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.style.display = 'none';
        e.target.classList.remove('active');
    }
});

console.log('Admin panel JavaScript loaded successfully');
