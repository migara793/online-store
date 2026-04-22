// Fallback database for testing without MySQL
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

// Initialize data file if it doesn't exist
if (!fs.existsSync(DATA_FILE)) {
    const initialData = {
        products: require('./initial-products.json'),
        orders: [],
        customers: [],
        adminUsers: [{
            id: 1,
            username: 'admin',
            email: 'admin@store.com',
            password: '$2a$10$vIImoiH0lH4RhANZOQIYPOff5aF7JQOyzfPq1L7LyAHban0d0z8uK'
        }]
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
}

// Read data
function readData() {
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data);
}

// Write data
function writeData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Simulate SQL query
async function query(sql, params = []) {
    const data = readData();

    // Simple query parser for common operations
    const sqlLower = sql.toLowerCase();

    // SELECT * FROM products
    if (sqlLower.includes('select') && sqlLower.includes('products')) {
        if (sqlLower.includes('where') && (sqlLower.includes('p.id =') || sqlLower.includes('where id ='))) {
            const id = params[0];
            const product = data.products.find(p => p.id == id);
            console.log(`DB Fallback: Looking for product ID ${id}, Found:`, product ? product.name : 'NOT FOUND');
            return [[product]];
        }
        if (sqlLower.includes('where') && sqlLower.includes('category')) {
            const category = params[0];
            return [data.products.filter(p => p.category === category)];
        }
        if (sqlLower.includes('is_featured')) {
            return [data.products.slice(0, 8)];
        }
        return [data.products];
    }

    // INSERT INTO products
    if (sqlLower.includes('insert into products')) {
        const newProduct = {
            id: data.products.length + 1,
            name: params[0],
            description: params[1],
            price: params[2],
            category: params[3],
            image: params[4],
            stock: params[5],
            created_at: new Date(),
            updated_at: new Date()
        };
        data.products.push(newProduct);
        writeData(data);
        return [{ insertId: newProduct.id }];
    }

    // SELECT admin users
    if (sqlLower.includes('select') && sqlLower.includes('admin_users')) {
        const user = data.adminUsers.find(u => u.username === params[0]);
        return [user ? [user] : []];
    }

    // INSERT order
    if (sqlLower.includes('insert into orders')) {
        const newOrder = {
            id: data.orders.length + 1,
            customer_id: params[0],
            fullname: params[1],
            email: params[2],
            phone: params[3],
            address: params[4],
            city: params[5],
            state: params[6],
            zip: params[7],
            country: params[8],
            subtotal: params[9],
            shipping: params[10],
            total: params[11],
            status: 'pending',
            created_at: new Date()
        };
        data.orders.push(newOrder);
        writeData(data);
        return [{ insertId: newOrder.id }];
    }

    // Get all orders
    if (sqlLower.includes('select') && sqlLower.includes('orders')) {
        return [data.orders];
    }

    // UPDATE products
    if (sqlLower.includes('update products')) {
        const id = params[params.length - 1]; // ID is usually last param
        const productIndex = data.products.findIndex(p => p.id == id);

        if (productIndex === -1) {
            return [{ affectedRows: 0 }];
        }

        // Update product fields from params (name, description, price, category, image, stock)
        if (params.length >= 6) {
            data.products[productIndex] = {
                ...data.products[productIndex],
                name: params[0],
                description: params[1],
                price: params[2],
                category: params[3],
                image: params[4],
                stock: params[5],
                updated_at: new Date()
            };
            writeData(data);
        }
        return [{ affectedRows: 1 }];
    }

    // DELETE products
    if (sqlLower.includes('delete from products')) {
        const id = params[0];
        const initialLength = data.products.length;
        data.products = data.products.filter(p => p.id != id);
        const deleted = initialLength - data.products.length;

        if (deleted > 0) {
            writeData(data);
        }

        return [{ affectedRows: deleted }];
    }

    // UPDATE order status
    if (sqlLower.includes('update orders') && sqlLower.includes('status')) {
        const status = params[0];
        const id = params[1];
        const orderIndex = data.orders.findIndex(o => o.id == id);

        if (orderIndex === -1) {
            return [{ affectedRows: 0 }];
        }

        data.orders[orderIndex].status = status;
        writeData(data);
        return [{ affectedRows: 1 }];
    }

    // Default: return empty
    return [[]];
}

async function getConnection() {
    return {
        beginTransaction: async () => {},
        commit: async () => {},
        rollback: async () => {},
        release: () => {},
        query: async (sql, params) => {
            // Handle customer queries
            if (sql.toLowerCase().includes('select') && sql.toLowerCase().includes('customers') && sql.toLowerCase().includes('email')) {
                const data = readData();
                const customer = data.customers.find(c => c.email === params[0]);
                return [customer ? [customer] : []];
            }

            // Handle customer insert
            if (sql.toLowerCase().includes('insert into customers')) {
                const data = readData();
                const newCustomer = {
                    id: data.customers.length + 1,
                    email: params[0],
                    fullname: params[1],
                    phone: params[2],
                    created_at: new Date()
                };
                data.customers.push(newCustomer);
                writeData(data);
                return [{ insertId: newCustomer.id }];
            }

            // Handle order items insert
            if (sql.toLowerCase().includes('insert into order_items')) {
                // Just acknowledge, order items are part of orders in JSON
                return [{ insertId: 1 }];
            }

            // Handle product stock update
            if (sql.toLowerCase().includes('update products') && sql.toLowerCase().includes('stock')) {
                const data = readData();
                const productId = params[1];
                const quantity = params[0];
                const product = data.products.find(p => p.id == productId);
                if (product) {
                    product.stock -= quantity;
                    writeData(data);
                }
                return [{ affectedRows: 1 }];
            }

            return query(sql, params);
        }
    };
}

module.exports = { query, promise: { query, getConnection } };
console.log('⚠️  Using fallback JSON database (MySQL not available)');