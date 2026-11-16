// SUPER SPEED XEROX — Supabase browser client (publishable key only).
const SUPABASE_URL = "https://bcipauuycxuqfxaxjpxw.supabase.co";
const SUPABASE_KEY = "sb_publishable_n-fOH_jbi6yGPsYA2g8DWw_pEvg3quD";
const ADMIN_USERNAME = "speedxerox";
const ADMIN_EMAIL = "haridassharidass431@gmail.com";
const POINTS_PER_RUPEE_STEP = 10;
const db = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});
let currentUser = null;
let currentProfile = null;
let scanner = null;
const $ = (id) => document.getElementById(id);

function toast(message) {
  const el = $("toast");
  if (!el) return alert(message);
  el.textContent = message;
  el.classList.remove("hidden");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.add("hidden"), 4500);
}
function safeText(value) {
  return String(value ?? "").replace(/[&<>\"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function setText(id, value) { if ($(id)) $(id).textContent = value ?? ""; }

function setLoading(button, isLoading) {
  if (!button) return;
  button.disabled = isLoading;
  const original = button.dataset.originalText || button.textContent;
  button.textContent = isLoading ? "Please wait..." : original;
}

function signedOut() {
  currentUser = currentProfile = null;
  $("authBox").classList.remove("hidden");
  $("accountBox").classList.add("hidden");
  $("orderForm").classList.add("hidden");
  $("orderLoginHint").classList.remove("hidden");
  $("adminPanel").classList.add("hidden");
  $("adminLoginBlock").classList.remove("hidden");
  $("adminUsername").value = ADMIN_USERNAME;
  $("adminPassword").value = "";
  $("ordersList").textContent = "Login to see your orders.";
}

function displayCustomerNumber(profile, userId) {
  const number = profile?.customer_number ?? null;
  const formatted = number ? String(number).padStart(3, "0") : `#${String(userId).slice(0, 8)}`;
  setText("customerNumber", formatted);
}

async function loadCurrentProfile(userId) {
  const selectFields = "id,full_name,phone,points,customer_number,created_at";
  let result = await db.from("profiles").select(selectFields).eq("id", userId).single();

  if (result.error && (result.error.code === "42703" || /customer_number/.test(result.error.message))) {
    const fallback = await db.from("profiles").select("id,full_name,phone,points,created_at").eq("id", userId).single();
    if (fallback.error) throw fallback.error;
    return { ...fallback.data, customer_number: null };
  }

  if (result.error) throw result.error;
  return result.data;
}

async function refreshAccount() {
  if (!db) {
    toast("Supabase library failed to load.");
    signedOut();
    return;
  }

  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError) return toast(authError.message);
  currentUser = user;
  if (!user) return signedOut();

  try {
    const profile = await loadCurrentProfile(user.id);
    currentProfile = profile;

    $("authBox").classList.add("hidden");
    $("accountBox").classList.remove("hidden");
    $("orderForm").classList.remove("hidden");
    $("orderLoginHint").classList.add("hidden");
    $("adminLoginBlock").classList.add("hidden");

    setText("customerName", profile.full_name || "Customer");
    setText("customerPhone", profile.phone || "");
    displayCustomerNumber(profile, user.id);
    setText("pointsTotal", profile.points || 0);
    $("customerAvatar").textContent = (profile.full_name || "S").trim().charAt(0).toUpperCase();
    $("customerQr").replaceChildren();
    new QRCode($("customerQr"), { text: profile.id, width: 160, height: 160, correctLevel: QRCode.CorrectLevel.M });

    const { data: admin, error: adminError } = await db.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
    if (adminError) throw adminError;
    if (admin) {
      $("adminPanel").classList.remove("hidden");
      await Promise.all([loadAdminOverview(), loadAdminOrders()]);
    } else {
      $("adminPanel").classList.add("hidden");
    }

    await Promise.all([loadMyOrders(), loadMyTransactions()]);
  } catch (error) {
    toast(error.message || "Failed to load your account.");
  }
}

function validateRegistrationValues({ name, phone, email, password }) {
  if (!name || name.trim().length < 2) return "Enter your full name (at least 2 characters).";
  if (!/^[6-9]\d{9}$/.test(phone)) return "Enter a valid 10-digit Indian mobile number beginning with 6, 7, 8 or 9.";
  if (!/^\S+@\S+\.\S+$/.test(email)) return "Enter a valid email address.";
  if (password.length < 8) return "Password must contain at least 8 characters.";
  return "";
}

$("registerBtn").addEventListener("click", async () => {
  const name = $("fullName").value.trim();
  const phone = $("phone").value.replace(/\D/g, "");
  const email = $("email").value.trim();
  const password = $("password").value;
  const validationMessage = validateRegistrationValues({ name, phone, email, password });
  if (validationMessage) return toast(validationMessage);

  const { data, error } = await db.auth.signUp({
    email,
    password,
    options: { data: { full_name: name, phone } }
  });

  if (error) return toast(error.message);

  if (data.session) {
    await refreshAccount();
    toast("Account created and signed in.");
  } else {
    toast("Registration received. Check your email to confirm your account, then log in.");
  }
});

$("loginBtn").addEventListener("click", async () => {
  const email = $("email").value.trim();
  const password = $("password").value;
  if (!email || !password) return toast("Enter your email and password.");

  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) return toast(error.message);

  await refreshAccount();
  toast("Logged in successfully.");
});

$("logoutBtn").addEventListener("click", async () => {
  const { error } = await db.auth.signOut();
  if (error) return toast(error.message);
  signedOut();
  toast("Logged out.");
});

$("adminLoginBtn").addEventListener("click", async () => {
  const username = $("adminUsername").value.trim().toLowerCase();
  const password = $("adminPassword").value;
  const messageEl = $("adminLoginMessage");

  if (!username || !password) return toast("Enter the admin username and password.");
  if (username !== ADMIN_USERNAME.toLowerCase()) {
    messageEl.textContent = "Invalid admin username.";
    return toast("Invalid admin username.");
  }

  setLoading($("adminLoginBtn"), true);
  const { data, error } = await db.auth.signInWithPassword({ email: ADMIN_EMAIL, password });
  setLoading($("adminLoginBtn"), false);

  if (error) {
    messageEl.textContent = error.message;
    return toast(error.message);
  }

  const { data: adminData, error: adminError } = await db.from("admin_users").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (adminError || !adminData) {
    await db.auth.signOut();
    messageEl.textContent = "This account is not authorized for admin access.";
    return toast("This account is not authorized for admin access.");
  }

  messageEl.textContent = "Admin verified and logged in.";
  await refreshAccount();
  toast("Admin login successful.");
});

$("deliveryType").addEventListener("change", () => {
  const delivery = $("deliveryType").value === "Door delivery";
  $("addressLabel").classList.toggle("hidden", !delivery);
  $("address").required = delivery;
});

$("orderForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return toast("Please log in first.");

  const file = $("documentFile").files[0];
  if (!file || file.type !== "application/pdf" || file.size > 20 * 1024 * 1024) {
    return toast("Upload one PDF file up to 20 MB.");
  }

  const path = `${currentUser.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const { error: uploadError } = await db.storage.from("print-orders").upload(path, file, {
    contentType: "application/pdf",
    upsert: false
  });

  if (uploadError) return toast(`File upload failed: ${uploadError.message}`);

  const { error } = await db.from("print_orders").insert({
    customer_id: currentUser.id,
    service: $("service").value,
    copies: Number($("copies").value),
    file_path: path,
    delivery_type: $("deliveryType").value,
    address: $("deliveryType").value === "Door delivery" ? $("address").value.trim() : null,
    instructions: $("instructions").value.trim() || null
  });

  if (error) {
    await db.storage.from("print-orders").remove([path]);
    return toast(`Order could not be saved: ${error.message}`);
  }

  $("orderForm").reset();
  $("addressLabel").classList.add("hidden");
  await Promise.all([loadMyOrders(), refreshAccount()]);
  toast("Print order received. The shop will confirm price and delivery.");
});

async function loadMyOrders() {
  if (!currentUser) return;
  const { data, error } = await db.from("print_orders")
    .select("id,service,copies,delivery_type,status,created_at")
    .eq("customer_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) return setText("ordersList", error.message);
  $("ordersList").innerHTML = data.length
    ? data.map((o) => `
        <div class="order-row">
          <div>
            <b>${safeText(o.service)} · ${o.copies} copies</b><br>
            <small>${new Date(o.created_at).toLocaleString()} · ${safeText(o.delivery_type)}</small>
          </div>
          <span class="status">${safeText(o.status)}</span>
        </div>
      `).join("")
    : '<div class="empty">No print orders yet.</div>';
}

async function loadMyTransactions() {
  if (!currentUser) return;
  const { data, error } = await db.from("loyalty_transactions")
    .select("id,points,purchase_amount,receipt_reference,description,created_at")
    .eq("customer_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return setText("transactionsList", error.message);
  $("transactionsList").innerHTML = data.length
    ? data.map((t) => `
        <div class="order-row">
          <div>
            <b>+${t.points} points · ₹${Number(t.purchase_amount).toFixed(2)}</b><br>
            <small>${new Date(t.created_at).toLocaleString()} · Ref: ${safeText(t.receipt_reference)}</small>
          </div>
        </div>
      `).join("")
    : '<div class="empty">Your points transactions will appear here.</div>';
}

function makeShopQR() {
  $("shopQr").replaceChildren();
  new QRCode($("shopQr"), { text: window.location.href.split("#")[0], width: 145, height: 145 });
}

$("printQrBtn").addEventListener("click", () => window.print());

let scannedCustomerId = null;
function setScannedCustomer(id) {
  scannedCustomerId = id.trim();
  setText("scanResult", `Scanned customer ID: ${scannedCustomerId}`);
  $("customerQrInput").value = scannedCustomerId;
  if (scanner) scanner.stop().catch(() => {});
}

$("scanQrBtn").addEventListener("click", async () => {
  if (scanner) {
    await scanner.stop().catch(() => {});
    scanner = null;
    $("qrReader").classList.add("hidden");
    return;
  }

  $("qrReader").classList.remove("hidden");
  scanner = new Html5Qrcode("qrReader");

  try {
    await scanner.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 220, height: 220 } },
      setScannedCustomer,
      () => {}
    );
  } catch (e) {
    scanner = null;
    $("qrReader").classList.add("hidden");
    toast(`Camera unavailable: ${e}. Paste the customer ID or allow camera access.`);
  }
});

$("addPointsBtn").addEventListener("click", async () => {
  const customerId = $("customerQrInput").value.trim();
  const amount = Number($("purchaseAmount").value);
  const reference = $("receiptReference").value.trim();

  if (!/^[0-9a-f-]{36}$/i.test(customerId) || !Number.isFinite(amount) || amount <= 0 || !reference) {
    return setText("adminMessage", "Scan/paste a valid customer QR ID, purchase amount, and unique receipt reference.");
  }

  $("addPointsBtn").disabled = true;
  const { data, error } = await db.rpc("admin_add_points", {
    p_customer_id: customerId,
    p_amount: amount,
    p_receipt_reference: reference
  });
  $("addPointsBtn").disabled = false;

  if (error) return setText("adminMessage", error.message);

  setText("adminMessage", `${data.points_added} points added. New balance: ${data.new_balance}.`);
  $("purchaseAmount").value = "";
  $("receiptReference").value = "";
  await Promise.all([refreshAccount(), loadAdminOverview()]);
  toast("Points transaction saved.");
});

async function loadAdminOverview() {
  const [{ count: customers }, { data: issued, error }] = await Promise.all([
    db.from("profiles").select("id", { count: "exact", head: true }),
    db.from("loyalty_transactions").select("points")
  ]);

  setText("adminCustomerCount", customers ?? "—");
  if (error) {
    setText("adminPointsIssued", "—");
  } else {
    setText("adminPointsIssued", issued.reduce((sum, row) => sum + row.points, 0));
  }

  makeShopQR();
}

async function searchCustomers() {
  const term = $("customerSearch").value.trim();
  let query = db.from("profiles")
    .select("id,full_name,phone,points,customer_number,created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (term) {
    query = query.or(`full_name.ilike.%${term}%,phone.ilike.%${term}%,customer_number.ilike.%${term}%`);
  }

  const { data, error } = await query;
  if (error) return setText("customersList", error.message);

  $("customersList").innerHTML = data.length
    ? data.map((c) => `
        <div class="order-row">
          <div>
            <b>${safeText(c.full_name)}</b> · ${safeText(c.phone)}<br>
            <small>ID ${safeText(c.customer_number || c.id)} · ${c.points} points</small>
          </div>
          <div class="customer-actions">
            <button class="btn secondary" data-customer="${safeText(c.id)}" type="button">Use QR ID</button>
            <button class="btn secondary" data-history="${safeText(c.id)}" type="button">History</button>
          </div>
        </div>
      `).join("")
    : '<div class="empty">No customers found.</div>';

  $("customersList").querySelectorAll("[data-customer]").forEach((button) => {
    button.addEventListener("click", () => {
      $("customerQrInput").value = button.dataset.customer;
      window.scrollTo({ top: $("customerQrInput").getBoundingClientRect().top + window.scrollY - 120, behavior: "smooth" });
    });
  });

  $("customersList").querySelectorAll("[data-history]").forEach((button) => {
    button.addEventListener("click", () => loadCustomerTransactions(button.dataset.history));
  });
}

async function loadCustomerTransactions(customerId) {
  const { data, error } = await db.from("loyalty_transactions")
    .select("points,purchase_amount,receipt_reference,description,created_at")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) return setText("adminTransactionsList", error.message);
  $("adminTransactionsList").innerHTML = data.length
    ? data.map((t) => `
        <div class="order-row">
          <div>
            <b>+${t.points} points · ₹${Number(t.purchase_amount).toFixed(2)}</b><br>
            <small>${new Date(t.created_at).toLocaleString()} · Ref: ${safeText(t.receipt_reference)}</small>
          </div>
        </div>
      `).join("")
    : '<div class="empty">No points transactions for this customer.</div>';
}

$("searchCustomersBtn").addEventListener("click", searchCustomers);
$("customerSearch").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    searchCustomers();
  }
});

async function loadAdminOrders() {
  const { data, error } = await db.from("print_orders")
    .select("id,service,copies,delivery_type,address,instructions,status,file_path,created_at,profiles(full_name,phone)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return setText("adminOrders", error.message);
  if (!data.length) {
    $("adminOrders").innerHTML = '<div class="empty">No orders yet.</div>';
    return;
  }

  $("adminOrders").innerHTML = data.map((o) => `
    <div class="admin-order">
      <div class="order-row">
        <div>
          <b>${safeText(o.service)} · ${o.copies} copies</b><br>
          <small>${safeText(o.profiles?.full_name)} · ${safeText(o.profiles?.phone)} · ${new Date(o.created_at).toLocaleString()}</small><br>
          <small>${safeText(o.delivery_type)}${o.address ? ` · ${safeText(o.address)}` : ""}</small><br>
          <small>${safeText(o.instructions)}</small>
        </div>
        <div class="admin-order-actions">
          <button class="btn secondary" data-file="${safeText(o.file_path)}" type="button">Get PDF</button>
          <select data-status="${safeText(o.id)}">
            <option ${o.status === "Received" ? "selected" : ""}>Received</option>
            <option ${o.status === "In progress" ? "selected" : ""}>In progress</option>
            <option ${o.status === "Ready" ? "selected" : ""}>Ready</option>
            <option ${o.status === "Completed" ? "selected" : ""}>Completed</option>
            <option ${o.status === "Cancelled" ? "selected" : ""}>Cancelled</option>
          </select>
        </div>
      </div>
    </div>
  `).join("");

  $("adminOrders").querySelectorAll("[data-file]").forEach((button) => {
    button.addEventListener("click", async () => {
      const { data: signed, error: e } = await db.storage.from("print-orders").createSignedUrl(button.dataset.file, 300);
      if (e) return toast(e.message);
      window.open(signed.signedUrl, "_blank", "noopener");
    });
  });

  $("adminOrders").querySelectorAll("[data-status]").forEach((select) => {
    select.addEventListener("change", async () => {
      const { error: e } = await db.from("print_orders").update({ status: select.value }).eq("id", select.dataset.status);
      toast(e ? e.message : "Order status updated.");
    });
  });
}

$("refreshOrdersBtn").addEventListener("click", loadAdminOrders);
$("adminLoginBtn").dataset.originalText = "Admin login";
$("registerBtn").dataset.originalText = "Create account";
$("loginBtn").dataset.originalText = "Login";

if (!db) {
  toast("Supabase library failed to load.");
  signedOut();
} else {
  db.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user ?? null;
    setTimeout(refreshAccount, 0);
  });
  refreshAccount();
}
