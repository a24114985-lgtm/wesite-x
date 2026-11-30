/* Flavor Street — app.js | Complete logic: menu, cart, WhatsApp, reviews, admin + Supabase */
const CFG = window.FLAVOR_CONFIG || {};
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n) => (CFG.currency || "Rs. ") + Number(n || 0).toLocaleString("en-PK");
const isSupabaseConfigured = () => CFG.supabaseUrl && CFG.supabaseAnonKey && !String(CFG.supabaseUrl).includes("YOUR_PROJECT") && !String(CFG.supabaseAnonKey).includes("YOUR_");
let supabaseClient = null;
if (isSupabaseConfigured() && window.supabase) {
  try { supabaseClient = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey); } catch (e) { supabaseClient = null; }
}
function showToast(msg) { const t = $("toast"); if (!t) return; t.textContent = msg; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 3200); }
function safeImg(url, fallback) {
  const u = String(url || "").trim();
  if (!u || !u.startsWith("http")) return fallback || "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80";
  return u;
}
function youTubeEmbed(url) {
  const u = String(url || "");
  const m = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{6,})/);
  return m ? "https://www.youtube.com/embed/" + m[1] : null;
}

/* ---------- STATE ---------- */
let categories = [];
let menuItems = [];
let deals = [];
let updates = [];
let reviews = [];
let allReviewsAdmin = [];
let menuCardImage = CFG.menuCardImage || "";
let settings = {
  whatsapp: CFG.whatsappNumber || "", address: CFG.address || "", mapsLink: CFG.mapsLink || "",
  radius_km: CFG.deliveryRadiusKm || 8, min_order: CFG.minOrder || 500, max_order: CFG.maxOrder || 15000,
  delivery_fee: CFG.deliveryFee || 150, free_above: CFG.freeDeliveryAbove || 3000,
  hero_image: CFG.heroBackgroundImage || "", hours: CFG.hours || {}
};
let cart = {}; // id -> qty
let activeCategory = "All";
let searchQuery = "";
let sortBy = "featured";
let orderType = "delivery";
let reviewFilter = "pending";
let currentUser = null;
let isOwner = false;

const DAY_NAMES = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };
const DAY_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/* ---------- DEMO DATA (Supabase connect honay tak site khali nahi lagegi) ---------- */
function loadDemoData() {
  categories = [
    { id: "c1", title: "Burgers" }, { id: "c2", title: "BBQ & Grill" },
    { id: "c3", title: "Pizza" }, { id: "c4", title: "Bakery & Desserts" },
    { id: "c5", title: "Shakes & Drinks" }
  ];
  menuItems = [
    { id: "m1", title: "Zinger Burger", category_name: "Burgers", price: 550, description: "Crispy zinger, cheese, jalapeno mayo — garam aur crunchy.", image_url: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80", is_active: true, sort_order: 1 },
    { id: "m2", title: "Beef Smash Burger", category_name: "Burgers", price: 680, description: "Double smash patty, cheddar, caramelised onion.", image_url: "https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=800&q=80", is_active: true, sort_order: 2 },
    { id: "m3", title: "Malai Boti Roll", category_name: "BBQ & Grill", price: 420, description: "Creamy malai boti, chutney, soft paratha roll.", image_url: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=800&q=80", is_active: true, sort_order: 3 },
    { id: "m4", title: "Chicken Tikka Platter", category_name: "BBQ & Grill", price: 1250, description: "Tikka, seekh kabab, chutney aur naan — full family platter.", image_url: "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=80", is_active: true, sort_order: 4 },
    { id: "m5", title: "Chicken Fajita Pizza (13\")", category_name: "Pizza", price: 1450, description: "Fajita chicken, capsicum, mozzarella, secret sauce.", image_url: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80", is_active: true, sort_order: 5 },
    { id: "m6", title: "Cheese Burst Pizza (13\")", category_name: "Pizza", price: 1350, description: "Double cheese, oregano, fresh tomato.", image_url: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80", is_active: true, sort_order: 6 },
    { id: "m7", title: "Chocolate Fudge Cake", category_name: "Bakery & Desserts", price: 380, description: "Soft sponge, thick fudge, chocolate drizzle.", image_url: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80", is_active: true, sort_order: 7 },
    { id: "m8", title: "Lotus Cheesecake Slice", category_name: "Bakery & Desserts", price: 520, description: "Creamy cheesecake, Lotus crunch.", image_url: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=800&q=80", is_active: true, sort_order: 8 },
    { id: "m9", title: "Oreo Shake", category_name: "Shakes & Drinks", price: 450, description: "Thick Oreo shake, cream topping.", image_url: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=80", is_active: true, sort_order: 9 },
    { id: "m10", title: "Mango Tango Shake", category_name: "Shakes & Drinks", price: 480, description: "Fresh mango, vanilla scoop, chilled.", image_url: "https://images.unsplash.com/photo-1623065422902-30a2d299bbe4?auto=format&fit=crop&w=800&q=80", is_active: true, sort_order: 10 }
  ];
  deals = [
    { id: "d1", title: "Family Deal — 2 Burgers + 2 Shakes", price: 1499, description: "2x Zinger + 2x Oreo Shake + Fries. Family ke liye best.", image_url: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80", is_active: true },
    { id: "d2", title: "BBQ Night Platter", price: 2499, description: "Tikka + Malai Boti + Seekh + 2 Naan + 2 Cold Drinks.", image_url: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80", is_active: true },
    { id: "d3", title: "Pizza + Cake Combo", price: 1699, description: "13\" Fajita Pizza + Fudge Cake Slice + 1.5L Drink.", image_url: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80", is_active: true }
  ];
  updates = [
    { id: "u1", title: "New: Malai Boti Roll!", description: "Ab Flavor Street par creamy Malai Boti Roll — sirf Rs. 420 me. Aaj hi try karo.", image_url: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=800&q=80", video_url: "", is_active: true },
    { id: "u2", title: "Weekend Offer: Free Delivery Rs. 3000+", description: "Is weekend Rs. 3000+ ke order par delivery FREE hai.", image_url: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80", video_url: "", is_active: true },
    { id: "u3", title: "Fresh Bakery — Roz Subah 12 Baje", description: "Cake, pastry aur fresh buns roz fresh bantay hain.", image_url: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80", video_url: "", is_active: true }
  ];
  reviews = [
    { id: "r1", author_name: "Ayesha K.", rating: 5, description: "Zinger itna crispy tha ke maza aa gaya. Delivery bhi 30 min me aa gayi.", status: "approved" },
    { id: "r2", author_name: "Bilal Ahmed", rating: 5, description: "BBQ platter best hai Gojra me. Family deal worth it hai.", status: "approved" },
    { id: "r3", author_name: "Fatima S.", rating: 4, description: "Cake fresh tha, packaging bhi achi thi. Dobara order karungi.", status: "approved" }
  ];
  allReviewsAdmin = [...reviews, { id: "r4", author_name: "Test User", rating: 5, description: "Ye pending review hai — owner approve karega to site par dikhega.", status: "pending" }];
}

/* ---------- SUPABASE LOAD ---------- */
async function fetchFromSupabase() {
  if (!supabaseClient) { loadDemoData(); return; }
  try {
    const { data, error } = await supabaseClient.from("content").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    if (!data || data.length === 0) { loadDemoData(); return; }
    const byKind = (k) => data.filter((r) => r.kind === k);
    const cats = byKind("category");
    if (cats.length) categories = cats.map((c) => ({ id: c.id, title: c.title || "Category" }));
    const items = byKind("menu_item");
    if (items.length) menuItems = items.map((m) => ({ id: m.id, title: m.title, description: m.description, price: Number(m.price || 0), image_url: m.image_url, category_name: m.category_name, is_active: m.is_active !== false, sort_order: m.sort_order || 0 }));
    const ds = byKind("deal");
    if (ds.length) deals = ds.map((d) => ({ id: d.id, title: d.title, description: d.description, price: Number(d.price || 0), image_url: d.image_url, is_active: d.is_active !== false }));
    const mc = byKind("menu_card")[0];
    if (mc && mc.image_url) menuCardImage = mc.image_url;
    const ups = byKind("update");
    if (ups.length) updates = ups.map((u) => ({ id: u.id, title: u.title, description: u.description, image_url: u.image_url, video_url: u.video_url, is_active: u.is_active !== false }));
    const revs = byKind("review");
    if (revs.length) { reviews = revs.filter((r) => r.status === "approved").map((r) => ({ id: r.id, author_name: r.author_name, rating: r.rating, description: r.description, status: r.status })); }
    const st = byKind("settings")[0];
    if (st && st.data) {
      const d = st.data || {};
      settings = {
        whatsapp: d.whatsapp || settings.whatsapp, address: d.address || settings.address, mapsLink: d.maps_link || settings.mapsLink,
        radius_km: d.radius_km || settings.radius_km, min_order: d.min_order ?? settings.min_order, max_order: d.max_order ?? settings.max_order,
        delivery_fee: d.delivery_fee ?? settings.delivery_fee, free_above: d.free_above ?? settings.free_above,
        hero_image: d.hero_image || settings.hero_image, hours: d.hours || settings.hours, settings_id: st.id
      };
    }
    // Admin ke liye pending reviews alag se (agar owner hai to sab dikhengi, warna public wali hi)
    if (isOwner) {
      const { data: allRev } = await supabaseClient.from("content").select("*").eq("kind", "review").order("created_at", { ascending: false });
      if (allRev) allReviewsAdmin = allRev.map((r) => ({ id: r.id, author_name: r.author_name, rating: r.rating, description: r.description, status: r.status }));
    } else { allReviewsAdmin = [...reviews]; }
  } catch (e) { console.warn("Supabase load failed, demo data use ho raha hai:", e); loadDemoData(); }
}

async function dbInsert(payload) {
  if (!supabaseClient) return { data: [{ id: "local-" + Date.now() }], error: null };
  return await supabaseClient.from("content").insert(payload).select().single();
}
async function dbUpdate(id, patch) {
  if (!supabaseClient) return { error: null };
  return await supabaseClient.from("content").update(patch).eq("id", id);
}
async function dbDelete(id) {
  if (!supabaseClient) return { error: null };
  return await supabaseClient.from("content").delete().eq("id", id);
}

/* ---------- INIT ---------- */
document.addEventListener("DOMContentLoaded", init);
async function init() {
  $("year").textContent = new Date().getFullYear();
  // Favicon (agar diya ho to, warna koi error nahi)
  try {
    if (CFG.faviconUrl) { const l = document.createElement("link"); l.rel = "icon"; l.href = CFG.faviconUrl; document.head.appendChild(l); }
    else if (CFG.logoUrl) { const l = document.createElement("link"); l.rel = "icon"; l.href = CFG.logoUrl; document.head.appendChild(l); }
  } catch (e) {}
  $("logoName").textContent = CFG.businessName || "Flavor Street";
  document.title = (CFG.businessName || "Flavor Street") + " — Street Food, Premium Taste";
  if (CFG.heroTitle) $("heroTitle").textContent = CFG.heroTitle;
  if (CFG.heroTitleGold) $("heroTitleGold").textContent = CFG.heroTitleGold;
  if (CFG.heroSubtitle) $("heroSubtitle").textContent = CFG.heroSubtitle;
  if (CFG.heroBadge) $("heroBadge").textContent = CFG.heroBadge;
  $("burgerBtn").addEventListener("click", () => $("mobileNav").classList.toggle("open"));
  document.querySelectorAll("#mobileNav a").forEach((a) => a.addEventListener("click", () => $("mobileNav").classList.remove("open")));
  await checkSession();
  await fetchFromSupabase();
  applySettingsToUI();
  renderAll();
  renderAdminLists();
}

function applySettingsToUI() {
  const hero = $("heroBg");
  if (hero) hero.style.backgroundImage = "url('" + safeImg(settings.hero_image) + "')";
  $("topbarWhats").href = "https://wa.me/" + settings.whatsapp + "?text=" + encodeURIComponent("Assalam-o-Alaikum Flavor Street! Mujhe order karna hai.");
  $("locAddress").textContent = settings.address;
  $("footerAddress").textContent = settings.address;
  $("locMapsBtn").href = settings.mapsLink || "#";
  $("footerWhats").href = "https://wa.me/" + settings.whatsapp + "?text=" + encodeURIComponent("Assalam-o-Alaikum Flavor Street! Mujhe order karna hai.");
  $("footerMaps").href = settings.mapsLink || "#";
  $("menuCardWhats").href = "https://wa.me/" + settings.whatsapp + "?text=" + encodeURIComponent("Mujhe Menu Card chahiye — Flavor Street");
  $("statRadius").textContent = settings.radius_km + " km";
  $("statItems").textContent = menuItems.filter((m) => m.is_active).length + "+";
  $("billFreeInfo").textContent = money(settings.free_above);
  const todayKey = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date().getDay()];
  const today = (settings.hours || {})[todayKey];
  if (today && !today.closed) $("topbarHours").textContent = "Open Today • " + formatTime(today.open) + " – " + formatTime(today.close);
  else $("topbarHours").textContent = "Aaj Closed Hai";
  renderHours();
  renderDeliveryRules();
}
function formatTime(t) {
  if (!t) return "";
  const [h, m] = String(t).split(":").map(Number);
  const ap = h >= 12 ? "PM" : "AM"; const hh = h % 12 || 12;
  return hh + ":" + String(m).padStart(2, "0") + " " + ap;
}
function renderHours() {
  const tbl = $("hoursTable"); if (!tbl) return;
  const todayKey = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date().getDay()];
  tbl.innerHTML = DAY_ORDER.map((d) => {
    const h = (settings.hours || {})[d] || { open: "12:00", close: "23:00", closed: false };
    const val = h.closed ? "Closed" : formatTime(h.open) + " – " + formatTime(h.close);
    return "<tr class='" + (d === todayKey ? "today" : "") + "'><td>" + DAY_NAMES[d] + "</td><td style='text-align:right'>" + val + "</td></tr>";
  }).join("");
  const now = new Date(); const mins = now.getHours() * 60 + now.getMinutes();
  const th = (settings.hours || {})[todayKey];
  const statusEl = $("openStatus");
  if (th && !th.closed) {
    const o = Number(String(th.open).split(":")[0]) * 60 + Number(String(th.open).split(":")[1] || 0);
    const c = Number(String(th.close).split(":")[0]) * 60 + Number(String(th.close).split(":")[1] || 0);
    const open = mins >= o && mins <= c;
    statusEl.textContent = open ? "● Abhi OPEN Hai — Order Kar Saktay Ho" : "● Abhi CLOSED Hai — " + formatTime(th.open) + " par khulega";
    statusEl.className = "open-status " + (open ? "open" : "closed");
    $("footerHours").textContent = "Open Daily • " + formatTime(th.open) + " – " + formatTime(th.close);
  } else { statusEl.textContent = "● Aaj CLOSED Hai"; statusEl.className = "open-status closed"; }
}
function renderDeliveryRules() {
  $("deliveryRules").innerHTML =
    "<li><b>Delivery area:</b> " + esc(settings.radius_km) + " km radius (Gojra city + qareebi areas).</li>" +
    "<li><b>Minimum order:</b> " + money(settings.min_order) + " &nbsp;•&nbsp; <b>Maximum order:</b> " + money(settings.max_order) + "</li>" +
    "<li><b>Delivery fee:</b> " + money(settings.delivery_fee) + " — <b>" + money(settings.free_above) + "+ par FREE</b>.</li>" +
    "<li><b>Delivery time:</b> 30–45 minute (rush me thora zyada lag sakta hai).</li>" +
    "<li><b>Payment:</b> Cash on Delivery, JazzCash / Easypaisa — WhatsApp par confirm karo.</li>";
}

/* ---------- RENDER: MENU / DEALS / UPDATES / REVIEWS ---------- */
function renderAll() { renderCategories(); renderMenu(); renderDeals(); renderMenuCard(); renderUpdates(); renderReviews(); renderCart(); }
function renderCategories() {
  const wrap = $("categoryChips");
  const all = ["All", ...categories.map((c) => c.title)];
  wrap.innerHTML = all.map((c) => "<button class='chip " + (c === activeCategory ? "active" : "") + "' onclick=\"setCategory('" + esc(c) + "')\">" + esc(c) + "</button>").join("");
  $("mCategory").innerHTML = categories.map((c) => "<option value='" + esc(c.title) + "'>" + esc(c.title) + "</option>").join("");
}
function setCategory(c) { activeCategory = c; renderCategories(); renderMenu(); }
function onMenuSearch(v) { searchQuery = (v || "").toLowerCase().trim(); renderMenu(); }
function onSortChange(v) { sortBy = v; renderMenu(); }
function getFilteredMenu() {
  let list = menuItems.filter((m) => m.is_active !== false);
  if (activeCategory !== "All") list = list.filter((m) => m.category_name === activeCategory);
  if (searchQuery) list = list.filter((m) => (m.title + " " + m.description + " " + m.category_name).toLowerCase().includes(searchQuery));
  if (sortBy === "price-low") list = [...list].sort((a, b) => a.price - b.price);
  else if (sortBy === "price-high") list = [...list].sort((a, b) => b.price - a.price);
  else if (sortBy === "name") list = [...list].sort((a, b) => String(a.title).localeCompare(String(b.title)));
  else list = [...list].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  return list;
}
function renderMenu() {
  const list = getFilteredMenu();
  const grid = $("menuGrid");
  $("menuEmpty").style.display = list.length ? "none" : "block";
  grid.innerHTML = list.map((m) => {
    const q = cart[m.id] || 0;
    return "<article class='food-card'>" +
      "<div class='food-img'><img src='" + esc(safeImg(m.image_url)) + "' alt='" + esc(m.title) + "' loading='lazy' onerror=\"this.src='https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80'\"></div>" +
      "<div class='food-body'><span class='cat-tag'>" + esc(m.category_name || "") + "</span><div class='food-top'><b>" + esc(m.title) + "</b><span class='price'>" + money(m.price) + "</span></div>" +
      "<p>" + esc(m.description || "") + "</p>" +
      "<div class='qty-row'><div class='qty'>" + (q ? "<button onclick=\"changeQty('" + m.id + "',-1)\">−</button><b>" + q + "</b><button onclick=\"changeQty('" + m.id + "',1)\">+</button>" : "<span class='muted' style='font-size:12px'>Qty: 0</span>") + "</div>" +
      "<button class='add-btn' onclick=\"addToCart('" + m.id + "')\">" + (q ? "+ Add More" : "+ Add") + "</button></div></div></article>";
  }).join("");
}
function renderDeals() {
  const list = deals.filter((d) => d.is_active !== false);
  $("dealsEmpty").style.display = list.length ? "none" : "block";
  $("dealsGrid").innerHTML = list.map((d) =>
    "<article class='food-card'><div class='food-img'><img src='" + esc(safeImg(d.image_url)) + "' alt='" + esc(d.title) + "' loading='lazy' onerror=\"this.src='https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80'\"></div>" +
    "<div class='food-body'><span class='deal-badge'>🔥 DEAL</span><div class='food-top'><b>" + esc(d.title) + "</b><span class='price'>" + money(d.price) + "</span></div><p>" + esc(d.description || "") + "</p>" +
    "<button class='btn btn-gold w-full' style='margin-top:8px' onclick=\"addDealToCart('" + d.id + "')\">Deal Add Karo →</button></div></article>"
  ).join("");
}
function renderMenuCard() {
  const img = $("menuCardImg");
  if (menuCardImage) { img.src = safeImg(menuCardImage); img.style.display = "block"; $("menuCardFallback").style.display = "none"; }
  else { img.style.display = "none"; $("menuCardFallback").style.display = "flex"; }
}
function openMenuCard() { if (menuCardImage) window.open(safeImg(menuCardImage), "_blank"); else showToast("Menu Card abhi set nahi hai."); }
function renderUpdates() {
  const list = updates.filter((u) => u.is_active !== false);
  $("updatesEmpty").style.display = list.length ? "none" : "block";
  $("updatesGrid").innerHTML = list.map((u) => {
    let media = "";
    const yt = u.video_url ? youTubeEmbed(u.video_url) : null;
    if (yt) media = "<iframe src='" + yt + "' style='width:100%;height:200px;border:0' allowfullscreen></iframe>";
    else if (u.video_url && u.video_url.includes(".mp4")) media = "<video src='" + esc(u.video_url) + "' controls style='width:100%;height:200px;object-fit:cover;background:#000'></video>";
    else if (u.image_url) media = "<img src='" + esc(safeImg(u.image_url)) + "' alt='" + esc(u.title) + "' loading='lazy'>";
    return "<article class='update-card'>" + media + "<div><b>" + esc(u.title) + "</b><p>" + esc(u.description || "") + "</p></div></article>";
  }).join("");
}
function renderReviews() {
  const list = reviews.filter((r) => r.status === "approved");
  $("reviewsEmpty").style.display = list.length ? "none" : "block";
  $("reviewsGrid").innerHTML = list.map((r) =>
    "<div class='review-card'><span class='stars'>" + "★".repeat(Number(r.rating || 5)) + "☆".repeat(5 - Number(r.rating || 5)) + "</span><b>" + esc(r.author_name || "Customer") + "</b><p>" + esc(r.description || "") + "</p></div>"
  ).join("");
}

/* ---------- CART & ORDER ---------- */
function addToCart(id) { cart[id] = (cart[id] || 0) + 1; renderMenu(); renderCart(); showToast("Item add ho gaya 🛒"); }
function addDealToCart(id) {
  const d = deals.find((x) => x.id === id); if (!d) return;
  cart["deal-" + id] = (cart["deal-" + id] || 0) + 1;
  // Deal ko cart me alag entry ke tor par rakho
  cartDealCache["deal-" + id] = d;
  renderCart(); showToast("Deal add ho gayi 🔥"); scrollToOrder();
}
const cartDealCache = {};
function changeQty(id, delta) {
  if (id.startsWith("deal-")) { cart[id] = Math.max(0, (cart[id] || 0) + delta); if (!cart[id]) delete cart[id]; }
  else { cart[id] = Math.max(0, (cart[id] || 0) + delta); if (!cart[id]) delete cart[id]; }
  renderMenu(); renderCart();
}
function clearCart() { cart = {}; renderMenu(); renderCart(); }
function setOrderType(t) { orderType = t; $("typeDelivery").classList.toggle("active", t === "delivery"); $("typePickup").classList.toggle("active", t === "pickup"); renderCart(); }
function cartEntries() {
  const out = [];
  for (const id of Object.keys(cart)) {
    if (id.startsWith("deal-")) { const d = cartDealCache[id] || deals.find((x) => "deal-" + x.id === id); if (d) out.push({ id, title: d.title, price: Number(d.price || 0), qty: cart[id], image_url: d.image_url, isDeal: true }); }
    else { const m = menuItems.find((x) => x.id === id); if (m) out.push({ id, title: m.title, price: Number(m.price || 0), qty: cart[id], image_url: m.image_url }); }
  }
  return out;
}
function cartTotals() {
  const subtotal = cartEntries().reduce((s, e) => s + e.price * e.qty, 0);
  let delivery = 0;
  if (orderType === "delivery" && subtotal > 0) delivery = subtotal >= Number(settings.free_above || 0) ? 0 : Number(settings.delivery_fee || 0);
  return { subtotal, delivery, total: subtotal + delivery };
}
function renderCart() {
  const entries = cartEntries();
  const count = entries.reduce((s, e) => s + e.qty, 0);
  $("cartCount").textContent = count;
  $("cartEmpty").style.display = entries.length ? "none" : "block";
  $("cartList").innerHTML = entries.map((e) =>
    "<div class='cart-item'><img src='" + esc(safeImg(e.image_url)) + "' alt=''><div class='cart-item-info'><b>" + esc(e.title) + "</b><br><small>" + money(e.price) + " × " + e.qty + " = <b style='color:var(--gold2)'>" + money(e.price * e.qty) + "</b></small></div>" +
    "<div class='qty'><button onclick=\"changeQty('" + e.id + "',-1)\">−</button><b>" + e.qty + "</b><button onclick=\"changeQty('" + e.id + "',1)\">+</button></div></div>"
  ).join("");
  const t = cartTotals();
  $("billSubtotal").textContent = money(t.subtotal);
  $("billDelivery").textContent = t.subtotal === 0 ? money(0) : (t.delivery === 0 ? "FREE" : money(t.delivery));
  $("billTotal").textContent = money(t.total);
  const note = $("billNote");
  if (t.subtotal === 0) note.textContent = "Minimum order " + money(settings.min_order) + " hai.";
  else if (t.subtotal < Number(settings.min_order)) note.textContent = "⚠️ Minimum order " + money(settings.min_order) + " hai — abhi " + money(t.subtotal) + " hai, " + money(Number(settings.min_order) - t.subtotal) + " aur add karo.";
  else if (t.subtotal > Number(settings.max_order)) note.textContent = "⚠️ Maximum order " + money(settings.max_order) + " hai — thora kam karo.";
  else note.textContent = "✅ Order ready hai! WhatsApp par bhejo.";
  note.style.background = (t.subtotal >= Number(settings.min_order) && t.subtotal <= Number(settings.max_order) && t.subtotal > 0) ? "#e6f9ee" : "#fff7e0";
  note.style.color = "#1a2a1a";
}
function scrollToOrder() { document.getElementById("order").scrollIntoView({ behavior: "smooth" }); }
function buildOrderText() {
  const entries = cartEntries();
  const t = cartTotals();
  const name = $("custName").value.trim() || "—";
  const phone = $("custPhone").value.trim() || "—";
  const addr = $("custAddress").value.trim() || "—";
  const note = $("custNote").value.trim();
  let lines = ["Assalam-o-Alaikum Flavor Street! Mujhe order karna hai.", "", "*ORDER:*"];
  entries.forEach((e, i) => lines.push((i + 1) + ". " + e.title + " x " + e.qty + " = " + money(e.price * e.qty)));
  lines.push("", "Items Total: " + money(t.subtotal));
  lines.push("Delivery (" + (orderType === "delivery" ? "Delivery" : "Pickup") + "): " + (t.delivery === 0 ? "FREE" : money(t.delivery)));
  lines.push("*Total: " + money(t.total) + "*");
  lines.push("", "*Name:* " + name, "*Phone:* " + phone);
  if (orderType === "delivery") lines.push("*Address:* " + addr);
  if (note) lines.push("*Note:* " + note);
  lines.push("", "Please confirm my order. Shukriya!");
  return lines.join("\n");
}
function sendWhatsAppOrder() {
  const t = cartTotals();
  if (t.subtotal === 0) { showToast("Pehle Menu se koi item add karo."); scrollToOrder(); return; }
  if (t.subtotal < Number(settings.min_order)) { showToast("Minimum order " + money(settings.min_order) + " hai."); return; }
  if (t.subtotal > Number(settings.max_order)) { showToast("Maximum order " + money(settings.max_order) + " hai."); return; }
  if (!$("custName").value.trim()) { showToast("Apna naam likho."); $("custName").focus(); return; }
  if (orderType === "delivery" && !$("custAddress").value.trim()) { showToast("Delivery address likho."); $("custAddress").focus(); return; }
  window.open("https://wa.me/" + settings.whatsapp + "?text=" + encodeURIComponent(buildOrderText()), "_blank");
}
function copyOrderText() {
  const txt = buildOrderText();
  if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => showToast("Order text copy ho gaya 📋"));
  else { const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); showToast("Order text copy ho gaya 📋"); }
}

/* ---------- REVIEW SUBMIT ---------- */
async function submitReview(e) {
  e.preventDefault();
  const name = $("revName").value.trim();
  const rating = Number($("revRating").value);
  const text = $("revText").value.trim();
  if (!name || !text) return;
  $("revBtn").disabled = true; $("revBtn").textContent = "Bhej rahe hain...";
  try {
    if (supabaseClient) {
      const { error } = await supabaseClient.from("content").insert({ kind: "review", author_name: name, rating, description: text, status: "pending", is_active: true });
      if (error) throw error;
    } else {
      allReviewsAdmin.unshift({ id: "local-" + Date.now(), author_name: name, rating, description: text, status: "pending" });
    }
    showToast("Shukriya! Review pending me gaya — approve honay ke baad dikhega.");
    $("reviewForm").reset();
    if (isOwner) renderAdminLists();
  } catch (err) { console.warn(err); showToast("Review nahi bheja gaya. Dobara try karo."); }
  $("revBtn").disabled = false; $("revBtn").textContent = "Review Bhejo (Pending)";
}

/* ---------- ADMIN: LOGIN / SESSION ---------- */
function openAdminLogin() { $("loginModal").style.display = "grid"; }
function closeAdminLogin() { $("loginModal").style.display = "none"; }
function viewSite() { $("adminPanel").style.display = "none"; window.scrollTo({ top: 0, behavior: "smooth" }); }
async function checkSession() {
  if (!supabaseClient) { currentUser = null; isOwner = false; return; }
  try {
    const { data } = await supabaseClient.auth.getSession();
    currentUser = data?.session?.user || null;
    if (currentUser) {
      const { data: owner } = await supabaseClient.from("admin_owners").select("*").eq("user_id", currentUser.id).maybeSingle();
      isOwner = !!owner;
      if (isOwner) { $("adminUserEmail").textContent = currentUser.email || "Owner"; }
    }
  } catch (e) { currentUser = null; isOwner = false; }
}
async function adminLogin(e) {
  e.preventDefault();
  const email = $("adminEmail").value.trim();
  const pass = $("adminPass").value;
  $("loginBtn").disabled = true; $("loginBtn").textContent = "Logging in...";
  $("loginError").style.display = "none";
  try {
    if (!supabaseClient) {
      // Demo mode: Supabase connect nahi hai to local admin preview
      if (email && pass) { currentUser = { email }; isOwner = true; openAdminPanel(); closeAdminLogin(); showToast("Demo Admin Mode — Supabase connect karo for real save."); }
      else throw new Error("Email + password likho.");
      return;
    }
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password: pass });
    if (error) throw error;
    currentUser = data.user;
    const { data: owner, error: oErr } = await supabaseClient.from("admin_owners").select("*").eq("user_id", currentUser.id).maybeSingle();
    if (oErr || !owner) {
      await supabaseClient.auth.signOut();
      throw new Error("Ye account owner nahi hai. admin_owners me is user ki entry add karo.");
    }
    isOwner = true;
    $("adminUserEmail").textContent = currentUser.email || "Owner";
    closeAdminLogin();
    openAdminPanel();
    await fetchFromSupabase();
    applySettingsToUI(); renderAll(); renderAdminLists();
    showToast("Welcome back, Owner! 👋");
  } catch (err) {
    $("loginError").textContent = err.message || "Login failed. Dobara try karo.";
    $("loginError").style.display = "block";
  } finally { $("loginBtn").disabled = false; $("loginBtn").textContent = "Login → Dashboard"; }
}
async function adminLogout() {
  if (supabaseClient) { try { await supabaseClient.auth.signOut(); } catch (e) {} }
  currentUser = null; isOwner = false;
  $("adminPanel").style.display = "none";
  showToast("Logout ho gaya.");
}
function openAdminPanel() {
  if (!isOwner) { openAdminLogin(); return; }
  $("adminPanel").style.display = "block";
  renderAdminLists();
  window.scrollTo({ top: 0 });
}
function switchAdminTab(tab) {
  document.querySelectorAll(".atab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  document.querySelectorAll(".atab-panel").forEach((p) => p.style.display = "none");
  $("panel-" + tab).style.display = "block";
  if (tab === "settings") renderSettingsForm();
}
function copySQL() {
  const sql = window.SUPABASE_SETUP_SQL || "";
  if (navigator.clipboard) navigator.clipboard.writeText(sql).then(() => showToast("Supabase SQL copy ho gaya 📋 — SQL Editor me paste karo."));
  else showToast("SQL config.js me mojood hai.");
}

/* ---------- ADMIN: CATEGORIES & MENU ---------- */
function renderAdminLists() {
  // Categories
  $("adminCatList").innerHTML = categories.map((c) =>
    "<div class='admin-item'><div class='admin-item-info'><b>" + esc(c.title) + "</b><small>" + menuItems.filter((m) => m.category_name === c.title).length + " items</small></div>" +
    "<button class='mini-btn' onclick=\"editCategory('" + c.id + "')\">Edit</button><button class='mini-btn danger' onclick=\"deleteCategory('" + c.id + "')\">Delete</button></div>"
  ).join("") || "<p class='muted'>Koi category nahi.</p>";
  $("adminMenuCount").textContent = menuItems.length;
  $("adminMenuList").innerHTML = menuItems.map((m) =>
    "<div class='admin-item'><img src='" + esc(safeImg(m.image_url)) + "' onerror=\"this.style.display='none'\"><div class='admin-item-info'><b>" + esc(m.title) + " — " + money(m.price) + "</b><small>" + esc(m.category_name || "") + " • " + (m.is_active ? "Active" : "Hidden") + "</small></div>" +
    "<button class='mini-btn' onclick=\"editMenuItem('" + m.id + "')\">Edit</button><button class='mini-btn danger' onclick=\"deleteMenuItem('" + m.id + "')\">Delete</button></div>"
  ).join("") || "<p class='muted'>Koi menu item nahi.</p>";
  // Deals
  $("adminDealList").innerHTML = deals.map((d) =>
    "<div class='admin-item'><img src='" + esc(safeImg(d.image_url)) + "' onerror=\"this.style.display='none'\"><div class='admin-item-info'><b>" + esc(d.title) + " — " + money(d.price) + "</b><small>" + (d.is_active ? "Active" : "Inactive") + "</small></div>" +
    "<button class='mini-btn' onclick=\"toggleDeal('" + d.id + "')\">" + (d.is_active ? "Deactivate" : "Activate") + "</button><button class='mini-btn' onclick=\"editDeal('" + d.id + "')\">Edit</button><button class='mini-btn danger' onclick=\"deleteDeal('" + d.id + "')\">Delete</button></div>"
  ).join("") || "<p class='muted'>Koi deal nahi.</p>";
  // Updates
  $("adminUpdateList").innerHTML = updates.map((u) =>
    "<div class='admin-item'><img src='" + esc(safeImg(u.image_url)) + "' onerror=\"this.style.display='none'\"><div class='admin-item-info'><b>" + esc(u.title) + "</b><small>" + (u.is_active ? "Published" : "Draft") + " • " + esc((u.description || "").slice(0, 60)) + "</small></div>" +
    "<button class='mini-btn' onclick=\"editUpdate('" + u.id + "')\">Edit</button><button class='mini-btn danger' onclick=\"deleteUpdate('" + u.id + "')\">Delete</button></div>"
  ).join("") || "<p class='muted'>Koi update nahi.</p>";
  // Menu Card preview
  $("mcImage").value = menuCardImage || "";
  $("mcPreview").src = safeImg(menuCardImage); $("mcPreview").style.display = menuCardImage ? "block" : "none";
  // Reviews
  renderAdminReviews();
  $("pendingCount").textContent = allReviewsAdmin.filter((r) => r.status === "pending").length;
}
function renderAdminReviews() {
  const list = reviewFilter === "all" ? allReviewsAdmin : allReviewsAdmin.filter((r) => r.status === reviewFilter);
  $("adminReviewList").innerHTML = list.map((r) =>
    "<div class='admin-item'><div class='admin-item-info'><b>" + esc(r.author_name || "Customer") + " — " + "★".repeat(Number(r.rating || 5)) + " • " + esc(r.status) + "</b><small>" + esc(r.description || "") + "</small></div>" +
    (r.status !== "approved" ? "<button class='mini-btn ok' onclick=\"moderateReview('" + r.id + "','approved')\">Approve</button>" : "") +
    (r.status !== "rejected" ? "<button class='mini-btn' onclick=\"moderateReview('" + r.id + "','rejected')\">Reject</button>" : "") +
    "<button class='mini-btn danger' onclick=\"deleteReview('" + r.id + "')\">Delete</button></div>"
  ).join("") || "<p class='muted'>Is filter me koi review nahi.</p>";
}
function setReviewFilter(f, btn) { reviewFilter = f; document.querySelectorAll("[data-rf]").forEach((b) => b.classList.toggle("active", b.dataset.rf === f)); renderAdminReviews(); }

async function addCategory() {
  const name = $("newCatName").value.trim(); if (!name) return showToast("Category ka naam likho.");
  if (categories.some((c) => c.title.toLowerCase() === name.toLowerCase())) return showToast("Ye category pehle se hai.");
  if (supabaseClient && isOwner) {
    const { data, error } = await dbInsert({ kind: "category", title: name, is_active: true, status: "approved" });
    if (error) return showToast("Category save nahi hui: " + error.message);
    categories.push({ id: data?.id || "local-" + Date.now(), title: name });
  } else categories.push({ id: "local-" + Date.now(), title: name });
  $("newCatName").value = ""; renderCategories(); renderAdminLists(); showToast("Category add ho gayi ✅");
}
async function editCategory(id) {
  const c = categories.find((x) => x.id === id); if (!c) return;
  const nv = prompt("Category ka naya naam:", c.title); if (!nv || nv.trim() === c.title) return;
  const old = c.title; c.title = nv.trim();
  menuItems.forEach((m) => { if (m.category_name === old) m.category_name = c.title; });
  if (supabaseClient && isOwner) { await dbUpdate(id, { title: c.title }); }
  renderCategories(); renderMenu(); renderAdminLists(); showToast("Category update ho gayi.");
}
async function deleteCategory(id) {
  const c = categories.find((x) => x.id === id); if (!c) return;
  if (!confirm("'" + c.title + "' delete karni hai?")) return;
  categories = categories.filter((x) => x.id !== id);
  if (activeCategory === c.title) activeCategory = "All";
  if (supabaseClient && isOwner) await dbDelete(id);
  renderCategories(); renderMenu(); renderAdminLists(); showToast("Category delete ho gayi.");
}
function resetMenuForm() { $("editMenuId").value = ""; $("menuFormTitle").textContent = "New Menu Item"; ["mTitle", "mDesc", "mImage"].forEach((i) => $(i).value = ""); $("mPrice").value = ""; $("mActive").value = "true"; $("mSort").value = "0"; }
function editMenuItem(id) {
  const m = menuItems.find((x) => x.id === id); if (!m) return;
  $("editMenuId").value = m.id; $("menuFormTitle").textContent = "Edit: " + m.title;
  $("mTitle").value = m.title || ""; $("mDesc").value = m.description || ""; $("mPrice").value = m.price || "";
  $("mImage").value = m.image_url || ""; $("mCategory").value = m.category_name || ""; $("mActive").value = String(m.is_active !== false); $("mSort").value = m.sort_order || 0;
  switchAdminTab("menu"); window.scrollTo({ top: 0 });
}
async function saveMenuItem() {
  const title = $("mTitle").value.trim(); const price = Number($("mPrice").value || 0);
  if (!title) return showToast("Item ka naam likho.");
  if (!price || price <= 0) return showToast("Sahi price likho.");
  const payload = { kind: "menu_item", title, description: $("mDesc").value.trim(), price, image_url: $("mImage").value.trim() || null, category_name: $("mCategory").value, category_id: null, is_active: $("mActive").value === "true", sort_order: Number($("mSort").value || 0), status: "approved" };
  const editId = $("editMenuId").value;
  if (editId) {
    const m = menuItems.find((x) => x.id === editId); if (m) Object.assign(m, { title: payload.title, description: payload.description, price: payload.price, image_url: payload.image_url, category_name: payload.category_name, is_active: payload.is_active, sort_order: payload.sort_order });
    if (supabaseClient && isOwner) { const { error } = await dbUpdate(editId, payload); if (error) return showToast(error.message); }
    showToast("Item update ho gaya ✅");
  } else {
    if (supabaseClient && isOwner) {
      const { data, error } = await dbInsert(payload);
      if (error) return showToast("Save failed: " + error.message);
      menuItems.push({ id: data?.id || "local-" + Date.now(), title: payload.title, description: payload.description, price: payload.price, image_url: payload.image_url, category_name: payload.category_name, is_active: payload.is_active, sort_order: payload.sort_order });
    } else menuItems.push({ id: "local-" + Date.now(), ...payload });
    showToast("Item add ho gaya ✅");
  }
  resetMenuForm(); renderAll(); renderAdminLists();
}
async function deleteMenuItem(id) {
  if (!confirm("Ye item delete karna hai?")) return;
  menuItems = menuItems.filter((x) => x.id !== id); delete cart[id];
  if (supabaseClient && isOwner) await dbDelete(id);
  renderAll(); renderAdminLists(); showToast("Item delete ho gaya.");
}

/* ---------- ADMIN: DEALS ---------- */
function resetDealForm() { $("editDealId").value = ""; $("dealFormTitle").textContent = "New Deal"; ["dTitle", "dDesc", "dImage"].forEach((i) => $(i).value = ""); $("dPrice").value = ""; $("dActive").value = "true"; }
function editDeal(id) {
  const d = deals.find((x) => x.id === id); if (!d) return;
  $("editDealId").value = d.id; $("dealFormTitle").textContent = "Edit: " + d.title;
  $("dTitle").value = d.title || ""; $("dDesc").value = d.description || ""; $("dPrice").value = d.price || ""; $("dImage").value = d.image_url || ""; $("dActive").value = String(d.is_active !== false);
  switchAdminTab("deals");
}
async function saveDeal() {
  const title = $("dTitle").value.trim(); const price = Number($("dPrice").value || 0);
  if (!title || !price) return showToast("Deal title + price likho.");
  const payload = { kind: "deal", title, description: $("dDesc").value.trim(), price, image_url: $("dImage").value.trim() || null, is_active: $("dActive").value === "true", status: "approved" };
  const editId = $("editDealId").value;
  if (editId) {
    const d = deals.find((x) => x.id === editId); if (d) Object.assign(d, payload);
    if (supabaseClient && isOwner) await dbUpdate(editId, payload);
    showToast("Deal update ho gayi ✅");
  } else {
    if (supabaseClient && isOwner) { const { data, error } = await dbInsert(payload); if (error) return showToast(error.message); deals.push({ id: data?.id || "local-" + Date.now(), ...payload }); }
    else deals.push({ id: "local-" + Date.now(), ...payload });
    showToast("Deal add ho gayi ✅");
  }
  resetDealForm(); renderAll(); renderAdminLists();
}
async function toggleDeal(id) {
  const d = deals.find((x) => x.id === id); if (!d) return;
  d.is_active = !d.is_active;
  if (supabaseClient && isOwner) await dbUpdate(id, { is_active: d.is_active });
  renderAll(); renderAdminLists();
}
async function deleteDeal(id) { if (!confirm("Deal delete karni hai?")) return; deals = deals.filter((x) => x.id !== id); if (supabaseClient && isOwner) await dbDelete(id); renderAll(); renderAdminLists(); }

/* ---------- ADMIN: MENU CARD / UPDATES ---------- */
function previewMenuCard() { const u = $("mcImage").value.trim(); if (!u) return showToast("Image URL likho."); $("mcPreview").src = u; $("mcPreview").style.display = "block"; }
async function saveMenuCard() {
  const url = $("mcImage").value.trim(); if (!url) return showToast("Menu Card image URL likho.");
  menuCardImage = url;
  if (supabaseClient && isOwner) {
    // Purani menu_card row ho to update, warna insert
    const { data: existing } = await supabaseClient.from("content").select("id").eq("kind", "menu_card").maybeSingle();
    if (existing) await dbUpdate(existing.id, { image_url: url, is_active: true });
    else await dbInsert({ kind: "menu_card", title: "Menu Card", image_url: url, is_active: true, status: "approved" });
  }
  renderMenuCard(); renderAdminLists(); showToast("Menu Card save ho gayi ✅");
}
function resetUpdateForm() { $("editUpdId").value = ""; $("updFormTitle").textContent = "New Update"; ["uTitle", "uDesc", "uImage", "uVideo"].forEach((i) => $(i).value = ""); $("uActive").value = "true"; }
function editUpdate(id) {
  const u = updates.find((x) => x.id === id); if (!u) return;
  $("editUpdId").value = u.id; $("updFormTitle").textContent = "Edit: " + u.title;
  $("uTitle").value = u.title || ""; $("uDesc").value = u.description || ""; $("uImage").value = u.image_url || ""; $("uVideo").value = u.video_url || ""; $("uActive").value = String(u.is_active !== false);
  switchAdminTab("updates");
}
async function saveUpdate() {
  const title = $("uTitle").value.trim(); if (!title) return showToast("Update title likho.");
  const payload = { kind: "update", title, description: $("uDesc").value.trim(), image_url: $("uImage").value.trim() || null, video_url: $("uVideo").value.trim() || null, is_active: $("uActive").value === "true", status: "approved" };
  const editId = $("editUpdId").value;
  if (editId) { const u = updates.find((x) => x.id === editId); if (u) Object.assign(u, payload); if (supabaseClient && isOwner) await dbUpdate(editId, payload); showToast("Update ho gaya ✅"); }
  else {
    if (supabaseClient && isOwner) { const { data, error } = await dbInsert(payload); if (error) return showToast(error.message); updates.unshift({ id: data?.id || "local-" + Date.now(), ...payload }); }
    else updates.unshift({ id: "local-" + Date.now(), ...payload });
    showToast("Update publish ho gaya ✅");
  }
  resetUpdateForm(); renderAll(); renderAdminLists();
}
async function deleteUpdate(id) { if (!confirm("Update delete karna hai?")) return; updates = updates.filter((x) => x.id !== id); if (supabaseClient && isOwner) await dbDelete(id); renderAll(); renderAdminLists(); }

/* ---------- ADMIN: REVIEWS MODERATION ---------- */
async function moderateReview(id, status) {
  const r = allReviewsAdmin.find((x) => x.id === id); if (!r) return;
  r.status = status;
  if (status === "approved" && !reviews.find((x) => x.id === id)) reviews.unshift({ ...r });
  if (status !== "approved") reviews = reviews.filter((x) => x.id !== id);
  if (supabaseClient && isOwner) await dbUpdate(id, { status });
  renderReviews(); renderAdminLists(); showToast(status === "approved" ? "Review approve ho gaya ✅" : "Review reject ho gaya.");
}
async function deleteReview(id) {
  if (!confirm("Review delete karna hai?")) return;
  allReviewsAdmin = allReviewsAdmin.filter((x) => x.id !== id); reviews = reviews.filter((x) => x.id !== id);
  if (supabaseClient && isOwner) await dbDelete(id);
  renderReviews(); renderAdminLists();
}

/* ---------- ADMIN: SETTINGS ---------- */
function renderSettingsForm() {
  $("sWhats").value = settings.whatsapp || ""; $("sRadius").value = settings.radius_km || 8;
  $("sMin").value = settings.min_order || 0; $("sMax").value = settings.max_order || 0;
  $("sFee").value = settings.delivery_fee || 0; $("sFree").value = settings.free_above || 0;
  $("sAddress").value = settings.address || ""; $("sMaps").value = settings.mapsLink || ""; $("sHero").value = settings.hero_image || "";
  $("hoursEditor").innerHTML = DAY_ORDER.map((d) => {
    const h = (settings.hours || {})[d] || { open: "12:00", close: "23:00", closed: false };
    return "<div class='hour-row'><b>" + DAY_NAMES[d] + "</b><input type='time' data-day='" + d + "' data-field='open' value='" + h.open + "'><input type='time' data-day='" + d + "' data-field='close' value='" + h.close + "'><label style='margin:0;display:flex;gap:6px;align-items:center'><input type='checkbox' data-day='" + d + "' data-field='closed' " + (h.closed ? "checked" : "") + " style='width:auto'> Closed</label></div>";
  }).join("");
}
async function saveSettings() {
  const hours = {};
  DAY_ORDER.forEach((d) => {
    const openEl = document.querySelector("[data-day='" + d + "'][data-field='open']");
    const closeEl = document.querySelector("[data-day='" + d + "'][data-field='close']");
    const closedEl = document.querySelector("[data-day='" + d + "'][data-field='closed']");
    hours[d] = { open: openEl.value || "12:00", close: closeEl.value || "23:00", closed: !!closedEl.checked };
  });
  const data = {
    whatsapp: $("sWhats").value.trim().replace(/[^0-9]/g, "") || settings.whatsapp,
    address: $("sAddress").value.trim() || settings.address,
    maps_link: $("sMaps").value.trim() || settings.mapsLink,
    hero_image: $("sHero").value.trim() || settings.hero_image,
    radius_km: Number($("sRadius").value || 8), min_order: Number($("sMin").value || 0), max_order: Number($("sMax").value || 0),
    delivery_fee: Number($("sFee").value || 0), free_above: Number($("sFree").value || 0), hours
  };
  settings = { ...settings, whatsapp: data.whatsapp, address: data.address, mapsLink: data.maps_link, hero_image: data.hero_image, radius_km: data.radius_km, min_order: data.min_order, max_order: data.max_order, delivery_fee: data.delivery_fee, free_above: data.free_above, hours: data.hours };
  if (supabaseClient && isOwner) {
    if (settings.settings_id) { const { error } = await dbUpdate(settings.settings_id, { data }); if (error) return showToast(error.message); }
    else {
      const { data: row, error } = await dbInsert({ kind: "settings", title: "Store Settings", data, status: "approved", is_active: true });
      if (error) return showToast(error.message);
      settings.settings_id = row?.id;
    }
  } else {
    // Demo mode me config.js ke andar wali values update nahi hoti, sirf is session ke liye
    showToast("Demo mode — Settings is session ke liye save hui. Real save ke liye Supabase connect karo.");
  }
  applySettingsToUI(); renderAll(); renderAdminLists();
  showToast("Settings save ho gayi ✅");
}