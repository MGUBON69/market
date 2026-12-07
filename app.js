// ==================== MOCK DATA ====================
let products = [
  { id: 1, name: "อเมริกาโน่เย็น", price: 65, stock: 42, category: "drink", emoji: "🧊" },
  { id: 2, name: "มัทฉะลาเต้", price: 85, stock: 28, category: "drink", emoji: "🍵" },
  { id: 3, name: "ครัวซองต์เนยสด", price: 75, stock: 15, category: "food", emoji: "🥐" },
  { id: 4, name: "แซนด์วิชแฮมชีส", price: 60, stock: 20, category: "food", emoji: "🥪" },
  { id: 5, name: "สายชาร์จ USB-C Fast", price: 199, stock: 12, category: "gadget", emoji: "🔌" },
  { id: 6, name: "น้ำแร่ธรรมชาติ", price: 20, stock: 80, category: "drink", emoji: "💧" }
];

let salesHistory = [
  { id: "INV-002", time: "10:45 น.", itemsCount: 2, total: 150, method: "โอน/QR" },
  { id: "INV-001", time: "09:15 น.", itemsCount: 3, total: 200, method: "เงินสด" }
];

let cart = [];
let selectedCategory = "all";
let searchQuery = "";
let selectedPaymentMethod = "เงินสด";
let deferredPrompt = null;

// ==================== DOM ELEMENTS ====================
const headerTitle = document.getElementById("header-title");
const navItems = document.querySelectorAll(".nav-item");
const tabViews = document.querySelectorAll(".tab-view");

const productGrid = document.getElementById("pos-product-grid");
const inventoryList = document.getElementById("inventory-list");
const salesHistoryList = document.getElementById("sales-history-list");

const cartCountEl = document.getElementById("cart-count");
const cartTotalEl = document.getElementById("cart-total");
const checkoutModal = document.getElementById("checkout-modal");
const checkoutItemsList = document.getElementById("checkout-items-list");
const modalTotalAmount = document.getElementById("modal-total-amount");

// ==================== NAVIGATION (4 TABS) ====================
navItems.forEach((btn) => {
  btn.addEventListener("click", () => {
    const targetId = btn.dataset.target;
    const title = btn.dataset.title;

    navItems.forEach((item) => item.classList.remove("active"));
    btn.classList.add("active");

    tabViews.forEach((view) => view.classList.remove("active"));
    document.getElementById(targetId).classList.add("active");

    headerTitle.textContent = title;
  });
});

// ==================== RENDER FUNCTIONS ====================
function renderPOSProducts() {
  const filtered = products.filter((p) => {
    const matchCat = selectedCategory === "all" || p.category === selectedCategory;
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  productGrid.innerHTML = filtered
    .map(
      (p) => `
      <button class="product-card" onclick="addToCart(${p.id})">
        <div>
          <div class="prod-emoji">${p.emoji}</div>
          <div class="prod-title">${p.name}</div>
        </div>
        <div class="prod-meta">
          <span class="prod-price">฿${p.price}</span>
          <span class="prod-stock">เหลือ ${p.stock}</span>
        </div>
      </button>
    `
    )
    .join("");
}

function renderInventory() {
  document.getElementById("stock-total-count").textContent = `${products.length} รายการ`;
  inventoryList.innerHTML = products
    .map(
      (p) => `
      <div class="list-item">
        <div>
          <strong>${p.emoji} ${p.name}</strong>
          <div class="prod-stock">ราคา ฿${p.price} • คงเหลือ ${p.stock} ชิ้น</div>
        </div>
        <button class="btn-secondary" onclick="restockItem(${p.id})">+10 สต็อก</button>
      </div>
    `
    )
    .join("");
}

function renderReports() {
  const totalSales = salesHistory.reduce((sum, bill) => sum + bill.total, 0);
  document.getElementById("kpi-today-sales").textContent = `฿${totalSales.toLocaleString()}`;
  document.getElementById("kpi-bill-count").textContent = `${salesHistory.length} บิล`;

  salesHistoryList.innerHTML = salesHistory
    .map(
      (bill) => `
      <div class="list-item">
        <div>
          <strong>${bill.id} • ${bill.method}</strong>
          <div class="prod-stock">เวลา ${bill.time} (${bill.itemsCount} รายการ)</div>
        </div>
        <strong class="prod-price">฿${bill.total.toLocaleString()}</strong>
      </div>
    `
    )
    .join("");
}

function updateCartUI() {
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  cartCountEl.textContent = `${totalItems} ชิ้น`;
  cartTotalEl.textContent = `฿${totalPrice.toFixed(2)}`;
  modalTotalAmount.textContent = `฿${totalPrice.toFixed(2)}`;
}

// ==================== POS & CART ACTIONS ====================
window.addToCart = function (productId) {
  const product = products.find((p) => p.id === productId);
  if (!product || product.stock <= 0) {
    showToast("สินค้าหมดสต็อกแล้ว");
    return;
  }

  const existing = cart.find((item) => item.id === productId);
  if (existing) {
    if (existing.qty < product.stock) {
      existing.qty += 1;
    } else {
      showToast("จำนวนเกินสต็อกที่มี");
      return;
    }
  } else {
    cart.push({ ...product, qty: 1 });
  }

  updateCartUI();
  showToast(`เพิ่ม "${product.name}" ลงตะกร้า`);
};

window.changeCartQty = function (productId, delta) {
  const index = cart.findIndex((item) => item.id === productId);
  if (index === -1) return;

  const product = products.find((p) => p.id === productId);
  const nextQty = cart[index].qty + delta;

  if (nextQty <= 0) {
    cart.splice(index, 1);
  } else if (nextQty <= product.stock) {
    cart[index].qty = nextQty;
  }

  updateCartUI();
  renderCheckoutItems();
};

function renderCheckoutItems() {
  if (cart.length === 0) {
    checkoutItemsList.innerHTML = `<p class="helper-text">ยังไม่มีสินค้าในตะกร้า</p>`;
    return;
  }

  checkoutItemsList.innerHTML = cart
    .map(
      (item) => `
      <div class="checkout-row">
        <div>
          <strong>${item.name}</strong>
          <div class="prod-stock">฿${item.price} x ${item.qty}</div>
        </div>
        <div class="qty-controls">
          <button class="qty-btn" onclick="changeCartQty(${item.id}, -1)">-</button>
          <span>${item.qty}</span>
          <button class="qty-btn" onclick="changeCartQty(${item.id}, 1)">+</button>
        </div>
      </div>
    `
    )
    .join("");
}

window.restockItem = function (productId) {
  const product = products.find((p) => p.id === productId);
  if (product) {
    product.stock += 10;
    renderPOSProducts();
    renderInventory();
    showToast(`เติมสต็อก ${product.name} +10 ชิ้น`);
  }
};

// ==================== EVENT LISTENERS ====================
document.querySelectorAll("#pos-categories .pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll("#pos-categories .pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    selectedCategory = pill.dataset.cat;
    renderPOSProducts();
  });
});

document.getElementById("pos-search").addEventListener("input", (e) => {
  searchQuery = e.target.value;
  renderPOSProducts();
});

document.getElementById("btn-open-checkout").addEventListener("click", () => {
  if (cart.length === 0) {
    showToast("กรุณาเลือกสินค้าก่อนชำระเงิน");
    return;
  }
  renderCheckoutItems();
  checkoutModal.classList.remove("hidden");
});

document.getElementById("btn-close-checkout").addEventListener("click", () => {
  checkoutModal.classList.add("hidden");
});

document.querySelectorAll(".pay-method-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".pay-method-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedPaymentMethod = btn.dataset.method;
  });
});

document.getElementById("btn-confirm-sale").addEventListener("click", () => {
  if (cart.length === 0) return;

  // ตัดสต็อกจำลอง
  cart.forEach((item) => {
    const prod = products.find((p) => p.id === item.id);
    if (prod) prod.stock -= item.qty;
  });

  const totalAmount = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const totalCount = cart.reduce((sum, i) => sum + i.qty, 0);
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} น.`;

  salesHistory.unshift({
    id: `INV-00${salesHistory.length + 1}`,
    time: timeStr,
    itemsCount: totalCount,
    total: totalAmount,
    method: selectedPaymentMethod
  });

  cart = [];
  updateCartUI();
  renderPOSProducts();
  renderInventory();
  renderReports();
  checkoutModal.classList.add("hidden");
  showToast("รับเงินสำเร็จ! บันทึกบิลเรียบร้อย");
});

// Add New Product Form
document.getElementById("add-product-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("prod-name").value.trim();
  const price = Number(document.getElementById("prod-price").value);
  const stock = Number(document.getElementById("prod-stock").value);
  const category = document.getElementById("prod-category").value;

  const emojiMap = { drink: "🥤", food: "🍱", gadget: "📦" };

  products.unshift({
    id: Date.now(),
    name,
    price,
    stock,
    category,
    emoji: emojiMap[category] || "🏷️"
  });

  e.target.reset();
  renderPOSProducts();
  renderInventory();
  showToast(`เพิ่มสินค้า "${name}" เรียบร้อย`);
});

document.getElementById("btn-save-settings").addEventListener("click", () => {
  showToast("บันทึกข้อมูลร้านค้าเรียบร้อย");
});

function showToast(message) {
  const toast = document.getElementById("app-toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.add("hidden"), 2200);
}

// ==================== PWA & INSTALL PROMPT (iOS / ANDROID) ====================
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
});

function openInstallGuide() {
  const modal = document.getElementById("install-modal");
  const content = document.getElementById("install-guide-content");
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;

  if (isStandalone) {
    content.innerHTML = `<div class="install-step">✅ คุณกำลังใช้งานแอปในโหมดติดตั้งบนหน้าจอหลักเรียบร้อยแล้ว</div>`;
  } else if (isIOS) {
    content.innerHTML = `
      <div class="install-step"><strong>สำหรับ iPhone / iPad (Safari):</strong></div>
      <div class="install-step">1. แตะที่ปุ่ม <strong>แชร์ (Share)</strong> ที่แถบเมนูด้านล่างของ Safari</div>
      <div class="install-step">2. เลื่อนลงแล้วเลือก <strong>"เพิ่มไปยังหน้าจอโฮม" (Add to Home Screen)</strong></div>
      <div class="install-step">3. กด <strong>"เพิ่ม" (Add)</strong> มุมขวาบน เพื่อสร้างไอคอนแอป</div>
    `;
  } else {
    content.innerHTML = `
      <div class="install-step"><strong>สำหรับ Android (Google Chrome):</strong></div>
      <div class="install-step">1. กดปุ่ม <strong>ติดตั้งแอป</strong> ด้านล่าง หรือกดจุด 3 จุดมุมขวาบน</div>
      <div class="install-step">2. เลือก <strong>"ติดตั้งแอป" (Install App)</strong> หรือ <strong>"เพิ่มลงในหน้าจอหลัก"</strong></div>
      ${deferredPrompt ? `<button class="btn-primary full-width" id="btn-native-install">ติดตั้งแอปทันที</button>` : ""}
    `;

    setTimeout(() => {
      const nativeBtn = document.getElementById("btn-native-install");
      if (nativeBtn && deferredPrompt) {
        nativeBtn.addEventListener("click", async () => {
          deferredPrompt.prompt();
          await deferredPrompt.userChoice;
          deferredPrompt = null;
          modal.classList.add("hidden");
        });
      }
    }, 50);
  }

  modal.classList.remove("hidden");
}

document.getElementById("btn-install-trigger").addEventListener("click", openInstallGuide);
document.getElementById("btn-settings-install").addEventListener("click", openInstallGuide);
document.getElementById("btn-close-install").addEventListener("click", () => {
  document.getElementById("install-modal").classList.add("hidden");
});

// ==================== OFFLINE DETECTION & SW REGISTER ====================
function updateOnlineStatus() {
  const banner = document.getElementById("offline-banner");
  const statusEl = document.getElementById("network-status");
  if (navigator.onLine) {
    banner.classList.add("hidden");
    statusEl.textContent = "● ออนไลน์ • พร้อมขาย";
    statusEl.style.color = "#10b981";
  } else {
    banner.classList.remove("hidden");
    statusEl.textContent = "● ออฟไลน์ • ใช้งานในเครื่อง";
    statusEl.style.color = "#f59e0b";
  }
}

window.addEventListener("online", updateOnlineStatus);
window.addEventListener("offline", updateOnlineStatus);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => console.log("SW error:", err));
  });
}

// ==================== INIT ====================
renderPOSProducts();
renderInventory();
renderReports();
updateCartUI();
updateOnlineStatus();
