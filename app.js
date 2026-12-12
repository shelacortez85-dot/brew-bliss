// ==========================================
// BREW AND BLISS CAFE - CLEAN LOCAL APP
// ==========================================

const $ = (id) => document.getElementById(id);

const money = (amount) =>
  "₱" + Number(amount).toFixed(2);

const escapeHTML = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

function normalizeUsername(raw) {
  return String(raw ?? "").trim().toLowerCase();
}

function isValidUsername(username) {
  return /^[a-z0-9._-]{3,20}$/.test(username);
}

function showMessage(message, color = "brown") {
  const element = $("message");
  if (element) {
    element.textContent = message;
    element.style.color = color;
  }
}

// ==========================================
// STORAGE HELPERS (LOCAL + SESSION FALLBACK)
// ==========================================

function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key) ?? sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  const serialized = JSON.stringify(value);
  try {
    localStorage.setItem(key, serialized);
  } catch {}
  try {
    sessionStorage.setItem(key, serialized);
  } catch {}
}

function clearStore(key) {
  try {
    localStorage.removeItem(key);
  } catch {}
  try {
    sessionStorage.removeItem(key);
  } catch {}
}

// ==========================================
// BUILT-IN ADMIN & DEFAULT MENU DATA
// ==========================================

const ADMIN_ACCOUNT = {
  id: "admin-marianfatima",
  full_name: "Marian Fatima",
  username: "marianfatima",
  password: "fatima",
  role: "admin"
};

const DEFAULT_PRODUCTS = [
  {
    id: "prod-1",
    name: "Iced Caramel Macchiato",
    category: "Coffee",
    description: "Espresso with cold milk, vanilla syrup, and rich caramel drizzle.",
    price: 145,
    image_url: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600&q=80",
    active: true
  },
  {
    id: "prod-2",
    name: "Matcha Cream Latte",
    category: "Non-Coffee",
    description: "Premium ceremonial matcha whisked with creamy steamed or iced milk.",
    price: 150,
    image_url: "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?w=600&q=80",
    active: true
  },
  {
    id: "prod-3",
    name: "Butter Croissant",
    category: "Pastries",
    description: "Flaky, golden-baked French butter croissant served warm.",
    price: 95,
    image_url: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=80",
    active: true
  }
];

function getUsers() {
  return readStore("brewUsers", []);
}

function saveUsers(users) {
  writeStore("brewUsers", users);
}

function getCurrentUser() {
  return readStore("brewCurrentUser", null);
}

function setCurrentUser(user) {
  if (user) {
    writeStore("brewCurrentUser", user);
  } else {
    clearStore("brewCurrentUser");
  }
}

function getProducts() {
  const stored = readStore("brewProducts", null);
  if (!stored) {
    writeStore("brewProducts", DEFAULT_PRODUCTS);
    return [...DEFAULT_PRODUCTS];
  }
  return stored;
}

function saveProducts(products) {
  writeStore("brewProducts", products);
}

function getOrders() {
  return readStore("brewOrders", []);
}

function saveOrders(orders) {
  writeStore("brewOrders", orders);
}

function getCart() {
  return readStore("brewCart", []);
}

function saveCart(cart) {
  writeStore("brewCart", cart);
  updateCartCount();
}

function updateCartCount() {
  const count = getCart().reduce(
    (sum, item) => sum + Number(item.quantity), 0
  );

  if ($("cartCount")) {
    $("cartCount").textContent = count;
  }
}

function requireLogin(adminOnly = false) {
  const user = getCurrentUser();

  if (!user) {
    window.location.replace("login.html");
    return null;
  }

  if (adminOnly && user.role !== "admin") {
    alert("Admin access only.");
    window.location.replace("menu.html");
    return null;
  }

  if (!adminOnly && user.role === "admin") {
    window.location.replace("admin.html");
    return null;
  }

  return user;
}

// ==========================================
// LOGOUT
// ==========================================

document.querySelectorAll(".logoutBtn").forEach(button => {
  button.addEventListener("click", () => {
    setCurrentUser(null);
    window.location.replace("index.html");
  });
});

// ==========================================
// UNIFIED SIGN IN (ADMIN & CUSTOMERS)
// ==========================================

if ($("loginForm")) {
  $("loginForm").addEventListener("submit", (event) => {
    event.preventDefault();

    const username = normalizeUsername($("username").value);
    const password = $("password").value.trim();

    if (!username || !password) {
      showMessage("Please enter your username and password.", "red");
      return;
    }

    // 1. Built-in Admin Account
    if (
      username === ADMIN_ACCOUNT.username &&
      password === ADMIN_ACCOUNT.password
    ) {
      setCurrentUser({
        id: ADMIN_ACCOUNT.id,
        full_name: ADMIN_ACCOUNT.full_name,
        username: ADMIN_ACCOUNT.username,
        role: "admin"
      });
      window.location.assign("admin.html");
      return;
    }

    // 2. Registered Customer Account
    const users = getUsers();
    const matchedUser = users.find(
      u => u.username === username && u.password === password
    );

    if (!matchedUser) {
      showMessage("Account not found or wrong password. Click 'Create one here' to register first.", "red");
      return;
    }

    setCurrentUser({
      id: matchedUser.id,
      full_name: matchedUser.full_name,
      username: matchedUser.username,
      role: "customer"
    });

    window.location.assign("menu.html");
  });
}

// ==========================================
// CUSTOMER REGISTER (NEW USERS ONLY)
// ==========================================

if ($("registerForm")) {
  $("registerForm").addEventListener("submit", (event) => {
    event.preventDefault();

    const fullName = $("fullName").value.trim();
    const username = normalizeUsername($("username").value);
    const password = $("password").value.trim();

    if (!fullName) {
      showMessage("Please enter your full name.", "red");
      return;
    }

    if (username === ADMIN_ACCOUNT.username) {
      showMessage("That username is reserved. Please choose another username.", "red");
      return;
    }

    if (!isValidUsername(username)) {
      showMessage(
        "Username must be 3–20 characters (letters, numbers, dot, underscore, or hyphen only).",
        "red"
      );
      return;
    }

    if (password.length < 6) {
      showMessage("Password must be at least 6 characters.", "red");
      return;
    }

    const users = getUsers();
    if (users.some(u => u.username === username)) {
      showMessage("That username is already taken. Please choose another.", "red");
      return;
    }

    users.push({
      id: "user-" + Date.now(),
      full_name: fullName,
      username,
      password,
      role: "customer"
    });

    saveUsers(users);

    showMessage("Registration successful! Redirecting to Sign In...", "green");
    $("registerForm").reset();

    setTimeout(() => {
      window.location.assign("login.html");
    }, 900);
  });
}

// ==========================================
// LOAD MENU PRODUCTS
// ==========================================

function loadProducts() {
  const container = $("productList");
  if (!container) return;

  const user = requireLogin(false);
  if (!user) return;

  const products = getProducts().filter(p => p.active);

  if (!products.length) {
    container.textContent = "No products available.";
    return;
  }

  container.innerHTML = products.map(product => `
    <article class="product-card">
      <img
        src="${escapeHTML(product.image_url || "")}"
        alt="${escapeHTML(product.name)}"
        onerror="this.src='https://placehold.co/600x400?text=Cafe+Product'"
      >
      <div class="product-info">
        <p>${escapeHTML(product.category)}</p>
        <h3>${escapeHTML(product.name)}</h3>
        <p>${escapeHTML(product.description)}</p>
        <div class="price">${money(product.price)}</div>
        <button data-add="${escapeHTML(product.id)}">
          Add to Cart
        </button>
      </div>
    </article>
  `).join("");

  container.querySelectorAll("[data-add]").forEach(button => {
    button.addEventListener("click", () => {
      const product = products.find(
        item => item.id === button.dataset.add
      );

      if (!product) return;

      const cart = getCart();
      const existing = cart.find(item => item.id === product.id);

      if (existing) {
        existing.quantity += 1;
      } else {
        cart.push({
          id: product.id,
          name: product.name,
          price: Number(product.price),
          quantity: 1
        });
      }

      saveCart(cart);
      showMessage(product.name + " added to your cart!", "green");
    });
  });

  updateCartCount();
}

// ==========================================
// CUSTOMER ORDER TRACKING (MY ORDERS)
// ==========================================

let previousOrderStatusMap = new Map();

function loadCustomerOrders(announceUpdate = false) {
  const container = $("customerOrdersList");
  if (!container) return;

  const user = getCurrentUser();
  if (!user || user.role !== "customer") return;

  const allOrders = getOrders();
  const myOrders = allOrders.filter(
    order => normalizeUsername(order.customer_username) === normalizeUsername(user.username)
  );

  const notice = $("orderStatusNotice");
  const updatedOrders = [];

  myOrders.forEach(order => {
    const prevStatus = previousOrderStatusMap.get(order.id);
    if (prevStatus && prevStatus !== order.status) {
      updatedOrders.push({ id: order.id, status: order.status });
    }
    previousOrderStatusMap.set(order.id, order.status);
  });

  if (announceUpdate && updatedOrders.length && notice) {
    const latest = updatedOrders[0];
    notice.textContent = `🔔 Order #${latest.id} status updated to "${latest.status}"!`;
    notice.style.color = "green";
  }

  if (!myOrders.length) {
    container.innerHTML = "<p>You have not placed any orders yet.</p>";
    return;
  }

  container.innerHTML = myOrders.map(order => `
    <article class="order-card">
      <h3>Order #${escapeHTML(order.id)}</h3>

      <p><strong>Date:</strong>
        ${new Date(order.created_at).toLocaleString()}
      </p>

      <p><strong>Items:</strong></p>
      <ul>
        ${(order.items || []).map(item => `
          <li>
            ${escapeHTML(item.product_name)}
            × ${item.quantity}
            — ${money(item.subtotal)}
          </li>
        `).join("")}
      </ul>

      <p class="price">Total: ${money(order.total)}</p>

      <p>Status: <span class="status">
        ${escapeHTML(order.status)}
      </span></p>
    </article>
  `).join("");
}

// ==========================================
// SHOPPING CART
// ==========================================

function renderCart() {
  const container = $("cartItems");
  if (!container) return;

  const cart = getCart();

  if (!cart.length) {
    container.innerHTML = "<p>Your cart is empty.</p>";
    $("cartTotal").textContent = "";
    return;
  }

  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-row">
        <div>
          <h3>${escapeHTML(item.name)}</h3>
          <p>${money(item.price)} each</p>
        </div>

        <input
          type="number"
          min="1"
          max="50"
          value="${item.quantity}"
          data-quantity="${escapeHTML(item.id)}"
          aria-label="Quantity for ${escapeHTML(item.name)}"
        >

        <strong>${money(item.price * item.quantity)}</strong>

        <button data-remove="${escapeHTML(item.id)}">
          Remove
        </button>
      </div>
    </div>
  `).join("");

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  );

  $("cartTotal").textContent = "Total: " + money(total);

  container.querySelectorAll("[data-quantity]").forEach(input => {
    input.addEventListener("change", () => {
      const value = Number(input.value);

      if (!Number.isInteger(value) || value < 1 || value > 50) {
        input.value = 1;
        return;
      }

      const cart = getCart();
      const item = cart.find(
        x => x.id === input.dataset.quantity
      );

      if (item) item.quantity = value;

      saveCart(cart);
      renderCart();
    });
  });

  container.querySelectorAll("[data-remove]").forEach(button => {
    button.addEventListener("click", () => {
      const updated = getCart().filter(
        item => item.id !== button.dataset.remove
      );

      saveCart(updated);
      renderCart();
    });
  });
}

// ==========================================
// CHECKOUT / PLACE ORDER
// ==========================================

function checkout(event) {
  event.preventDefault();

  const cart = getCart();

  if (!cart.length) {
    showMessage("Your cart is empty.", "red");
    return;
  }

  const user = getCurrentUser();
  if (!user) {
    window.location.replace("login.html");
    return;
  }

  const customerName = $("customerName").value.trim() || user.full_name;
  const orderItems = cart.map(item => ({
    product_name: item.name,
    quantity: Number(item.quantity),
    price: Number(item.price),
    subtotal: Number(item.price) * Number(item.quantity)
  }));

  const total = orderItems.reduce((sum, item) => sum + item.subtotal, 0);
  const orderId = "ORD-" + Date.now().toString().slice(-6);

  const orders = getOrders();
  orders.unshift({
    id: orderId,
    customer_name: customerName,
    customer_username: user.username,
    created_at: new Date().toISOString(),
    items: orderItems,
    total,
    status: "Pending"
  });

  saveOrders(orders);
  saveCart([]);

  showMessage(
    "Order placed successfully! Order ID: " + orderId,
    "green"
  );

  $("checkoutForm").reset();
  $("customerName").value = user.full_name || "";
  renderCart();
}

if ($("checkoutForm")) {
  $("checkoutForm").addEventListener("submit", checkout);
}

// ==========================================
// ADMIN DASHBOARD - ORDERS
// ==========================================

function loadAdminOrders() {
  const container = $("ordersList");
  if (!container) return;

  const orders = getOrders();

  if ($("totalOrders")) $("totalOrders").textContent = orders.length;

  if ($("pendingOrders")) {
    $("pendingOrders").textContent = orders.filter(
      order => order.status === "Pending"
    ).length;
  }

  const sales = orders
    .filter(order => order.status !== "Rejected")
    .reduce((sum, order) => sum + Number(order.total), 0);

  if ($("totalSales")) $("totalSales").textContent = money(sales);

  if (!orders.length) {
    container.innerHTML = "<p>No orders received yet.</p>";
    return;
  }

  container.innerHTML = orders.map(order => `
    <article class="order-card">
      <h3>Order #${escapeHTML(order.id)}</h3>

      <p><strong>Customer:</strong>
        ${escapeHTML(order.customer_name)}
      </p>

      <p><strong>Username:</strong>
        ${escapeHTML(order.customer_username || "customer")}
      </p>

      <p><strong>Date:</strong>
        ${new Date(order.created_at).toLocaleString()}
      </p>

      <p><strong>Items:</strong></p>

      <ul>
        ${(order.items || []).map(item => `
          <li>
            ${escapeHTML(item.product_name)}
            × ${item.quantity}
            — ${money(item.subtotal)}
          </li>
        `).join("")}
      </ul>

      <p class="price">Total: ${money(order.total)}</p>

      <p>Status: <span class="status">
        ${escapeHTML(order.status)}
      </span></p>

      <label>Update Order Status</label>
      <select data-status="${escapeHTML(order.id)}">
        ${["Pending", "Confirmed", "Preparing", "Ready", "Completed", "Rejected"]
          .map(status => `
            <option value="${status}"
              ${order.status === status ? "selected" : ""}>
              ${status}
            </option>
          `).join("")}
      </select>

      <button data-update="${escapeHTML(order.id)}">
        Update Status
      </button>
    </article>
  `).join("");

  container.querySelectorAll("[data-update]").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.update;
      const select = container.querySelector(
        `[data-status="${CSS.escape(id)}"]`
      );

      const orders = getOrders();
      const target = orders.find(o => o.id === id);
      if (target && select) {
        target.status = select.value;
        saveOrders(orders);
        alert("Order status updated!");
        loadAdminOrders();
      }
    });
  });
}

// ==========================================
// ADMIN PRODUCT MANAGEMENT & PHOTO UPLOAD
// ==========================================

function showProductMessage(message, color = "brown") {
  const element = $("productMessage");
  if (element) {
    element.textContent = message;
    element.style.color = color;
  }
}

function fileToResizedDataURL(file, maxWidth = 600) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => reject(new Error("Could not process image."));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

function loadAdminProducts() {
  const container = $("adminProductsList");
  if (!container) return;

  const products = getProducts();

  if (!products.length) {
    container.innerHTML = "<p>No products in the menu yet.</p>";
    return;
  }

  container.innerHTML = products.map(product => `
    <article class="admin-product-card">
      ${product.image_url ? `
        <img
          class="admin-product-thumb"
          src="${escapeHTML(product.image_url)}"
          alt="${escapeHTML(product.name)}"
        >
      ` : `
        <div class="admin-product-thumb admin-product-thumb--empty">No Photo</div>
      `}
      <div class="admin-product-body">
        <div class="admin-product-meta">
          <span class="category-badge">${escapeHTML(product.category)}</span>
          <span class="stock-pill ${product.active ? "stock-pill--available" : "stock-pill--hidden"}">
            ${product.active ? "Available" : "Hidden"}
          </span>
        </div>

        <h4 class="admin-product-title">${escapeHTML(product.name)}</h4>
        <p class="admin-product-desc">${escapeHTML(product.description)}</p>
        <div class="price">${money(product.price)}</div>

        <div class="admin-product-actions">
          <button type="button" data-toggle-id="${escapeHTML(product.id)}">
            ${product.active ? "Hide" : "Show"}
          </button>

          <button type="button" class="btn-danger" data-delete-id="${escapeHTML(product.id)}">
            Delete
          </button>
        </div>
      </div>
    </article>
  `).join("");

  container.querySelectorAll("[data-toggle-id]").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.toggleId;
      const products = getProducts();
      const target = products.find(p => p.id === id);
      if (target) {
        target.active = !target.active;
        saveProducts(products);
        loadAdminProducts();
      }
    });
  });

  container.querySelectorAll("[data-delete-id]").forEach(button => {
    button.addEventListener("click", () => {
      if (!confirm("Are you sure you want to delete this product?")) return;

      const id = button.dataset.deleteId;
      const updated = getProducts().filter(p => p.id !== id);
      saveProducts(updated);
      showProductMessage("Product deleted.", "green");
      loadAdminProducts();
    });
  });
}

if ($("productImageFile")) {
  $("productImageFile").addEventListener("change", () => {
    const file = $("productImageFile").files[0];
    const preview = $("imagePreview");
    if (!preview) return;

    if (file) {
      preview.src = URL.createObjectURL(file);
      preview.style.display = "block";
    } else {
      preview.removeAttribute("src");
      preview.style.display = "none";
    }
  });
}

if ($("addProductForm")) {
  $("addProductForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = $("productName").value.trim();
    const category = $("productCategory").value;
    const price = Number($("productPrice").value);
    const description = $("productDescription").value.trim();
    const fileInput = $("productImageFile");
    const file = fileInput ? fileInput.files[0] : null;

    if (!name || price <= 0) {
      showProductMessage("Please enter a valid product name and price.", "red");
      return;
    }

    if (file && !file.type.startsWith("image/")) {
      showProductMessage("Please select a valid image file.", "red");
      return;
    }

    const button = event.submitter;
    button.disabled = true;

    try {
      let imageUrl = "";
      if (file) {
        imageUrl = await fileToResizedDataURL(file);
      }

      const products = getProducts();
      products.unshift({
        id: "prod-" + Date.now(),
        name,
        category,
        description,
        price,
        image_url: imageUrl,
        active: true
      });

      saveProducts(products);

      $("addProductForm").reset();
      if ($("imagePreview")) {
        $("imagePreview").removeAttribute("src");
        $("imagePreview").style.display = "none";
      }

      showProductMessage("Product added to the menu!", "green");
      loadAdminProducts();
    } catch (error) {
      showProductMessage(error.message, "red");
    } finally {
      button.disabled = false;
    }
  });
}

// ==========================================
// INITIALIZE EACH PAGE
// ==========================================

function initializePage() {
  updateCartCount();

  if ($("productList")) {
    loadProducts();
    loadCustomerOrders(false);
  }

  if ($("cartItems")) {
    const user = requireLogin(false);
    if (user) {
      $("customerName").value = user.full_name || "";
      renderCart();
    }
  }

  if ($("ordersList")) {
    const user = requireLogin(true);
    if (user) {
      if ($("adminName")) {
        $("adminName").textContent = user.full_name || "Marian Fatima";
      }
      loadAdminOrders();
      loadAdminProducts();
    }
  }
}

window.addEventListener("storage", (event) => {
  updateCartCount();
  if ($("ordersList")) loadAdminOrders();
  if ($("productList")) {
    loadProducts();
    loadCustomerOrders(event.key === "brewOrders");
  }
});

initializePage();