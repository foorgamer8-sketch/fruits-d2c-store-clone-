const express = require('express');
const router = express.Router();

// In-memory orders store
const orders = [];
let orderIdCounter = 1000;

// We need access to the cart — import it indirectly via a shared reference
// For simplicity, we'll fetch the cart state via an internal call
const cartRouter = require('./cart');

// POST /api/orders - Place a new order
router.post('/', async (req, res) => {
  // Fetch current cart by making an internal-style call
  const http = require('http');

  const port = process.env.PORT || 3000;

  try {
    const cartData = await new Promise((resolve, reject) => {
      http.get(`http://localhost:${port}/api/cart`, (resp) => {
        let data = '';
        resp.on('data', chunk => data += chunk);
        resp.on('end', () => resolve(JSON.parse(data)));
      }).on('error', reject);
    });

    const cart = cartData.data;

    if (!cart.items || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: 'Cart is empty. Add items before placing an order.' });
    }

    const order = {
      id: ++orderIdCounter,
      items: [...cart.items],
      totalItems: cart.totalItems,
      totalPrice: cart.totalPrice,
      status: 'Confirmed',
      createdAt: new Date().toISOString()
    };

    orders.unshift(order);

    // Clear the cart after ordering
    await new Promise((resolve, reject) => {
      const deleteReq = http.request(`http://localhost:${port}/api/cart`, { method: 'DELETE' }, (resp) => {
        let data = '';
        resp.on('data', chunk => data += chunk);
        resp.on('end', () => resolve(JSON.parse(data)));
      });
      deleteReq.on('error', reject);
      deleteReq.end();
    });

    res.json({ success: true, data: order, message: `Order #${order.id} placed successfully!` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to place order' });
  }
});

// GET /api/orders - List all orders
router.get('/', (req, res) => {
  res.json({ success: true, data: orders, count: orders.length });
});

// GET /api/orders/:id - Get single order
router.get('/:id', (req, res) => {
  const order = orders.find(o => o.id === parseInt(req.params.id));
  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found' });
  }
  res.json({ success: true, data: order });
});

module.exports = router;
