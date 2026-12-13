// ==========================================
// BREW AND BLISS CAFE - SUPABASE APP.JS
// ==========================================

const $ = (id) => document.getElementById(id);

const money = (amount) =>
  "₱" + Number(amount || 0).toFixed(2);

const escapeHTML = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

function normalizeUsername(raw) {
  return String(raw ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

function isValidUsername(username) {
  return /^[a-z0-9._ -]{3,30}$/.test(username);
}

function usernameToAuthEmail(username) {
  const safeSlug = normalizeUsername(username).replace(/\s+/g, ".");
  return `${safeSlug}@brewbliss.local`;
}

function showMessage(message, color = "brown") {
  const element = $("message");
  if (element) {
    element.textContent = message;
    element.style.color = color;
  }
}

function showProductMessage(message, color = "brown") {
  const element = $("productMessage");
  if (element) {
    element.textContent = message;
    element.style.color = color;
  }
}

// ==========================================
// BUILT-IN ADMIN ACCOUNT
// ==========================================

const ADMIN_ACCOUNT = {
  full_name: "Marian Fatima",
  username: "marianfatima",
  password: "fatima",
  role: "admin"
};

function getSupabaseClient() {
  return window.db || null;
}

// ==========================================
// CART STORAGE (LOCAL PER SESSION/DEVICE)
// ==========================================

function getCart() {
  try {
    return JSON.parse(localStorage.getItem("brewCart")) || [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  try {
    localStorage.setItem("brewCart", JSON.stringify(cart));
  } catch {}
  updateCartCount();
}

function updateCartCount() {
  const count = getCart().reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  );

  if ($("cartCount")) {
    $("cartCount").textContent = count;
  }
}

// ==========================================
// AUTHENTICATION & PROFILE HELPERS
// ==========================================

async function ensureProfile(authUser, fallbackMeta = {}) {
  const sb = getSupabaseClient();
  if (!sb || !authUser) return null;

  const emailPrefix = String(authUser.email || "").split("@")[0];
  const username = normalizeUsername(
    fallbackMeta.username ||
    authUser.user_metadata?.username ||
    emailPrefix
  );
  const fullName =
    fallbackMeta.full_name ||
    authUser.user_metadata?.full_name ||
    (username === ADMIN_ACCOUNT.username ? ADMIN_ACCOUNT.full_name : username);
  const role =
    username === ADMIN_ACCOUNT.username
      ? "admin"
      : (fallbackMeta.role || authUser.user_metadata?.role || "customer");

  const { data: existingProfile, error: selectError } = await sb
    .from("profiles")
    .select("*")
    .eq("id", authUser.id)
    .maybeSingle();

  if (selectError) {
    console.error("Error reading profile:", selectError.message);
  }

  if (existingProfile) {
    if (username === ADMIN_ACCOUNT.username && existingProfile.role !== "admin") {
      const { data: promoted } = await sb
        .from("profiles")
        .update({ role: "admin", full_name: fullName, username })
        .eq("id", authUser.id)
        .select("*")
        .single();
      return promoted || { ...existingProfile, role: "admin" };
    }
    return existingProfile;
  }

  const { data: createdProfile, error: upsertError } = await sb
    .from("profiles")
    .upsert({
      id: authUser.id,
      full_name: fullName,
      username,
      role
    }, { onConflict: "id" })
    .select("*")
    .single();

  if (upsertError) {
    return {
      id: authUser.id,
      full_name: fullName,
      username,
      role
    };
  }

  return createdProfile;
}

async function getCurrentUserWithProfile() {
  const sb = getSupabaseClient();
  if (!sb) return null;

  const { data: { session }, error } = await sb.auth.getSession();
  if (error || !session?.user) {
    return null;
  }

  const profile = await ensureProfile(session.user);
  return {
    id: session.user.id,
    email: session.user.email,
    full_name: profile?.full_name || session.user.user_metadata?.full_name || "Customer",
    username: normalizeUsername(profile?.username || session.user.email.split("@")[0]),
    role: profile?.role || "customer"
  };
}

async function requireLogin(adminOnly = false) {
  const user = await getCurrentUserWithProfile();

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
  button.addEventListener("click", async () => {
    const sb = getSupabaseClient();
    if (sb) {
      await sb.auth.signOut();
    }
    window.location.replace("index.html");
  });
});

// ==========================================
// UNIFIED SIGN IN (ADMIN & CUSTOMERS)
// ==========================================

if ($("loginForm")) {
  $("loginForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const sb = getSupabaseClient();
    if (!sb) {
      showMessage("Supabase client not initialized.", "red");
      return;
    }

    const username = normalizeUsername($("username").value);
    const password = $("password").value.trim();

    if (!username || !password) {
      showMessage("Please enter your username and password.", "red");
      return;
    }

    const button = event.submitter;
    if (button) button.disabled = true;
    showMessage("Signing in...", "brown");

    try {
      const authEmail = usernameToAuthEmail(username);
      let { data, error } = await sb.auth.signInWithPassword({
        email: authEmail,
        password
      });

      if (
        error &&
        username === ADMIN_ACCOUNT.username &&
        password === ADMIN_ACCOUNT.password
      ) {
        const signUpRes = await sb.auth.signUp({
          email: authEmail,
          password,
          options: {
            data: {
              full_name: ADMIN_ACCOUNT.full_name,
              username: ADMIN_ACCOUNT.username,
              role: "admin"
            }
          }
        });

        if (!signUpRes.error && signUpRes.data?.user) {
          const retryLogin = await sb.auth.signInWithPassword({
            email: authEmail,
            password
          });
          data = retryLogin.data;
          error = retryLogin.error;
        }
      }

      if (error || !data?.user) {
        showMessage(
          "Account not found or wrong password. Click 'Create one here' to register first.",
          "red"
        );
        return;
      }

      const profile = await ensureProfile(data.user, {
        username,
        full_name: username === ADMIN_ACCOUNT.username ? ADMIN_ACCOUNT.full_name : undefined,
        role: username === ADMIN_ACCOUNT.username ? "admin" : "customer"
      });

      if (profile?.role === "admin" || username === ADMIN_ACCOUNT.username) {
        window.location.assign("admin.html");
      } else {
        window.location.assign("menu.html");
      }
    } catch (err) {
      showMessage(err.message || "Error signing in.", "red");
    } finally {
      if (button) button.disabled = false;
    }
  });
}

// ==========================================
// CUSTOMER REGISTER (NEW USERS ONLY)
// ==========================================

if ($("registerForm")) {
  $("registerForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const sb = getSupabaseClient();
    if (!sb) {
      showMessage("Supabase client not initialized.", "red");
      return;
    }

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
        "Username must be 3–30 characters (letters, numbers, spaces, dot, underscore, or hyphen).",
        "red"
      );
      return;
    }

    if (password.length < 6) {
      showMessage("Password must be at least 6 characters.", "red");
      return;
    }

    const button = event.submitter;
    if (button) button.disabled = true;
    showMessage("Creating account...", "brown");

    try {
      const { data, error } = await sb.auth.signUp({
        email: usernameToAuthEmail(username),
        password,
        options: {
          data: {
            full_name: fullName,
            username,
            role: "customer"
          }
        }
      });

      if (error) {
        showMessage(error.message || "Registration failed.", "red");
        return;
      }

      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        showMessage("That username is already registered. Please sign in instead.", "red");
        return;
      }

      if (data?.user && data?.session) {
        await ensureProfile(data.user, {
          full_name: fullName,
          username,
          role: "customer"
        });
        await sb.auth.signOut();
      }

      showMessage("Registration successful! Redirecting to Sign In...", "green");
      $("registerForm").reset();

      setTimeout(() => {
        window.location.assign("login.html");
      }, 900);
    } catch (err) {
      showMessage(err.message || "Error creating account.", "red");
    } finally {
      if (button) button.disabled = false;
    }
  });
}

// ==========================================
// LOAD MENU PRODUCTS
// ==========================================

async function loadProducts() {
  const container = $("productList");
  if (!container) return;

  const sb = getSupabaseClient();
  if (!sb) return;

  const { data: products, error } = await sb
    .from("products")
    .select("*")
    .eq("active", true)
    .order("created_at", { ascending: false });

  if (error) {
    container.textContent = "Could not load menu products.";
    return;
  }

  if (!products || !products.length) {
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
        <button type="button" data-add="${escapeHTML(product.id)}">
          Add to Cart
        </button>
      </div>
    </article>
  `).join("");

  container.querySelectorAll("[data-add]").forEach(button => {
    button.addEventListener("click", () => {
      const product = products.find(
        item => String(item.id) === String(button.dataset.add)
      );

      if (!product) return;

      const cart = getCart();
      const existing = cart.find(item => String(item.id) === String(product.id));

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

const previousCustomerOrderStatus = new Map();

async function loadCustomerOrders(userOverride = null, announceUpdate = false) {
  const container = $("customerOrdersList");
  if (!container) return;

  const sb = getSupabaseClient();
  const user = userOverride || await getCurrentUserWithProfile();
  if (!sb || !user) return;

  const { data: orders, error } = await sb
    .from("orders")
    .select(`
      id,
      customer_name,
      customer_username,
      user_id,
      total,
      status,
      created_at,
      order_items (
        product_name,
        quantity,
        price,
        subtotal
      )
    `)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    container.innerHTML = "<p>Could not load your orders yet.</p>";
    return;
  }

  const myOrders = orders || [];
  const notice = $("orderStatusNotice");
  const updatedList = [];

  myOrders.forEach(order => {
    const prev = previousCustomerOrderStatus.get(order.id);
    if (prev && prev !== order.status) {
      updatedList.push({ id: order.id, status: order.status });
    }
    previousCustomerOrderStatus.set(order.id, order.status);
  });

  if (announceUpdate && updatedList.length && notice) {
    const latest = updatedList[0];
    notice.textContent = `🔔 Order #${String(latest.id).slice(0, 8).toUpperCase()} status updated to "${latest.status}"!`;
    notice.style.color = "green";
  }

  if (!myOrders.length) {
    container.innerHTML = "<p>You have not placed any orders yet.</p>";
    return;
  }

  container.innerHTML = myOrders.map(order => {
    const items = order.order_items || [];
    const shortId = String(order.id).slice(0, 8).toUpperCase();
    return `
      <article class="order-card">
        <h3>Order #${escapeHTML(shortId)}</h3>

        <p><strong>Date:</strong>
          ${new Date(order.created_at).toLocaleString()}
        </p>

        <p><strong>Items:</strong></p>
        <ul>
          ${items.map(item => {
            const qty = Number(item.quantity || 1);
            const unitPrice = Number(item.price || 0);
            const subtotal = item.subtotal != null ? Number(item.subtotal) : qty * unitPrice;
            return `
              <li>
                ${escapeHTML(item.product_name)}
                × ${qty}
                — ${money(subtotal)}
              </li>
            `;
          }).join("")}
        </ul>

        <p class="price">Total: ${money(order.total)}</p>

        <p>Status: <span class="status">
          ${escapeHTML(order.status)}
        </span></p>
      </article>
    `;
  }).join("");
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
    if ($("cartTotal")) $("cartTotal").textContent = "";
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

        <button type="button" data-remove="${escapeHTML(item.id)}">
          Remove
        </button>
      </div>
    </div>
  `).join("");

  const total = cart.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0
  );

  if ($("cartTotal")) {
    $("cartTotal").textContent = "Total: " + money(total);
  }

  container.querySelectorAll("[data-quantity]").forEach(input => {
    input.addEventListener("change", () => {
      const value = Number(input.value);

      if (!Number.isInteger(value) || value < 1 || value > 50) {
        input.value = 1;
        return;
      }

      const cart = getCart();
      const item = cart.find(x => String(x.id) === String(input.dataset.quantity));

      if (item) item.quantity = value;

      saveCart(cart);
      renderCart();
    });
  });

  container.querySelectorAll("[data-remove]").forEach(button => {
    button.addEventListener("click", () => {
      const updated = getCart().filter(
        item => String(item.id) !== String(button.dataset.remove)
      );

      saveCart(updated);
      renderCart();
    });
  });
}

// ==========================================
// CHECKOUT / PLACE ORDER (SUPABASE RPC)
// ==========================================

async function checkout(event) {
  event.preventDefault();

  const sb = getSupabaseClient();
  if (!sb) return;

  const cart = getCart();
  if (!cart.length) {
    showMessage("Your cart is empty.", "red");
    return;
  }

  const user = await requireLogin(false);
  if (!user) return;

  const customerName = $("customerName").value.trim() || user.full_name;
  const itemsPayload = cart.map(item => ({
    product_id: item.id,
    product_name: item.name,
    quantity: Number(item.quantity),
    price: Number(item.price)
  }));

  const button = event.submitter;
  if (button) button.disabled = true;
  showMessage("Placing your order...", "brown");

  try {
    const { data: orderId, error } = await sb.rpc("place_order", {
      p_customer_name: customerName,
      p_items: itemsPayload
    });

    if (error) {
      showMessage(error.message || "Failed to place order.", "red");
      return;
    }

    saveCart([]);
    showMessage(
      "Order placed successfully! Order ID: " + String(orderId || "").slice(0, 8).toUpperCase(),
      "green"
    );

    $("checkoutForm").reset();
    $("customerName").value = user.full_name || "";
    renderCart();
  } catch (err) {
    showMessage(err.message || "Error during checkout.", "red");
  } finally {
    if (button) button.disabled = false;
  }
}

if ($("checkoutForm")) {
  $("checkoutForm").addEventListener("submit", checkout);
}

// ==========================================
// ADMIN DASHBOARD - ORDERS
// ==========================================

async function loadAdminOrders() {
  const container = $("ordersList");
  if (!container) return;

  const sb = getSupabaseClient();
  if (!sb) return;

  const { data: orders, error } = await sb
    .from("orders")
    .select(`
      id,
      customer_name,
      customer_username,
      total,
      status,
      created_at,
      order_items (
        product_name,
        quantity,
        price,
        subtotal
      )
    `)
    .order("created_at", { ascending: false });

  if (error) {
    container.innerHTML = "<p>Could not load orders.</p>";
    return;
  }

  const orderList = orders || [];

  if ($("totalOrders")) $("totalOrders").textContent = orderList.length;

  if ($("pendingOrders")) {
    $("pendingOrders").textContent = orderList.filter(
      order => order.status === "Pending"
    ).length;
  }

  const sales = orderList
    .filter(order => order.status !== "Rejected")
    .reduce((sum, order) => sum + Number(order.total || 0), 0);

  if ($("totalSales")) $("totalSales").textContent = money(sales);

  if (!orderList.length) {
    container.innerHTML = "<p>No orders received yet.</p>";
    return;
  }

  container.innerHTML = orderList.map(order => {
    const items = order.order_items || [];
    const shortId = String(order.id).slice(0, 8).toUpperCase();
    return `
      <article class="order-card">
        <h3>Order #${escapeHTML(shortId)}</h3>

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
          ${items.map(item => {
            const qty = Number(item.quantity || 1);
            const unitPrice = Number(item.price || 0);
            const subtotal = item.subtotal != null ? Number(item.subtotal) : qty * unitPrice;
            return `
              <li>
                ${escapeHTML(item.product_name)}
                × ${qty}
                — ${money(subtotal)}
              </li>
            `;
          }).join("")}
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

        <button type="button" data-update="${escapeHTML(order.id)}">
          Update Status
        </button>
      </article>
    `;
  }).join("");

  container.querySelectorAll("[data-update]").forEach(button => {
    button.addEventListener("click", async () => {
      const id = button.dataset.update;
      const select = container.querySelector(
        `[data-status="${CSS.escape(id)}"]`
      );
      if (!select) return;

      const { error: updateError } = await sb
        .from("orders")
        .update({ status: select.value })
        .eq("id", id);

      if (updateError) {
        alert("Failed to update order status: " + updateError.message);
        return;
      }

      alert("Order status updated!");
      loadAdminOrders();
    });
  });
}

// ==========================================
// ADMIN PRODUCT MANAGEMENT & STORAGE UPLOAD
// ==========================================

function compressImageToBlob(file, maxWidth = 800) {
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
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Could not convert image."));
          },
          "image/jpeg",
          0.82
        );
      };
      img.onerror = () => reject(new Error("Could not process image."));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

async function uploadProductImage(file) {
  const sb = getSupabaseClient();
  const blob = await compressImageToBlob(file);
  const filePath = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;

  const { error: uploadError } = await sb.storage
    .from("product-images")
    .upload(filePath, blob, {
      contentType: "image/jpeg",
      upsert: false
    });

  if (uploadError) {
    throw new Error("Image upload failed: " + uploadError.message);
  }

  const { data } = sb.storage
    .from("product-images")
    .getPublicUrl(filePath);

  return data?.publicUrl || "";
}

async function loadAdminProducts() {
  const container = $("adminProductsList");
  if (!container) return;

  const sb = getSupabaseClient();
  if (!sb) return;

  const { data: products, error } = await sb
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    container.innerHTML = "<p>Could not load menu products.</p>";
    return;
  }

  const list = products || [];

  if (!list.length) {
    container.innerHTML = "<p>No products in the menu yet.</p>";
    return;
  }

  container.innerHTML = list.map(product => `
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
          <button type="button" data-toggle-id="${escapeHTML(product.id)}" data-active="${product.active}">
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
    button.addEventListener("click", async () => {
      const id = button.dataset.toggleId;
      const nextActive = button.dataset.active !== "true";

      const { error: toggleError } = await sb
        .from("products")
        .update({ active: nextActive })
        .eq("id", id);

      if (toggleError) {
        showProductMessage("Failed to update product: " + toggleError.message, "red");
        return;
      }

      loadAdminProducts();
    });
  });

  container.querySelectorAll("[data-delete-id]").forEach(button => {
    button.addEventListener("click", async () => {
      if (!confirm("Are you sure you want to delete this product?")) return;

      const id = button.dataset.deleteId;
      button.disabled = true;

      const { error: deleteError } = await sb
        .from("products")
        .delete()
        .eq("id", id);

      button.disabled = false;

      if (deleteError) {
        showProductMessage("Failed to delete product: " + deleteError.message, "red");
        return;
      }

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

    const sb = getSupabaseClient();
    if (!sb) return;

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
    if (button) button.disabled = true;
    showProductMessage("Saving product...", "brown");

    try {
      let imageUrl = "";
      if (file) {
        imageUrl = await uploadProductImage(file);
      }

      const { error: insertError } = await sb
        .from("products")
        .insert({
          name,
          category,
          description,
          price,
          image_url: imageUrl,
          active: true
        });

      if (insertError) {
        showProductMessage("Could not add product: " + insertError.message, "red");
        return;
      }

      $("addProductForm").reset();
      if ($("imagePreview")) {
        $("imagePreview").removeAttribute("src");
        $("imagePreview").style.display = "none";
      }

      showProductMessage("Product added to the menu!", "green");
      loadAdminProducts();
    } catch (err) {
      showProductMessage(err.message || "Error saving product.", "red");
    } finally {
      if (button) button.disabled = false;
    }
  });
}

// ==========================================
// REALTIME SUBSCRIPTIONS & PAGE INIT
// ==========================================

function setupRealtime(user) {
  const sb = getSupabaseClient();
  if (!sb || typeof sb.channel !== "function") return;

  if ($("ordersList")) {
    sb.channel("admin-orders-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => loadAdminOrders()
      )
      .subscribe();
  }

  if ($("productList")) {
    sb.channel("customer-menu-and-orders")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        () => loadProducts()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: user?.id ? `user_id=eq.${user.id}` : undefined
        },
        () => loadCustomerOrders(user, true)
      )
      .subscribe();
  }
}

async function initializePage() {
  updateCartCount();

  if ($("homeNavLinks")) {
    const user = await getCurrentUserWithProfile();
    if (user) {
      const isAdmin = user.role === "admin";
      $("homeNavLinks").innerHTML = isAdmin
        ? `
          <a href="admin.html">Admin Dashboard</a>
          <button type="button" class="logoutBtn">Logout</button>
        `
        : `
          <a href="menu.html">Menu</a>
          <a href="cart.html">Cart (<span id="cartCount">0</span>)</a>
          <button type="button" class="logoutBtn">Logout</button>
        `;

      if ($("homeHeroActions")) {
        $("homeHeroActions").innerHTML = isAdmin
          ? `<a href="admin.html" class="btn-primary">Go to Admin Dashboard</a>`
          : `<a href="menu.html" class="btn-primary">Order Now</a>`;
      }

      $("homeNavLinks").querySelectorAll(".logoutBtn").forEach(button => {
        button.addEventListener("click", async () => {
          const sb = getSupabaseClient();
          if (sb) await sb.auth.signOut();
          window.location.replace("index.html");
        });
      });

      updateCartCount();
    }
  }

  if ($("loginForm") || $("registerForm")) {
    const user = await getCurrentUserWithProfile();
    if (user) {
      window.location.replace(user.role === "admin" ? "admin.html" : "menu.html");
      return;
    }
  }

  if ($("productList")) {
    const user = await requireLogin(false);
    if (user) {
      await loadProducts();
      await loadCustomerOrders(user, false);
      setupRealtime(user);
    }
  }

  if ($("cartItems")) {
    const user = await requireLogin(false);
    if (user) {
      if ($("customerName")) {
        $("customerName").value = user.full_name || "";
      }
      renderCart();
    }
  }

  if ($("ordersList")) {
    const user = await requireLogin(true);
    if (user) {
      if ($("adminName")) {
        $("adminName").textContent = user.full_name || "Marian Fatima";
      }
      await loadAdminOrders();
      await loadAdminProducts();
      setupRealtime(user);
    }
  }
}

initializePage();
