const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory storage
let carts = new Map(); // sessionId -> cart items

// Cart item structure
// {
//   id: "unique-id",
//   name: "Product Name",
//   price: 19.99,
//   quantity: 2,
//   addedAt: timestamp
// }

// Routes

// Get or create cart for session
app.get('/api/cart/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  
  if (!carts.has(sessionId)) {
    carts.set(sessionId, []);
  }
  
  const cart = carts.get(sessionId);
  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  res.json({
    sessionId,
    items: cart,
    totalItems: cart.reduce((sum, item) => sum + item.quantity, 0),
    totalPrice: parseFloat(total.toFixed(2))
  });
});

// Add item to cart
app.post('/api/cart/:sessionId/add', (req, res) => {
  const { sessionId } = req.params;
  const { name, price, quantity = 1 } = req.body;
  
  if (!name || !price) {
    return res.status(400).json({ error: 'Name and price are required' });
  }
  
  if (!carts.has(sessionId)) {
    carts.set(sessionId, []);
  }
  
  const cart = carts.get(sessionId);
  
  // Check if item already exists
  const existingItem = cart.find(item => item.name.toLowerCase() === name.toLowerCase());
  
  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    const newItem = {
      id: uuidv4(),
      name,
      price: parseFloat(price),
      quantity,
      addedAt: new Date().toISOString()
    };
    cart.push(newItem);
  }
  
  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  res.json({
    message: 'Item added to cart',
    items: cart,
    totalItems: cart.reduce((sum, item) => sum + item.quantity, 0),
    totalPrice: parseFloat(total.toFixed(2))
  });
});

// Update item quantity
app.put('/api/cart/:sessionId/item/:itemId', (req, res) => {
  const { sessionId, itemId } = req.params;
  const { quantity } = req.body;
  
  if (!carts.has(sessionId)) {
    return res.status(404).json({ error: 'Cart not found' });
  }
  
  const cart = carts.get(sessionId);
  const itemIndex = cart.findIndex(item => item.id === itemId);
  
  if (itemIndex === -1) {
    return res.status(404).json({ error: 'Item not found in cart' });
  }
  
  if (quantity <= 0) {
    // Remove item if quantity is 0 or less
    cart.splice(itemIndex, 1);
  } else {
    cart[itemIndex].quantity = quantity;
  }
  
  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  res.json({
    message: 'Item updated',
    items: cart,
    totalItems: cart.reduce((sum, item) => sum + item.quantity, 0),
    totalPrice: parseFloat(total.toFixed(2))
  });
});

// Remove item from cart
app.delete('/api/cart/:sessionId/item/:itemId', (req, res) => {
  const { sessionId, itemId } = req.params;
  
  if (!carts.has(sessionId)) {
    return res.status(404).json({ error: 'Cart not found' });
  }
  
  const cart = carts.get(sessionId);
  const itemIndex = cart.findIndex(item => item.id === itemId);
  
  if (itemIndex === -1) {
    return res.status(404).json({ error: 'Item not found in cart' });
  }
  
  cart.splice(itemIndex, 1);
  
  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  res.json({
    message: 'Item removed from cart',
    items: cart,
    totalItems: cart.reduce((sum, item) => sum + item.quantity, 0),
    totalPrice: parseFloat(total.toFixed(2))
  });
});

// Clear cart
app.delete('/api/cart/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  
  if (carts.has(sessionId)) {
    carts.set(sessionId, []);
  }
  
  res.json({
    message: 'Cart cleared',
    items: [],
    totalItems: 0,
    totalPrice: 0
  });
});

// Get all carts (for debugging/admin)
app.get('/api/carts', (req, res) => {
  const allCarts = {};
  carts.forEach((items, sessionId) => {
    allCarts[sessionId] = {
      items,
      totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
      totalPrice: parseFloat(items.reduce((sum, item) => sum + (item.price * item.quantity), 0).toFixed(2))
    };
  });
  
  res.json({
    totalCarts: carts.size,
    carts: allCarts
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Cart API is running',
    timestamp: new Date().toISOString()
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🛒 Cart API server running on http://localhost:${PORT}`);
  console.log(`Available endpoints:`);
  console.log(`  GET  /api/health`);
  console.log(`  GET  /api/cart/:sessionId`);
  console.log(`  POST /api/cart/:sessionId/add`);
  console.log(`  PUT  /api/cart/:sessionId/item/:itemId`);
  console.log(`  DELETE /api/cart/:sessionId/item/:itemId`);
  console.log(`  DELETE /api/cart/:sessionId`);
  console.log(`  GET  /api/carts (admin)`);
});
