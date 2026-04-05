/* ============================================
   Fresh Mart — Frontend Application Logic
   ============================================ */

const API = '';

// ============================================
// STATE
// ============================================

let currentPage = 'products';
let currentCategory = 'All';
let searchTimeout = null;

// ============================================
// API CLIENT
// ============================================

async function api(path, options = {}) {
  try {
    const res = await fetch(`${API}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    return await res.json();
  } catch (err) {
    console.error('API Error:', err);
    showToast('Something went wrong. Please try again.', true);
    return { success: false };
  }
}

// ============================================
// ROUTING
// ============================================

function navigate(page) {
  currentPage = page;

  // Update nav links
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.page === page);
  });

  // Show/hide pages
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  const target = document.getElementById(`page-${page}`);
  if (target) target.classList.remove('hidden');

  // Hide hero on non-product pages
  const hero = document.getElementById('hero-section');
  if (hero) hero.style.display = page === 'products' ? '' : 'none';

  // Load page data
  if (page === 'products') loadProducts();
  if (page === 'cart') loadCart();
  if (page === 'orders') loadOrders();
  if (page === 'account') loadAccount();
}

window.addEventListener('hashchange', () => {
  const page = location.hash.slice(1) || 'products';
  navigate(page);
});

// ============================================
// PRODUCTS
// ============================================

async function loadCategories() {
  const res = await api('/api/products/categories');
  if (!res.success) return;

  const container = document.getElementById('categories-container');
  container.innerHTML = res.data.map(cat => `
    <button class="category-pill ${cat === currentCategory ? 'active' : ''}"
            onclick="filterCategory('${cat}')"
            id="cat-${cat.replace(/\s/g, '-')}">
      ${cat}
    </button>
  `).join('');
}

async function loadProducts(search = '') {
  const params = new URLSearchParams();
  if (currentCategory && currentCategory !== 'All') params.set('category', currentCategory);
  if (search) params.set('search', search);

  const res = await api(`/api/products?${params}`);
  if (!res.success) return;

  const grid = document.getElementById('products-grid');
  const empty = document.getElementById('no-products');

  if (res.data.length === 0) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');
  grid.innerHTML = res.data.map((p, i) => `
    <div class="product-card" style="animation-delay: ${i * 0.04}s" id="product-${p.id}">
      <span class="product-emoji">${p.image}</span>
      <span class="product-category">${p.category}</span>
      <h3 class="product-name">${p.name}</h3>
      <p class="product-desc">${p.description}</p>
      <div class="product-footer">
        <div>
          <span class="product-price">₹${p.price}</span>
          <span class="product-unit"> / ${p.unit}</span>
        </div>
        <button class="add-to-cart-btn" onclick="addToCart(${p.id}, '${p.name.replace(/'/g, "\\'")}', ${p.price}, '${p.image}', '${p.unit}')" id="add-btn-${p.id}">
          Add +
        </button>
      </div>
    </div>
  `).join('');
}

function filterCategory(cat) {
  currentCategory = cat;
  document.querySelectorAll('.category-pill').forEach(pill => {
    pill.classList.toggle('active', pill.textContent.trim() === cat);
  });
  loadProducts(document.getElementById('search-input').value);
}

// ============================================
// CART
// ============================================

async function addToCart(productId, name, price, image, unit) {
  const btn = document.getElementById(`add-btn-${productId}`);
  if (btn) {
    btn.textContent = 'Added ✓';
    btn.classList.add('added');
    setTimeout(() => {
      btn.textContent = 'Add +';
      btn.classList.remove('added');
    }, 1200);
  }

  const res = await api('/api/cart', {
    method: 'POST',
    body: { productId, name, price, image, unit }
  });

  if (res.success) {
    updateCartBadge(res.data.totalItems);
    showToast(`${name} added to cart 🛒`);
  }
}

async function loadCart() {
  const res = await api('/api/cart');
  if (!res.success) return;

  const cart = res.data;
  const itemsEl = document.getElementById('cart-items');
  const summaryEl = document.getElementById('cart-summary');
  const emptyEl = document.getElementById('empty-cart');

  if (!cart.items || cart.items.length === 0) {
    itemsEl.innerHTML = '';
    summaryEl.classList.add('hidden');
    emptyEl.classList.remove('hidden');
    updateCartBadge(0);
    return;
  }

  emptyEl.classList.add('hidden');
  summaryEl.classList.remove('hidden');

  itemsEl.innerHTML = cart.items.map(item => `
    <div class="cart-item" id="cart-item-${item.productId}">
      <span class="cart-item-emoji">${item.image}</span>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">₹${item.price} / ${item.unit || 'unit'}</div>
      </div>
      <div class="qty-controls">
        <button class="qty-btn" onclick="updateQty(${item.productId}, ${item.quantity - 1})" id="qty-dec-${item.productId}">−</button>
        <span class="qty-value">${item.quantity}</span>
        <button class="qty-btn" onclick="updateQty(${item.productId}, ${item.quantity + 1})" id="qty-inc-${item.productId}">+</button>
      </div>
      <span class="cart-item-total">₹${item.price * item.quantity}</span>
      <button class="remove-btn" onclick="removeFromCart(${item.productId})" title="Remove" id="remove-${item.productId}">✕</button>
    </div>
  `).join('');

  document.getElementById('summary-items').textContent = cart.totalItems;
  document.getElementById('summary-subtotal').textContent = `₹${cart.totalPrice}`;
  document.getElementById('summary-total').textContent = `₹${cart.totalPrice}`;
  updateCartBadge(cart.totalItems);
}

async function updateQty(productId, quantity) {
  if (quantity <= 0) {
    return removeFromCart(productId);
  }
  await api(`/api/cart/${productId}`, {
    method: 'PUT',
    body: { quantity }
  });
  loadCart();
}

async function removeFromCart(productId) {
  const res = await api(`/api/cart/${productId}`, { method: 'DELETE' });
  if (res.success) {
    showToast('Item removed from cart');
    loadCart();
  }
}

async function clearCart() {
  await api('/api/cart', { method: 'DELETE' });
  showToast('Cart cleared');
  loadCart();
}

// ============================================
// ORDERS
// ============================================

async function placeOrder() {
  const btn = document.getElementById('checkout-btn');
  btn.disabled = true;
  btn.textContent = 'Placing Order...';

  const res = await api('/api/orders', { method: 'POST' });

  btn.disabled = false;
  btn.textContent = 'Place Order 🎉';

  if (res.success) {
    const order = res.data;
    document.getElementById('modal-order-text').textContent =
      `Order #${order.id} confirmed! Total: ₹${order.totalPrice}`;
    document.getElementById('order-modal').classList.remove('hidden');
    updateCartBadge(0);
  } else {
    showToast(res.message || 'Failed to place order', true);
  }
}

function closeModal() {
  document.getElementById('order-modal').classList.add('hidden');
  navigate('products');
}

async function loadOrders() {
  const res = await api('/api/orders');
  if (!res.success) return;

  const listEl = document.getElementById('orders-list');
  const emptyEl = document.getElementById('empty-orders');

  if (res.data.length === 0) {
    listEl.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }

  emptyEl.classList.add('hidden');

  listEl.innerHTML = res.data.map(order => `
    <div class="order-card" id="order-${order.id}">
      <div class="order-header">
        <div>
          <span class="order-id">Order #${order.id}</span>
          <span class="order-date"> — ${new Date(order.createdAt).toLocaleDateString('en-IN', {
            day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
          })}</span>
        </div>
        <span class="order-status">✓ ${order.status}</span>
      </div>
      <div class="order-items">
        ${order.items.map(item => `
          <span class="order-item-chip">
            ${item.image} ${item.name} × ${item.quantity}
          </span>
        `).join('')}
      </div>
      <div class="order-footer">
        <span class="order-total-label">${order.totalItems} item${order.totalItems > 1 ? 's' : ''}</span>
        <span class="order-total">₹${order.totalPrice}</span>
      </div>
    </div>
  `).join('');
}

// ============================================
// AUTH / ACCOUNT
// ============================================

let currentUser = null;
let registerMethod = 'email';

function switchAuthTab(tab) {
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-register').classList.toggle('active', tab === 'register');
  document.getElementById('form-login').classList.toggle('hidden', tab !== 'login');
  document.getElementById('form-register').classList.toggle('hidden', tab !== 'register');
}

function toggleRegisterMethod(method) {
  registerMethod = method;
  document.getElementById('toggle-email').classList.toggle('active', method === 'email');
  document.getElementById('toggle-phone').classList.toggle('active', method === 'phone');
  document.getElementById('register-email-group').classList.toggle('hidden', method !== 'email');
  document.getElementById('register-phone-group').classList.toggle('hidden', method !== 'phone');
}

async function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('register-name').value.trim();
  const email = registerMethod === 'email' ? document.getElementById('register-email').value.trim() : null;
  const phone = registerMethod === 'phone' ? document.getElementById('register-phone').value.trim() : null;

  if (!name) return showToast('Please enter your name', true);
  if (registerMethod === 'email' && !email) return showToast('Please enter your email', true);
  if (registerMethod === 'phone' && !phone) return showToast('Please enter your phone number', true);

  const res = await api('/api/auth/register', {
    method: 'POST',
    body: { name, email, phone }
  });

  if (res.success) {
    currentUser = res.data;
    showToast(res.message || `Welcome, ${name}!`);
    updateUserUI();
    navigate('products');
  } else {
    showToast(res.message || 'Registration failed', true);
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const identifier = document.getElementById('login-identifier').value.trim();

  if (!identifier) return showToast('Please enter your email or phone', true);

  const isEmail = identifier.includes('@');
  const body = isEmail ? { email: identifier } : { phone: identifier };

  const res = await api('/api/auth/login', {
    method: 'POST',
    body
  });

  if (res.success) {
    currentUser = res.data;
    showToast(res.message || `Welcome back, ${currentUser.name}!`);
    updateUserUI();
    navigate('products');
  } else {
    showToast(res.message || 'Login failed', true);
  }
}

async function handleLogout() {
  await api('/api/auth/logout', { method: 'POST' });
  currentUser = null;
  showToast('Logged out successfully');
  updateUserUI();
  navigate('account');
}

async function checkAuth() {
  const res = await api('/api/auth/me');
  if (res.success && res.data) {
    currentUser = res.data;
    updateUserUI();
  }
}

function updateUserUI() {
  const navName = document.getElementById('nav-user-name');
  const authCard = document.getElementById('auth-card');
  const profileCard = document.getElementById('profile-card');

  if (currentUser) {
    navName.textContent = currentUser.name.split(' ')[0];

    if (authCard) authCard.classList.add('hidden');
    if (profileCard) {
      profileCard.classList.remove('hidden');
      document.getElementById('profile-name').textContent = currentUser.name;
      document.getElementById('profile-contact').textContent =
        currentUser.email || currentUser.phone || '';
      document.getElementById('profile-joined').textContent =
        new Date(currentUser.createdAt).toLocaleDateString('en-IN', {
          day: 'numeric', month: 'short', year: 'numeric'
        });
    }
  } else {
    navName.textContent = 'Account';
    if (authCard) authCard.classList.remove('hidden');
    if (profileCard) profileCard.classList.add('hidden');
  }
}

function loadAccount() {
  updateUserUI();
}

// ============================================
// UI HELPERS
// ============================================

function updateCartBadge(count) {
  const badge = document.getElementById('cart-badge');
  badge.textContent = count;
  badge.classList.toggle('visible', count > 0);
}

function showToast(message, isError = false) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${isError ? 'error' : ''}`;
  toast.innerHTML = `${isError ? '⚠️' : '✅'} ${message}`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ============================================
// INIT
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  // Check if user is logged in
  await checkAuth();

  // Load categories
  await loadCategories();

  // Initial cart badge
  const cartRes = await api('/api/cart');
  if (cartRes.success) {
    updateCartBadge(cartRes.data.totalItems);
  }

  // Setup search
  const searchInput = document.getElementById('search-input');
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      loadProducts(e.target.value);
    }, 300);
  });

  // Navigate to initial page
  const page = location.hash.slice(1) || 'products';
  navigate(page);
});

// Click handler for nav links
document.querySelectorAll('.nav-link[data-page]').forEach(link => {
  link.addEventListener('click', (e) => {
    // Hash change will trigger navigation
  });
});

// Navbar scroll effect
let lastScroll = 0;
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  const scrollY = window.scrollY;
  if (scrollY > 100) {
    navbar.style.boxShadow = '0 4px 30px rgba(0,0,0,0.3)';
  } else {
    navbar.style.boxShadow = 'none';
  }
  lastScroll = scrollY;
});
