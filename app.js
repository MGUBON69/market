// ==================== MOCK CATALOG DATA (สินค้าหลายประเภท) ====================
const CATEGORY_LABELS = {
  home: "บ้าน & เฟอร์นิเจอร์",
  tech: "อิเล็กทรอนิกส์",
  lifestyle: "ไลฟ์สไตล์ & แฟชั่น",
  other: "สินค้าทั่วไป"
};

const CATEGORY_EMOJI = {
  home: "🛋️",
  tech: "🎧",
  lifestyle: "🎒",
  other: "✨"
};

let catalogProducts = [
  {
    id: 101,
    name: "โคมไฟตั้งโต๊ะมินิมอล ปรับ 3 ระดับ",
    price: 590,
    stock: 18,
    category: "home",
    image: "",
    desc: "แสงถนอมสายตา ชาร์จ USB-C ใช้งานได้นานสูงสุด 12 ชั่วโมง"
  },
  {
    id: 102,
    name: "หูฟังไร้สายตัดเสียงรบกวน",
    price: 1490,
    stock: 9,
    category: "tech",
    image: "",
    desc: "เชื่อมต่อง่าย รองรับทั้ง iOS และ Android แบตอึด 24 ชม."
  },
  {
    id: 103,
    name: "กระเป๋าสะพายข้างกันน้ำ",
    price: 790,
    stock: 25,
    category: "lifestyle",
    image: "",
    desc: "ผ้าไนลอนกันละอองน้ำ ช่องจัดระเบียบเยอะ น้ำหนักเบา"
  },
  {
    id: 104,
    name: "ชั้นวางของอเนกประสงค์ 3 ชั้น",
    price: 890,
    stock: 12,
    category: "home",
    image: "",
    desc: "โครงเหล็กเคลือบกันสนิม ประกอบง่าย ไม่ต้องเจาะผนัง"
  }
];

let selectedProductIds = new Set();
let activeCategory = "all";
let searchTerm = "";
let uploadedImageBase64 = "";
let currentDetailId = null;
let deferredPrompt = null;

// ==================== TAB NAVIGATION ====================
document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((n) => n.classList.remove("active"));
    btn.classList.add("active");

    document.querySelectorAll(".tab-view").forEach((v) => v.classList.remove("active"));
    document.getElementById(btn.dataset.target).classList.add("active");

    document.getElementById("header-title").textContent = btn.dataset.title;
  });
});

// ==================== RENDER CUSTOMER CATALOG ====================
function renderCustomerCatalog() {
  const grid = document.getElementById("customer-catalog-grid");
  const filtered = catalogProducts.filter((item) => {
    const matchCat = activeCategory === "all" || item.category === activeCategory;
    const matchText =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.desc.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCat && matchText;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<p class="helper-text" style="grid-column: 1 / -1; text-align:center; padding: 24px 0;">ไม่พบสินค้าตามเงื่อนไขที่ค้นหา</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map((item) => {
      const isSelected = selectedProductIds.has(item.id);
      const visual = item.image
        ? `<img src="${item.image}" alt="${item.name}" />`
        : `<span>${CATEGORY_EMOJI[item.category] || "✨"}</span>`;

      return `
        <article class="catalog-card">
          <div class="catalog-thumb" onclick="openProductDetail(${item.id})">${visual}</div>
          <div class="catalog-body">
            <span class="catalog-cat">${CATEGORY_LABELS[item.category] || "สินค้าทั่วไป"}</span>
            <h3 class="catalog-title" onclick="openProductDetail(${item.id})">${item.name}</h3>
            <div class="catalog-price">฿${item.price.toLocaleString()}</div>
            <button
              type="button"
              class="catalog-select-btn ${isSelected ? "selected" : ""}"
              onclick="toggleSelectProduct(${item.id})"
            >
              ${isSelected ? "✓ เลือกไว้แล้ว" : "+ เลือกสินค้านี้"}
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

// ==================== RENDER ADMIN LIST ====================
function renderAdminList() {
  const listEl = document.getElementById("admin-product-list");
  document.getElementById("admin-product-count").textContent = `${catalogProducts.length} รายการ`;

  listEl.innerHTML = catalogProducts
    .map(
      (item) => `
      <div class="admin-item">
        <div class="admin-item-info">
          <div class="admin-item-title">${CATEGORY_EMOJI[item.category] || "✨"} ${item.name}</div>
          <div class="admin-item-meta">฿${item.price.toLocaleString()} • คงเหลือ ${item.stock} ชิ้น • ${CATEGORY_LABELS[item.category]}</div>
        </div>
        <div class="admin-item-actions">
          <button type="button" class="btn-secondary" onclick="adjustStock(${item.id}, 5)">+5</button>
          <button type="button" class="btn-danger-outline" onclick="deleteProduct(${item.id})">ลบ</button>
        </div>
      </div>
    `
    )
    .join("");
}

// ==================== RENDER SUMMARY ====================
function renderSummary() {
  const totalItems = catalogProducts.length;
  const totalStock = catalogProducts.reduce((sum, p) => sum + Number(p.stock || 0), 0);

  document.getElementById("kpi-total-items").textContent = `${totalItems} รายการ`;
  document.getElementById("kpi-total-stock").textContent = `${totalStock.toLocaleString()} ชิ้น`;

  const breakdownEl = document.getElementById("category-breakdown-list");
  breakdownEl.innerHTML = Object.keys(CATEGORY_LABELS)
    .map((catKey) => {
      const count = catalogProducts.filter((p) => p.category === catKey).length;
      return `
        <div class="admin-item">
          <span>${CATEGORY_EMOJI[catKey]} ${CATEGORY_LABELS[catKey]}</span>
          <strong>${count} รายการ</strong>
        </div>
      `;
    })
    .join("");
}

// ==================== ACTIONS ====================
window.toggleSelectProduct = function (id) {
  if (selectedProductIds.has(id)) {
    selectedProductIds.delete(id);
  } else {
    selectedProductIds.add(id);
  }
  updateSelectionBar();
  renderCustomerCatalog();
};

function updateSelectionBar() {
  const chosen = catalogProducts.filter((p) => selectedProductIds.has(p.id));
  const sumPrice = chosen.reduce((acc, item) => acc + Number(item.price || 0), 0);

  document.getElementById("selected-count").textContent = `เลือกไว้ ${chosen.length} รายการ`;
  document.getElementById("selected-total").textContent = `รวม ฿${sumPrice.toLocaleString()}`;
}

window.openProductDetail = function (id) {
  const item = catalogProducts.find((p) => p.id === id);
  if (!item) return;

  currentDetailId = id;
  document.getElementById("detail-title").textContent = item.name;
  const mediaHtml = item.image
    ? `<img src="${item.image}" alt="${item.name}" class="detail-hero" />`
    : `<div class="detail-emoji-box">${CATEGORY_EMOJI[item.category] || "✨"}</div>`;

  document.getElementById("detail-body").innerHTML = `
    ${mediaHtml}
    <div class="catalog-cat" style="margin-bottom: 6px;">${CATEGORY_LABELS[item.category]} • คงเหลือ ${item.stock} ชิ้น</div>
    <div class="total-highlight" style="margin-bottom: 10px;">฿${item.price.toLocaleString()}</div>
    <p class="helper-text" style="color: var(--text-main);">${item.desc || "ไม่มีรายละเอียดเพิ่มเติม"}</p>
  `;

  const btn = document.getElementById("btn-detail-select");
  btn.textContent = selectedProductIds.has(id) ? "✓ เลือกไว้แล้ว (กดเพื่อนำออก)" : "+ เลือกรายการนี้ไว้สอบถาม";
  document.getElementById("detail-modal").classList.remove("hidden");
};

window.adjustStock = function (id, delta) {
  const item = catalogProducts.find((p) => p.id === id);
  if (!item) return;
  item.stock = Math.max(0, Number(item.stock) + delta);
  renderAdminList();
  renderSummary();
  showToast(`อัปเดตสต็อก "${item.name}" เป็น ${item.stock} ชิ้น`);
};

window.deleteProduct = function (id) {
  catalogProducts = catalogProducts.filter((p) => p.id !== id);
  selectedProductIds.delete(id);
  renderCustomerCatalog();
  renderAdminList();
  renderSummary();
  updateSelectionBar();
  showToast("ลบสินค้าออกจากระบบแล้ว");
};

// Handle File Upload -> Base64
document.getElementById("admin-prod-image-file").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) {
    uploadedImageBase64 = "";
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    uploadedImageBase64 = reader.result;
  };
  reader.readAsDataURL(file);
});

// Add Product from Admin Form
document.getElementById("admin-add-product-form").addEventListener("submit", (e) => {
  e.preventDefault();

  const name = document.getElementById("admin-prod-name").value.trim();
  const price = Number(document.getElementById("admin-prod-price").value);
  const stock = Number(document.getElementById("admin-prod-stock").value);
  const category = document.getElementById("admin-prod-category").value;
  const imageUrl = document.getElementById("admin-prod-image-url").value.trim();
  const desc = document.getElementById("admin-prod-desc").value.trim();

  const finalImage = uploadedImageBase64 || imageUrl || "";

  catalogProducts.unshift({
    id: Date.now(),
    name,
    price,
    stock,
    category,
    image: finalImage,
    desc
  });

  e.target.reset();
  uploadedImageBase64 = "";

  renderCustomerCatalog();
  renderAdminList();
  renderSummary();
  showToast(`เพิ่ม "${name}" ขึ้นหน้าร้านลูกค้าแล้ว`);
});

// Filter & Search
document.querySelectorAll("#customer-categories .pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll("#customer-categories .pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    activeCategory = pill.dataset.cat;
    renderCustomerCatalog();
  });
});

document.getElementById("customer-search").addEventListener("input", (e) => {
  searchTerm = e.target.value;
  renderCustomerCatalog();
});

// Detail & Summary Modals
document.getElementById("btn-close-detail").addEventListener("click", () => {
  document.getElementById("detail-modal").classList.add("hidden");
});

document.getElementById("btn-detail-select").addEventListener("click", () => {
  if (currentDetailId !== null) {
    toggleSelectProduct(currentDetailId);
    document.getElementById("detail-modal").classList.add("hidden");
  }
});

document.getElementById("btn-open-summary").addEventListener("click", () => {
  const chosen = catalogProducts.filter((p) => selectedProductIds.has(p.id));
  const listEl = document.getElementById("summary-items-list");
  const totalEl = document.getElementById("summary-total-price");

  if (chosen.length === 0) {
    listEl.innerHTML = `<p class="helper-text">ยังไม่ได้เลือกรายการสินค้า</p>`;
    totalEl.textContent = "฿0";
  } else {
    listEl.innerHTML = chosen
      .map(
        (item) => `
        <div class="admin-item">
          <div>
            <strong>${item.name}</strong>
            <div class="admin-item-meta">${CATEGORY_LABELS[item.category]}</div>
          </div>
          <strong>฿${item.price.toLocaleString()}</strong>
        </div>
      `
      )
      .join("");
    const total = chosen.reduce((s, i) => s + Number(i.price || 0), 0);
    totalEl.textContent = `฿${total.toLocaleString()}`;
  }

  document.getElementById("summary-modal").classList.remove("hidden");
});

document.getElementById("btn-close-summary").addEventListener("click", () => {
  document.getElementById("summary-modal").classList.add("hidden");
});

document.getElementById("btn-copy-inquiry").addEventListener("click", () => {
  const chosen = catalogProducts.filter((p) => selectedProductIds.has(p.id));
  if (chosen.length === 0) {
    showToast("ไม่มีรายการให้คัดลอก");
    return;
  }
  const lines = chosen.map((p, i) => `${i + 1}. ${p.name} - ฿${p.price.toLocaleString()}`);
  const total = chosen.reduce((s, p) => s + Number(p.price || 0), 0);
  const text = `สนใจสินค้า:\n${lines.join("\n")}\nรวม: ฿${total.toLocaleString()}`;

  navigator.clipboard?.writeText(text).then(() => {
    showToast("คัดลอกข้อความสรุปรายการแล้ว");
  });
});

document.getElementById("btn-save-brand").addEventListener("click", () => {
  const name = document.getElementById("setting-brand-name").value.trim() || "MY SHOWCASE STORE";
  document.getElementById("header-title").textContent = name;
  showToast("บันทึกข้อมูลแบรนด์เรียบร้อย");
});

function showToast(msg) {
  const toast = document.getElementById("app-toast");
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.add("hidden"), 2200);
}

// ==================== PWA INSTALL GUIDE (iOS / ANDROID) ====================
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
});

function openInstallModal() {
  const modal = document.getElementById("install-modal");
  const body = document.getElementById("install-guide-content");
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;

  if (isStandalone) {
    body.innerHTML = `<div class="install-step">✅ แอปนี้ถูกติดตั้งบนหน้าจอหลักเรียบร้อยแล้ว</div>`;
  } else if (isIOS) {
    body.innerHTML = `
      <div class="install-step"><strong>สำหรับ iOS (Safari):</strong></div>
      <div class="install-step">1. แตะปุ่ม <strong>แชร์ (Share)</strong> ที่แถบเมนูของ Safari</div>
      <div class="install-step">2. เลือก <strong>"เพิ่มไปยังหน้าจอโฮม" (Add to Home Screen)</strong></div>
      <div class="install-step">3. กด <strong>"เพิ่ม" (Add)</strong> เพื่อใช้งานแบบเต็มจอ</div>
    `;
  } else {
    body.innerHTML = `
      <div class="install-step"><strong>สำหรับ Android (Chrome):</strong></div>
      <div class="install-step">1. กดปุ่มติดตั้งด้านล่าง หรือกดเมนูจุด 3 จุดมุมขวาบน</div>
      <div class="install-step">2. เลือก <strong>"ติดตั้งแอป" (Install App)</strong></div>
      ${deferredPrompt ? `<button type="button" class="btn-primary full-width" id="btn-android-install">ติดตั้งแอปทันที</button>` : ""}
    `;
    setTimeout(() => {
      const btn = document.getElementById("btn-android-install");
      if (btn && deferredPrompt) {
        btn.addEventListener("click", async () => {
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

document.getElementById("btn-install-trigger").addEventListener("click", openInstallModal);
document.getElementById("btn-settings-install").addEventListener("click", openInstallModal);
document.getElementById("btn-close-install").addEventListener("click", () => {
  document.getElementById("install-modal").classList.add("hidden");
});

// ==================== NETWORK & SERVICE WORKER ====================
function updateNetworkUI() {
  const banner = document.getElementById("offline-banner");
  const status = document.getElementById("network-status");
  if (navigator.onLine) {
    banner.classList.add("hidden");
    status.textContent = "● ออนไลน์ • อัปเดตแคตตาล็อก";
    status.style.color = "#10b981";
  } else {
    banner.classList.remove("hidden");
    status.textContent = "● ออฟไลน์ • แคชในเครื่อง";
    status.style.color = "#f59e0b";
  }
}

window.addEventListener("online", updateNetworkUI);
window.addEventListener("offline", updateNetworkUI);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => console.log("SW register error:", err));
  });
}

// ==================== INIT ====================
renderCustomerCatalog();
renderAdminList();
renderSummary();
updateSelectionBar();
updateNetworkUI();
