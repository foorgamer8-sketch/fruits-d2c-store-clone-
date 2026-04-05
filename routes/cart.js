const express = require('express');
const router = express.Router();

// In-memory cart store
let cart = { items: [], totalItems: 0, totalPrice: 0 };

function recalculate() {
  cart.totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  cart.totalPrice = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

// GET /api/cart - View cart
router.get('/', (req, res) => {
  res.json({ success: true, data: cart });
});

// POST /api/cart - Add item to cart
router.post('/', (req, res) => {
  const { productId, name, price, quantity = 1, image, unit } = req.body;

  if (!productId || !name || !price) {
    return res.status(400).json({ success: false, message: 'productId, name, and price are required' });
  }

  const existing = cart.items.find(item => item.productId === productId);

  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.items.push({ productId, name, price, quantity, image, unit });
  }

  recalculate();
  res.json({ success: true, data: cart, message: `${name} added to cart` });
});

// PUT /api/cart/:productId - Update item quantity
router.put('/:productId', (req, res) => {
  const productId = parseInt(req.params.productId);
  const { quantity } = req.body;

  const item = cart.items.find(i => i.productId === productId);
  if (!item) {
    return res.status(404).json({ success: false, message: 'Item not in cart' });
  }

  if (quantity <= 0) {
    cart.items = cart.items.filter(i => i.productId !== productId);
  } else {
    item.quantity = quantity;
  }

  recalculate();
  res.json({ success: true, data: cart });
});

// DELETE /api/cart/:productId - Remove item from cart
router.delete('/:productId', (req, res) => {
  const productId = parseInt(req.params.productId);
  const item = cart.items.find(i => i.productId === productId);

  if (!item) {
    return res.status(404).json({ success: false, message: 'Item not in cart' });
  }

  cart.items = cart.items.filter(i => i.productId !== productId);
  recalculate();
  res.json({ success: true, data: cart, message: 'Item removed from cart' });
});

// DELETE /api/cart - Clear entire cart
router.delete('/', (req, res) => {
  cart = { items: [], totalItems: 0, totalPrice: 0 };
  res.json({ success: true, data: cart, message: 'Cart cleared' });
});

module.exports = router;
