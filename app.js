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

function calculateFinalPrice(price, discountPercent) {
  const base = Number(price || 0);
  const disc = Math.min(90, Math.max(0, Number(discountPercent || 0)));
  if (disc <= 0) return Number(base.toFixed(2));
  return Number((base * (100 - disc) / 100).toFixed(2));
}

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function isWithinTwelveHours(createdAt) {
  if (!createdAt) return true;
  const createdTime = new Date(createdAt).getTime();
  if (Number.isNaN(createdTime)) return true;
  return (Date.now() - createdTime) < TWELVE_HOURS_MS;
}

function isWithinThirtyDays(createdAt) {
  if (!createdAt) return true;
  const createdTime = new Date(createdAt).getTime();
  if (Number.isNaN(createdTime)) return true;
  return (Date.now() - createdTime) < THIRTY_DAYS_MS;
}

function getLocalDateKey(dateInput = new Date()) {
  if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    return dateInput.trim();
  }
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(dateKey) {
  if (!dateKey) return "";
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

async function silentlyCleanupExpiredOrders() {
  const sb = getSupabaseClient();
  if (!sb) return;
  try {
    await sb.rpc("cleanup_expired_orders");
  } catch {}
}

// ==========================================
// BUILT-IN ADMIN ACCOUNT
// ==========================================

const ADMIN_ACCOUNT = {
  full_name: "Shela Mae C. Arbol",
  username: "marianfatima",
  password: "fatima",
  role: "admin"
};

function getSupabaseClient() {
  return window.db || null;
}

// ==========================================
// ABOUT US MODAL FOR LOGGED-IN USERS
// ==========================================

function openAboutModalForLoggedInUser() {
  let backdrop = document.getElementById("loggedInAboutModal");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.id = "loggedInAboutModal";
    backdrop.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(44, 29, 19, 0.58);
      z-index: 999;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 18px;
      overflow-y: auto;
    `;

    backdrop.innerHTML = `
      <div style="
        background: #ffffff;
        border: 1px solid #e5d8ca;
        border-radius: 18px;
        max-width: 720px;
        width: 100%;
        max-height: 88vh;
        overflow-y: auto;
        padding: 26px 24px;
        box-shadow: 0 18px 40px rgba(44, 29, 19, 0.24);
        position: relative;
      ">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px;">
          <span style="font-size: 0.78rem; font-weight: 700; letter-spacing: 0.1em; color: #b87a4b; text-transform: uppercase;">
            About Brew &amp; Bliss Café
          </span>
          <button type="button" id="closeLoggedInAboutModal" style="padding: 7px 14px; font-size: 0.86rem; border-radius: 8px;">
            Close
          </button>
        </div>

        <h2 style="margin-bottom: 10px;">Crafted With Warmth, Brewed for Connection</h2>
        <p style="margin-bottom: 18px;">
          Brew &amp; Bliss Café started with a simple dream: to serve rich, comforting coffee
          and freshly baked treats in a welcoming space where everyday moments feel special.
          From busy mornings to relaxed afternoon breaks, every cup and pastry is made with care.
        </p>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-bottom: 18px;">
          <div style="background: #faf6f1; border: 1px solid #e5d8ca; border-radius: 12px; padding: 16px;">
            <h3 style="font-size: 1.05rem; margin-bottom: 6px;">Our Story</h3>
            <p style="font-size: 0.9rem; margin-bottom: 0;">
              Every drink on our menu reflects our love for quality ingredients and honest craft,
              paired with smooth milk and house favorites.
            </p>
          </div>
          <div style="background: #faf6f1; border: 1px solid #e5d8ca; border-radius: 12px; padding: 16px;">
            <h3 style="font-size: 1.05rem; margin-bottom: 6px;">Our Promise</h3>
            <p style="font-size: 0.9rem; margin-bottom: 0;">
              Consistent taste, clean preparation, and a smooth ordering experience from
              selection to pickup or delivery.
            </p>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 16px; background: #fffaf4; border: 1px solid #e5d8ca; border-radius: 14px; padding: 16px; flex-wrap: wrap;">
          <img
            src="Shela%20Mae%20C.%20Arbol.jpeg"
            alt="Shela Mae C. Arbol"
            style="width: 78px; height: 78px; object-fit: cover; object-position: center top; border-radius: 12px; border: 2px solid #a67b5b;"
            onerror="this.src='https://placehold.co/200x200?text=Shela+Mae+C.+Arbol'"
          >
          <div>
            <p style="font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; color: #b87a4b; text-transform: uppercase; margin-bottom: 2px;">
              Developed By
            </p>
            <h3 style="font-size: 1.15rem; margin-bottom: 2px;">Shela Mae C. Arbol</h3>
            <p style="font-size: 0.88rem; margin-bottom: 0;">Café Owner &amp; System Developer</p>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop || e.target.id === "closeLoggedInAboutModal") {
        backdrop.style.display = "none";
      }
    });
  }

  backdrop.style.display = "flex";
}

function bindAboutLinksForLoggedInPages() {
  if ($("homeNavLinks") || $("ordersList")) return;

  document.querySelectorAll('header .nav-links a[href*="about"], header .nav-links a[href="index.html"]').forEach((link) => {
    const label = (link.textContent || "").trim().toLowerCase();
    if (label === "about us" || link.getAttribute("href")?.includes("about")) {
      link.setAttribute("href", "#about-modal");
      link.addEventListener("click", (e) => {
        e.preventDefault();
        openAboutModalForLoggedInUser();
      });
    }
  });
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

function extractRegisteredUsername(authUser, fallbackUsername = "", profileUsername = "") {
  const candidates = [
    profileUsername,
    fallbackUsername,
    authUser?.user_metadata?.username
  ];

  for (const raw of candidates) {
    const cleaned = normalizeUsername(raw);
    if (cleaned && cleaned !== "customer") {
      return cleaned;
    }
  }

  const emailPrefix = normalizeUsername(String(authUser?.email || "").split("@")[0]);
  if (emailPrefix && emailPrefix !== "customer") {
    return emailPrefix;
  }

  return normalizeUsername(profileUsername || fallbackUsername || emailPrefix || "customer");
}

async function ensureProfile(authUser, fallbackMeta = {}) {
  const sb = getSupabaseClient();
  if (!sb || !authUser) return null;

  const username = extractRegisteredUsername(authUser, fallbackMeta.username, "");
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
    const resolvedUsername = extractRegisteredUsername(
      authUser,
      fallbackMeta.username,
      existingProfile.username
    );
    const needsRolePromotion =
      username === ADMIN_ACCOUNT.username && existingProfile.role !== "admin";
    const needsUsernameSync =
      resolvedUsername &&
      resolvedUsername !== "customer" &&
      existingProfile.username !== resolvedUsername;

    if (needsRolePromotion || needsUsernameSync) {
      const { data: updatedProfile } = await sb
        .from("profiles")
        .update({
          role: needsRolePromotion ? "admin" : existingProfile.role,
          full_name: fullName || existingProfile.full_name,
          username: resolvedUsername
        })
        .eq("id", authUser.id)
        .select("*")
        .single();
      return updatedProfile || {
        ...existingProfile,
        role: needsRolePromotion ? "admin" : existingProfile.role,
        username: resolvedUsername
      };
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
  const resolvedUsername = extractRegisteredUsername(
    session.user,
    "",
    profile?.username
  );

  return {
    id: session.user.id,
    email: session.user.email,
    full_name: profile?.full_name || session.user.user_metadata?.full_name || "Customer",
    username: resolvedUsername,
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

function bindLogoutButtons(scope = document) {
  scope.querySelectorAll(".logoutBtn").forEach(button => {
    button.addEventListener("click", async () => {
      const sb = getSupabaseClient();
      if (sb) {
        await sb.auth.signOut();
      }
      window.location.replace("index.html");
    });
  });
}

// ==========================================
// LOGOUT
// ==========================================

bindLogoutButtons();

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
// LOAD MENU PRODUCTS (SMART PRIORITY SORTING)
// ==========================================

function getProductSortPriority(product) {
  const stock = Number(product.stock ?? 0);
  const isBestSeller = Boolean(product.is_best_seller);

  if (stock <= 0) return 3;
  if (isBestSeller || stock === 1) return 1;
  return 2;
}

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

  const sortedProducts = [...products].sort((a, b) => {
    const priorityDiff = getProductSortPriority(a) - getProductSortPriority(b);
    if (priorityDiff !== 0) return priorityDiff;

    if (Boolean(b.is_best_seller) !== Boolean(a.is_best_seller)) {
      return Number(Boolean(b.is_best_seller)) - Number(Boolean(a.is_best_seller));
    }

    return new Date(b.created_at || 0) - new Date(a.created_at || 0);
  });

  container.innerHTML = sortedProducts.map(product => {
    const stock = Math.max(0, Number(product.stock ?? 0));
    const isSoldOut = stock <= 0;
    const isLastOne = stock === 1;
    const isBestSeller = Boolean(product.is_best_seller);
    const discount = Math.min(90, Math.max(0, Number(product.discount_percent || 0)));
    const basePrice = Number(product.price || 0);
    const finalPrice = calculateFinalPrice(basePrice, discount);

    const badges = [];
    if (!isSoldOut && isBestSeller) {
      badges.push(`<span class="badge badge-bestseller">★ Best Seller</span>`);
    }
    if (!isSoldOut && isLastOne) {
      badges.push(`<span class="badge badge-lastone">Only 1 Left!</span>`);
    }
    if (!isSoldOut && discount > 0) {
      badges.push(`<span class="badge badge-discount">${discount}% OFF</span>`);
    }

    return `
      <article class="product-card ${isSoldOut ? "product-card--soldout" : ""}">
        <div class="product-card-media">
          ${badges.length ? `<div class="badge-stack">${badges.join("")}</div>` : ""}
          <img
            src="${escapeHTML(product.image_url || "")}"
            alt="${escapeHTML(product.name)}"
            onerror="this.src='https://placehold.co/600x400?text=Cafe+Product'"
          >
        </div>
        <div class="product-info">
          <p class="product-category">${escapeHTML(product.category)}</p>
          <h3>${escapeHTML(product.name)}</h3>
          <p class="product-desc">${escapeHTML(product.description)}</p>

          ${!isSoldOut ? `
            <p class="stock-info ${isLastOne ? "stock-info--low" : ""}">
              ${isLastOne ? "Hurry — only 1 remaining in stock" : `${stock} available in stock`}
            </p>
          ` : ""}

          <div class="price-group">
            ${discount > 0 ? `
              <span class="price-discounted">${money(finalPrice)}</span>
              <span class="price-original">${money(basePrice)}</span>
            ` : `
              <span class="price">${money(basePrice)}</span>
            `}
          </div>

          ${isSoldOut ? `
            <div class="sold-out-note">Sold Out — Fresh batch coming soon</div>
          ` : `
            <button type="button" data-add="${escapeHTML(product.id)}">
              Add to Cart
            </button>
          `}
        </div>
      </article>
    `;
  }).join("");

  container.querySelectorAll("[data-add]").forEach(button => {
    button.addEventListener("click", () => {
      const product = sortedProducts.find(
        item => String(item.id) === String(button.dataset.add)
      );

      if (!product) return;

      const availableStock = Math.max(0, Number(product.stock ?? 0));
      if (availableStock <= 0) {
        showMessage("Sorry, this item is currently sold out.", "red");
        return;
      }

      const discount = Math.min(90, Math.max(0, Number(product.discount_percent || 0)));
      const effectivePrice = calculateFinalPrice(product.price, discount);

      const cart = getCart();
      const existing = cart.find(item => String(item.id) === String(product.id));

      if (existing) {
        if (existing.quantity + 1 > availableStock) {
          showMessage(
            `Only ${availableStock} ${product.name} available in stock.`,
            "red"
          );
          return;
        }
        existing.quantity += 1;
        existing.price = effectivePrice;
        existing.maxStock = availableStock;
      } else {
        cart.push({
          id: product.id,
          name: product.name,
          price: effectivePrice,
          quantity: 1,
          maxStock: availableStock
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

  await silentlyCleanupExpiredOrders();

  const { data: orders, error } = await sb
    .from("orders")
    .select(`
      id,
      customer_name,
      customer_username,
      phone_number,
      delivery_address,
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

  const myOrders = (orders || []).filter(order => isWithinTwelveHours(order.created_at));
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

        ${order.phone_number ? `
          <p><strong>Phone:</strong> ${escapeHTML(order.phone_number)}</p>
        ` : ""}

        ${order.delivery_address ? `
          <p><strong>Delivery Address:</strong> ${escapeHTML(order.delivery_address)}</p>
        ` : ""}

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

  container.innerHTML = cart.map(item => {
    const maxAllowed = item.maxStock ? Math.max(1, Number(item.maxStock)) : 50;
    return `
      <div class="cart-item">
        <div class="cart-row">
          <div>
            <h3>${escapeHTML(item.name)}</h3>
            <p>${money(item.price)} each</p>
          </div>

          <input
            type="number"
            min="1"
            max="${maxAllowed}"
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
    `;
  }).join("");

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
      const cart = getCart();
      const item = cart.find(x => String(x.id) === String(input.dataset.quantity));
      const maxAllowed = item?.maxStock ? Math.max(1, Number(item.maxStock)) : 50;

      if (!Number.isInteger(value) || value < 1) {
        input.value = 1;
        return;
      }

      if (value > maxAllowed) {
        input.value = maxAllowed;
        showMessage(`Only ${maxAllowed} available in stock for ${item.name}.`, "red");
        if (item) item.quantity = maxAllowed;
        saveCart(cart);
        renderCart();
        return;
      }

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
  const phoneNumber = $("customerPhone") ? $("customerPhone").value.trim() : "";
  const deliveryAddress = $("deliveryAddress") ? $("deliveryAddress").value.trim() : "";

  if (phoneNumber.length < 7) {
    showMessage("Please enter a valid phone number.", "red");
    return;
  }

  if (deliveryAddress.length < 5) {
    showMessage("Please enter your complete delivery address.", "red");
    return;
  }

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
      p_items: itemsPayload,
      p_phone_number: phoneNumber,
      p_delivery_address: deliveryAddress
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
// ADMIN SALES LEDGER (30-DAY TOTAL & DAILY MONITOR)
// ==========================================

let cachedSalesRecords = [];

function renderDailySalesMonitor() {
  const dateFilter = $("salesDateFilter");
  const breakdownEl = $("dailySalesBreakdown");
  if (!dateFilter || !breakdownEl) return;

  const todayKey = getLocalDateKey(new Date());
  if (!dateFilter.value) {
    dateFilter.value = todayKey;
  }
  dateFilter.max = todayKey;

  const selectedDateKey = dateFilter.value || todayKey;
  const validRecords = cachedSalesRecords.filter(
    rec => isWithinThirtyDays(rec.created_at) && rec.status !== "Rejected"
  );

  const thirtyDayTotal = validRecords.reduce(
    (sum, rec) => sum + Number(rec.amount || 0),
    0
  );
  if ($("totalSales")) {
    $("totalSales").textContent = money(thirtyDayTotal);
  }

  const todayRecords = validRecords.filter(
    rec => getLocalDateKey(rec.created_at || rec.sale_date) === todayKey
  );
  const todayTotal = todayRecords.reduce(
    (sum, rec) => sum + Number(rec.amount || 0),
    0
  );
  if ($("todaySales")) {
    $("todaySales").textContent = money(todayTotal);
  }

  const selectedRecords = validRecords.filter(
    rec => getLocalDateKey(rec.created_at || rec.sale_date) === selectedDateKey
  );
  const selectedTotal = selectedRecords.reduce(
    (sum, rec) => sum + Number(rec.amount || 0),
    0
  );

  if ($("selectedDateLabel")) {
    $("selectedDateLabel").textContent =
      selectedDateKey === todayKey
        ? "Today's Sales"
        : `Sales on ${formatDisplayDate(selectedDateKey)}`;
  }
  if ($("selectedDaySales")) {
    $("selectedDaySales").textContent = money(selectedTotal);
  }
  if ($("selectedDayOrders")) {
    $("selectedDayOrders").textContent = String(selectedRecords.length);
  }

  const dailyMap = new Map();
  validRecords.forEach(rec => {
    const key = getLocalDateKey(rec.created_at || rec.sale_date);
    if (!key) return;
    const entry = dailyMap.get(key) || { dateKey: key, total: 0, count: 0 };
    entry.total += Number(rec.amount || 0);
    entry.count += 1;
    dailyMap.set(key, entry);
  });

  if (!dailyMap.has(todayKey)) {
    dailyMap.set(todayKey, { dateKey: todayKey, total: 0, count: 0 });
  }

  const dailyList = Array.from(dailyMap.values()).sort((a, b) =>
    b.dateKey.localeCompare(a.dateKey)
  );

  breakdownEl.innerHTML = `
    <p class="daily-breakdown-title">Daily Sales History (Click a date to inspect)</p>
    <div class="daily-breakdown-list">
      ${dailyList.slice(0, 14).map(day => {
        const isSelected = day.dateKey === selectedDateKey;
        const label = day.dateKey === todayKey
          ? `Today (${formatDisplayDate(day.dateKey)})`
          : formatDisplayDate(day.dateKey);
        return `
          <button
            type="button"
            class="daily-breakdown-row ${isSelected ? "daily-breakdown-row--active" : ""}"
            data-pick-date="${escapeHTML(day.dateKey)}"
          >
            <div>
              <span class="daily-breakdown-date">${escapeHTML(label)}</span>
              <span class="daily-breakdown-meta"> • ${day.count} ${day.count === 1 ? "order" : "orders"}</span>
            </div>
            <span class="daily-breakdown-amount">${money(day.total)}</span>
          </button>
        `;
      }).join("")}
    </div>
  `;

  breakdownEl.querySelectorAll("[data-pick-date]").forEach(btn => {
    btn.addEventListener("click", () => {
      if ($("salesDateFilter")) {
        $("salesDateFilter").value = btn.dataset.pickDate;
      }
      renderDailySalesMonitor();
    });
  });
}

async function loadSalesStatsAndDailyMonitor() {
  const sb = getSupabaseClient();
  if (!sb) return;

  await silentlyCleanupExpiredOrders();

  const { data, error } = await sb
    .from("sales_records")
    .select("id, order_id, customer_name, amount, status, sale_date, created_at")
    .order("created_at", { ascending: false });

  if (!error && Array.isArray(data)) {
    cachedSalesRecords = data;
    renderDailySalesMonitor();
    return;
  }

  const { data: fallbackOrders } = await sb
    .from("orders")
    .select("id, customer_name, total, status, created_at")
    .order("created_at", { ascending: false });

  cachedSalesRecords = (fallbackOrders || []).map(order => ({
    id: order.id,
    order_id: order.id,
    customer_name: order.customer_name,
    amount: order.total,
    status: order.status,
    sale_date: getLocalDateKey(order.created_at),
    created_at: order.created_at
  }));
  renderDailySalesMonitor();
}

if ($("salesDateFilter")) {
  $("salesDateFilter").addEventListener("change", () => {
    renderDailySalesMonitor();
  });
}

if ($("resetSalesDateBtn")) {
  $("resetSalesDateBtn").addEventListener("click", () => {
    if ($("salesDateFilter")) {
      $("salesDateFilter").value = getLocalDateKey(new Date());
    }
    renderDailySalesMonitor();
  });
}

// ==========================================
// ADMIN DASHBOARD - ORDERS (12-HOUR WINDOW)
// ==========================================

async function loadAdminOrders() {
  const container = $("ordersList");
  if (!container) return;

  const sb = getSupabaseClient();
  if (!sb) return;

  await silentlyCleanupExpiredOrders();

  const { data: orders, error } = await sb
    .from("orders")
    .select(`
      id,
      user_id,
      customer_name,
      customer_username,
      phone_number,
      delivery_address,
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

  const orderList = (orders || []).filter(order => isWithinTwelveHours(order.created_at));

  const userIds = [...new Set(orderList.map(o => o.user_id).filter(Boolean))];
  const profileUsernameMap = new Map();
  if (userIds.length) {
    const { data: profilesData } = await sb
      .from("profiles")
      .select("id, username")
      .in("id", userIds);

    (profilesData || []).forEach(p => {
      const cleaned = normalizeUsername(p.username);
      if (cleaned && cleaned !== "customer") {
        profileUsernameMap.set(p.id, cleaned);
      }
    });
  }

  if ($("totalOrders")) $("totalOrders").textContent = orderList.length;

  if ($("pendingOrders")) {
    $("pendingOrders").textContent = orderList.filter(
      order => order.status === "Pending"
    ).length;
  }

  await loadSalesStatsAndDailyMonitor();

  if (!orderList.length) {
    container.innerHTML = "<p>No orders received yet.</p>";
    return;
  }

  container.innerHTML = orderList.map(order => {
    const items = order.order_items || [];
    const shortId = String(order.id).slice(0, 8).toUpperCase();
    const rawUsername = normalizeUsername(order.customer_username);
    const displayUsername =
      (rawUsername && rawUsername !== "customer")
        ? rawUsername
        : (profileUsernameMap.get(order.user_id) || rawUsername || "customer");

    return `
      <article class="order-card">
        <h3>Order #${escapeHTML(shortId)}</h3>

        <p><strong>Customer:</strong>
          ${escapeHTML(order.customer_name)}
        </p>

        <p><strong>Username:</strong>
          ${escapeHTML(displayUsername)}
        </p>

        <p><strong>Phone:</strong>
          ${escapeHTML(order.phone_number || "Not provided")}
        </p>

        <p><strong>Delivery Address:</strong>
          ${escapeHTML(order.delivery_address || "Not provided")}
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
      await loadAdminOrders();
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

  container.innerHTML = list.map(product => {
    const stock = Math.max(0, Number(product.stock ?? 0));
    const discount = Math.min(90, Math.max(0, Number(product.discount_percent || 0)));
    const isBestSeller = Boolean(product.is_best_seller);
    const basePrice = Number(product.price || 0);
    const finalPrice = calculateFinalPrice(basePrice, discount);

    let statusPillClass = "stock-pill--available";
    let statusPillText = `In Stock (${stock})`;

    if (!product.active) {
      statusPillClass = "stock-pill--hidden";
      statusPillText = "Hidden";
    } else if (stock <= 0) {
      statusPillClass = "stock-pill--soldout";
      statusPillText = "Sold Out (0)";
    } else if (stock === 1) {
      statusPillClass = "stock-pill--low";
      statusPillText = "Last 1 Left";
    }

    return `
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
            <span class="stock-pill ${statusPillClass}">
              ${statusPillText}
            </span>
          </div>

          <h4 class="admin-product-title">
            ${escapeHTML(product.name)} ${isBestSeller ? "★" : ""}
          </h4>
          <p class="admin-product-desc">${escapeHTML(product.description)}</p>
          <div class="price">
            ${discount > 0 ? `${money(finalPrice)} (${discount}% off ${money(basePrice)})` : money(basePrice)}
          </div>

          <div class="admin-edit-box">
            <div class="admin-edit-grid">
              <div class="admin-edit-field">
                <label>Stock Qty</label>
                <input
                  type="number"
                  min="0"
                  value="${stock}"
                  data-edit-stock="${escapeHTML(product.id)}"
                >
              </div>
              <div class="admin-edit-field">
                <label>Discount (%)</label>
                <input
                  type="number"
                  min="0"
                  max="90"
                  value="${discount}"
                  data-edit-discount="${escapeHTML(product.id)}"
                >
              </div>
            </div>

            <label class="checkbox-label">
              <input
                type="checkbox"
                ${isBestSeller ? "checked" : ""}
                data-edit-bestseller="${escapeHTML(product.id)}"
              >
              <span>Best Seller ★</span>
            </label>

            <button type="button" class="btn-save-edit" data-save-edit="${escapeHTML(product.id)}">
              Save Changes
            </button>
          </div>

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
    `;
  }).join("");

  container.querySelectorAll("[data-save-edit]").forEach(button => {
    button.addEventListener("click", async () => {
      const id = button.dataset.saveEdit;
      const escapedId = CSS.escape(id);
      const stockInput = container.querySelector(`[data-edit-stock="${escapedId}"]`);
      const discountInput = container.querySelector(`[data-edit-discount="${escapedId}"]`);
      const bestSellerInput = container.querySelector(`[data-edit-bestseller="${escapedId}"]`);

      const nextStock = Math.max(0, Math.floor(Number(stockInput?.value ?? 0)));
      const nextDiscount = Math.min(90, Math.max(0, Math.floor(Number(discountInput?.value ?? 0))));
      const nextBestSeller = Boolean(bestSellerInput?.checked);

      button.disabled = true;

      const { error: updateError } = await sb
        .from("products")
        .update({
          stock: nextStock,
          discount_percent: nextDiscount,
          is_best_seller: nextBestSeller
        })
        .eq("id", id);

      button.disabled = false;

      if (updateError) {
        showProductMessage("Failed to save product changes: " + updateError.message, "red");
        return;
      }

      showProductMessage("Product details updated!", "green");
      loadAdminProducts();
    });
  });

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
    const stock = Math.max(0, Math.floor(Number($("productStock")?.value ?? 10)));
    const discountPercent = Math.min(90, Math.max(0, Math.floor(Number($("productDiscount")?.value ?? 0))));
    const isBestSeller = Boolean($("productBestSeller")?.checked);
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
          stock,
          discount_percent: discountPercent,
          is_best_seller: isBestSeller,
          image_url: imageUrl,
          active: true
        });

      if (insertError) {
        showProductMessage("Could not add product: " + insertError.message, "red");
        return;
      }

      $("addProductForm").reset();
      if ($("productStock")) $("productStock").value = 10;
      if ($("productDiscount")) $("productDiscount").value = 0;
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
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sales_records" },
        () => loadSalesStatsAndDailyMonitor()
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
  bindAboutLinksForLoggedInPages();

  if ($("homeNavLinks")) {
    const user = await getCurrentUserWithProfile();
    if (user) {
      const targetPage = user.role === "admin" ? "admin.html" : "menu.html";
      window.location.replace(targetPage);
      return;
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
        $("adminName").textContent = user.full_name || "Shela Mae C. Arbol";
      }
      await loadAdminOrders();
      await loadAdminProducts();
      setupRealtime(user);
    }
  }
}

initializePage();
