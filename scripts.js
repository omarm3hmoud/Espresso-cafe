// Shared helpers
const apiBase = 'index.php';
const hasAccountFlag = 'espresso_has_account';

const qs = (sel) => document.querySelector(sel);
const showStatus = (el, msg, isError = false) => {
  if (!el) return;
  el.textContent = msg;
  const root = getComputedStyle(document.documentElement);
  const ok = root.getPropertyValue('--brown')?.trim() || '#4b2c1a';
  const err = '#b00020';
  el.style.color = isError ? err : ok;
};

const logoutBtn = qs('#logoutBtn');
// Auth form toggle logic
const signupForm = qs('#signupForm');
const loginForm = qs('#loginForm');
const signupTab = qs('#signupTab');
const loginTab = qs('#loginTab');
const authStatus = qs('#authStatus');
const accountSection = qs('#account');

const setAuthState = (isLogged) => {
  document.body.classList.toggle('logged-in', isLogged);
  document.body.classList.toggle('logged-out', !isLogged);
  accountSection?.classList.toggle('hidden', isLogged);
  logoutBtn?.classList.toggle('hidden', !isLogged);
  if (!isLogged) {
    switchForm('loginForm');
  }
};

const switchForm = (target) => {
  if (!signupForm || !loginForm) return;
  const isSignup = target === 'signupForm';
  signupForm.classList.toggle('hidden', !isSignup);
  loginForm.classList.toggle('hidden', isSignup);
  if (signupTab && loginTab) {
    signupTab.classList.toggle('active', isSignup);
    loginTab.classList.toggle('active', !isSignup);
  }
};

const setHasAccount = (val = true) => {
  localStorage.setItem(hasAccountFlag, val ? '1' : '0');
};

const initAuth = () => {
  const already = localStorage.getItem(hasAccountFlag) === '1';
  if (already) switchForm('loginForm');
  signupTab?.addEventListener('click', () => switchForm('signupForm'));
  loginTab?.addEventListener('click', () => switchForm('loginForm'));

  logoutBtn?.addEventListener('click', async () => {
    const res = await fetch(`${apiBase}?api=logout`);
    const data = await res.json();
    if (data.success) {
      setAuthState(false);
      showStatus(authStatus, 'Logged out. See you soon!');
      renderOrders([]);
      if (!window.location.pathname.endsWith('home.html')) {
        window.location.href = 'home.html';
      }
    }
  });

  signupForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(signupForm);
    const res = await fetch(`${apiBase}?api=register`, {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();
    if (data.success) {
      setHasAccount(true);
      switchForm('loginForm');
      showStatus(authStatus, 'Signup successful. Please login.');
    } else {
      showStatus(authStatus, data.message || 'Signup failed', true);
    }
  });

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(loginForm);
    const res = await fetch(`${apiBase}?api=login`, {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();
    if (data.success) {
      showStatus(authStatus, 'Logged in. Ready to order!');
      setAuthState(true);
      if (menuGrid) {
        fetchMenu();
        fetchOrders();
      } else {
        window.location.href = 'home.html';
      }
    } else {
      showStatus(authStatus, data.message || 'Login failed', true);
    }
  });
};

// Menu rendering & ordering
const menuGrid = qs('#menuGrid');
const menuStatus = qs('#menuStatus');
const ordersList = qs('#ordersList');
const ordersStatus = qs('#ordersStatus');

const renderMenu = (items = []) => {
  if (!menuGrid) return;
  menuGrid.innerHTML = '';
  items.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = `
      <img class="card-img" src="${item.image}" alt="${item.name}">
      <div class="card-body">
        <h4>${item.name}</h4>
        <p class="muted">$${Number(item.price).toFixed(2)}</p>
      </div>
      <button class="btn primary order-btn" data-name="${item.name}" data-price="${item.price}">Order drink</button>
    `;
    menuGrid.appendChild(card);
  });
};

const fetchMenu = async () => {
  if (!menuGrid) return;
  showStatus(menuStatus, 'Loading menu...');
  const res = await fetch(`${apiBase}?api=menu`);
  const data = await res.json();
  if (data.success) {
    renderMenu(data.menu || []);
    showStatus(menuStatus, 'Menu ready.');
  } else {
    showStatus(menuStatus, data.message || 'Could not load menu', true);
  }
};

const orderDrink = async (name, price) => {
  const body = new FormData();
  body.append('name', name);
  body.append('price', price);
  const res = await fetch(`${apiBase}?api=order`, { method: 'POST', body });
  const data = await res.json();
  if (data.success) {
    showStatus(ordersStatus, 'Order placed!');
    fetchOrders();
  } else {
    showStatus(ordersStatus, data.message || 'Order failed', true);
  }
};

const setupOrderButtons = () => {
  menuGrid?.addEventListener('click', (e) => {
    const btn = e.target.closest('.order-btn');
    if (!btn) return;
    const { name, price } = btn.dataset;
    orderDrink(name, price);
  });
};

const renderOrders = (orders = []) => {
  if (!ordersList) return;
  ordersList.innerHTML = '';
  if (!orders.length) {
    ordersList.innerHTML = '<p class="muted">No orders yet. Place your first coffee!</p>';
    return;
  }
  orders.forEach((order) => {
    const row = document.createElement('div');
    row.className = 'order-item';
    row.innerHTML = `
      <div>
        <strong>${order.name}</strong>
        <div class="order-meta">$${Number(order.price).toFixed(2)}</div>
      </div>
      <div class="order-meta">${order.timestamp}</div>
    `;
    ordersList.appendChild(row);
  });
};

const fetchOrders = async () => {
  if (!ordersList) return;
  showStatus(ordersStatus, 'Loading orders...');
  const res = await fetch(`${apiBase}?api=myorders`);
  const data = await res.json();
  if (data.success) {
    renderOrders(data.orders || []);
    showStatus(ordersStatus, data.message || 'Orders loaded.');
  } else {
    renderOrders([]);
    showStatus(ordersStatus, data.message || 'Please login to view orders.', true);
  }
};

// Init per page
document.addEventListener('DOMContentLoaded', () => {
  initAuth();
  checkSessionGate();
  if (menuGrid) {
    fetchMenu();
    setupOrderButtons();
    fetchOrders();
  }
});

async function checkSessionGate() {
  const res = await fetch(`${apiBase}?api=session`);
  const data = await res.json();
  const logged = !!data.success;
  setAuthState(logged);
  const isHome = window.location.pathname.endsWith('home.html');
  if (!logged && !isHome) {
    window.location.href = 'home.html';
    return;
  }
  if (logged && isHome) {
    setAuthState(true);
  }
  if (logged && menuGrid) {
    fetchOrders();
  }
}

