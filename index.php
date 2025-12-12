<?php
session_start();
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

// In-memory arrays stored in session (no JSON files)
if (!isset($_SESSION['users'])) $_SESSION['users'] = [];
if (!isset($_SESSION['orders'])) $_SESSION['orders'] = [];

// Menu data (uses images from /images)
$menu = [
  ['name' => 'Espresso', 'price' => 3.50, 'image' => 'images/Espresso.jpg'],
  ['name' => 'Americano', 'price' => 3.80, 'image' => 'images/Americano.jpg'],
  ['name' => 'Cappuccino', 'price' => 4.00, 'image' => 'images/Cap.jpg'],
  ['name' => 'Flat White', 'price' => 4.20, 'image' => 'images/Flat White.jpg'],
  ['name' => 'Caffè Latte', 'price' => 4.30, 'image' => 'images/c Lat.jpg'],
  ['name' => 'Caramel Macchiato', 'price' => 4.90, 'image' => 'images/Caramel Mac.jpg'],
  ['name' => 'Iced Latte', 'price' => 4.50, 'image' => 'images/Iced Latte.jpg'],
  ['name' => 'Iced Coffee', 'price' => 4.20, 'image' => 'images/Iced Coffee.jpg'],
  ['name' => 'Iced Mocha', 'price' => 4.80, 'image' => 'images/Iced Mocha.jpg'],
  ['name' => 'Iced Caramel Macchiato', 'price' => 5.10, 'image' => 'images/Iced Caramel Macchiato.jpg'],
  ['name' => 'Cold Brew', 'price' => 4.60, 'image' => 'images/Cold Brew.jpg'],
  ['name' => 'Mocha', 'price' => 4.80, 'image' => 'images/moch.jpg'],
  ['name' => 'Turkish Coffee', 'price' => 4.00, 'image' => 'images/Turkish Coffee.jpg'],
  ['name' => 'Hot Chocolate', 'price' => 4.10, 'image' => 'images/Hot Chocolate.jpg'],
  ['name' => 'Herbal Green Tea', 'price' => 3.70, 'image' => 'images/Herbal Tea Green.jpg'],
  ['name' => 'Lemon Iced Tea', 'price' => 3.90, 'image' => 'images/Lemon Iced Tea.jpg'],
  ['name' => 'Mojito Blueberry', 'price' => 4.90, 'image' => 'images/Mojito Blueberry.jpg'],
  ['name' => 'Mango Smoothie', 'price' => 4.70, 'image' => 'images/Mango Smoothie.jpg'],
  ['name' => 'Oreo Milkshake', 'price' => 5.20, 'image' => 'images/Oreo Milkshake.jpg'],
  ['name' => 'Strawberry Milkshake', 'price' => 5.10, 'image' => 'images/Strawberry Milkshake.jpg'],
];

function respond($payload) {
  echo json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
  exit;
}

$api = $_GET['api'] ?? null;

if ($api === 'session') {
  if (isset($_SESSION['user'])) {
    respond(['success' => true, 'user' => $_SESSION['user']]);
  }
  respond(['success' => false]);
}

if ($api === 'logout') {
  unset($_SESSION['user']);
  respond(['success' => true, 'message' => 'Logged out']);
}

if ($api === 'menu') {
  respond(['success' => true, 'menu' => $menu]);
}

if ($api === 'register') {
  $name = trim($_POST['name'] ?? '');
  $phone = trim($_POST['phone'] ?? '');
  $password = $_POST['password'] ?? '';

  if (!$name || !$phone || !$password) {
    respond(['success' => false, 'message' => 'Missing fields']);
  }

  foreach ($_SESSION['users'] as $u) {
    if ($u['phone'] === $phone) {
      respond(['success' => false, 'message' => 'Phone already registered. Please login.']);
    }
  }

  $_SESSION['users'][] = [
    'name' => $name,
    'phone' => $phone,
    'password' => password_hash($password, PASSWORD_DEFAULT),
  ];
  respond(['success' => true, 'message' => 'Registered successfully. Please login.']);
}

if ($api === 'login') {
  $phone = trim($_POST['phone'] ?? '');
  $password = $_POST['password'] ?? '';
  foreach ($_SESSION['users'] as $u) {
    if ($u['phone'] === $phone && password_verify($password, $u['password'])) {
      $_SESSION['user'] = ['name' => $u['name'], 'phone' => $u['phone']];
      respond(['success' => true, 'message' => 'Logged in', 'user' => $_SESSION['user']]);
    }
  }
  respond(['success' => false, 'message' => 'Invalid credentials']);
}

if ($api === 'order') {
  if (!isset($_SESSION['user'])) {
    respond(['success' => false, 'message' => 'Login required']);
  }
  $name = trim($_POST['name'] ?? '');
  $price = floatval($_POST['price'] ?? 0);
  if (!$name || $price <= 0) {
    respond(['success' => false, 'message' => 'Invalid order']);
  }
  $_SESSION['orders'][] = [
    'name' => $name,
    'price' => $price,
    'user' => $_SESSION['user']['phone'],
    'timestamp' => date('Y-m-d H:i'),
  ];

  $userOrders = array_values(array_filter($_SESSION['orders'], fn($o) => $o['user'] === $_SESSION['user']['phone']));
  $html = '';
  foreach ($userOrders as $o) {
    $html .= "<div><strong>{$o['name']}</strong> - $" . number_format($o['price'], 2) . " <span style='color:#6c564c'>({$o['timestamp']})</span></div>";
  }

  respond([
    'success' => true,
    'message' => 'Order saved',
    'ordersHtml' => $html,
  ]);
}

if ($api === 'myorders') {
  if (!isset($_SESSION['user'])) {
    respond(['success' => false, 'message' => 'Login required', 'orders' => []]);
  }
  $userOrders = array_values(array_filter($_SESSION['orders'], fn($o) => $o['user'] === $_SESSION['user']['phone']));

  $html = '';
  foreach ($userOrders as $o) {
    $html .= "<div><strong>{$o['name']}</strong> - $" . number_format($o['price'], 2) . " <span style='color:#6c564c'>({$o['timestamp']})</span></div>";
  }

  respond([
    'success' => true,
    'message' => 'Orders loaded',
    'orders' => $userOrders,
    'ordersHtml' => $html,
  ]);
}

respond(['success' => false, 'message' => 'No API route matched']);

