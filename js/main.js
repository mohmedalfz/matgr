// ===== Firebase (ESM) =====
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getDatabase, ref, get, child, push, set } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-database.js";

// ضع إعدادات مشروعك هنا
const firebaseConfig = {
  // 👇 استبدل بالقيم من Project settings (Web app Config)
  // مثال:
  // apiKey: "…",
  // authDomain: "…",
  databaseURL: "https://mohmed-bd0e4-default-rtdb.firebaseio.com",
  // projectId: "…",
  // storageBucket: "…",
  // messagingSenderId: "…",
  // appId: "…"
};
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// ===== DOM & Cart Logic =====
document.addEventListener('DOMContentLoaded', () => {

  const cartIcon = document.getElementById('cart-icon');
  const cartCountElement = document.getElementById('cart-count');
  const cartModal = document.getElementById('cart-modal');
  const closeModalBtn = document.querySelector('.close-modal');
  const cartItemsContainer = document.getElementById('cart-items');
  const cartModalTotalElement = document.getElementById('cart-modal-total');
  const checkoutModalBtn = document.getElementById('checkout-modal-btn');
  const emptyCartMessage = document.querySelector('.empty-cart-message');
  const menuToggle = document.querySelector('.menu-toggle');
  const mainNav = document.querySelector('.main-nav');
  const productListContainer = document.getElementById('product-list');

  let cart = JSON.parse(localStorage.getItem('shoppingCart')) || [];

  function updateCartUI() {
    const itemCount = cart.reduce((t, item) => t + item.quantity, 0);
    cartCountElement.textContent = itemCount;
    renderCartItems();
    updateCartTotal();
  }

  function saveCart() {
    localStorage.setItem('shoppingCart', JSON.stringify(cart));
  }

  function renderCartItems() {
    cartItemsContainer.innerHTML = '';
    if (cart.length === 0) {
      emptyCartMessage.style.display = 'block';
      return;
    }
    emptyCartMessage.style.display = 'none';
    cart.forEach(item => {
      let price = parseFloat(item.price);
      if (isNaN(price)) price = 0;
      const el = document.createElement('div');
      el.className = 'cart-item';
      el.innerHTML = `
        <img src="${item.imageUrl || 'img/placeholder.jpg'}" alt="${item.name}">
        <div class="cart-item-details">
          <h4>${item.name}</h4>
          <p class="cart-item-price">${price.toFixed(2)}$</p>
          <div class="cart-item-quantity">
            <button class="decrease-qty" data-id="${item.id}">-</button>
            <span>${item.quantity}</span>
            <button class="increase-qty" data-id="${item.id}">+</button>
          </div>
        </div>
        <div class="cart-item-actions">
          <button class="cart-item-remove-btn" data-id="${item.id}">&times;</button>
        </div>
      `;
      cartItemsContainer.appendChild(el);
    });
  }

  function updateCartTotal() {
    const total = cart.reduce((sum, item) => {
      let price = parseFloat(item.price);
      if (isNaN(price)) price = 0;
      return sum + price * item.quantity;
    }, 0);
    cartModalTotalElement.textContent = total.toFixed(2) + '$';
  }

  function addToCart(productId, name, price, imageUrl) {
    price = parseFloat(price);
    if (isNaN(price)) price = 0;
    const idx = cart.findIndex(i => i.id === productId);
    if (idx > -1) {
      cart[idx].quantity++;
    } else {
      cart.push({ id: productId, name, price, quantity: 1, imageUrl });
    }
    saveCart();
    updateCartUI();
    showFeedbackToast(`${name} أضيف إلى السلة!`);
  }

  function updateCartItemQuantity(productId, change) {
    const idx = cart.findIndex(i => i.id === productId);
    if (idx > -1) {
      cart[idx].quantity += change;
      if (cart[idx].quantity <= 0) cart.splice(idx, 1);
      saveCart();
      updateCartUI();
    }
  }

  function removeItemFromCart(productId) {
    cart = cart.filter(i => i.id !== productId);
    saveCart();
    updateCartUI();
  }

  document.addEventListener('click', (event) => {
    if (event.target.classList.contains('btn-add-to-cart')) {
      const btn = event.target;
      const card = btn.closest('.product-card');
      if (card) {
        const productId = btn.dataset.id;
        const name = card.querySelector('.product-title').textContent;
        const priceText = card.querySelector('.product-price').textContent;
        const price = parseFloat(priceText.replace(/[^\d.]/g, ''));
        const imageUrl = card.querySelector('.product-image').src;
        addToCart(productId, name, price, imageUrl);
      }
    }
    if (event.target.classList.contains('increase-qty')) {
      updateCartItemQuantity(event.target.dataset.id, 1);
    }
    if (event.target.classList.contains('decrease-qty')) {
      updateCartItemQuantity(event.target.dataset.id, -1);
    }
    if (event.target.classList.contains('cart-item-remove-btn')) {
      removeItemFromCart(event.target.dataset.id);
    }
  });

  if (cartIcon) cartIcon.addEventListener('click', () => cartModal.style.display = 'block');
  if (closeModalBtn) closeModalBtn.addEventListener('click', () => cartModal.style.display = 'none');
  window.addEventListener('click', (e) => { if (e.target === cartModal) cartModal.style.display = 'none'; });

  // حفظ الطلب في Firebase ثم فتح الواتساب
  async function placeOrderAndOpenWhatsApp() {
    if (cart.length === 0) {
      alert("سلتك فارغة!");
      return;
    }
    let total = 0;
    let lines = [];
    cart.forEach((item, i) => {
      const price = isNaN(parseFloat(item.price)) ? 0 : parseFloat(item.price);
      const sub = price * item.quantity;
      total += sub;
      lines.push(`${i + 1}. ${item.name} (الكمية: ${item.quantity}) - ${price}$`);
    });

    // 1) حفظ الطلب
    try {
      const ordersRef = ref(db, 'orders');
      const newRef = push(ordersRef);
      await set(newRef, {
        createdAt: Date.now(),
        items: cart,
        total: parseFloat(total.toFixed(2)),
        status: 'new'
      });
    } catch (err) {
      console.error("فشل حفظ الطلب:", err);
      // نكمل فتح الواتساب حتى لو فشل الحفظ
    }

    // 2) فتح واتساب
    let message = "مرحباً، أود طلب المنتجات التالية:%0A%0A";
    message += lines.join('%0A');
    message += `%0A--------------------%0Aالإجمالي: ${total.toFixed(2)}$%0A--------------------`;

    const adminPhoneNumber = "+967774744220";
    const whatsappUrl = `https://wa.me/${adminPhoneNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');

    // 3) تفريغ السلة
    cart.length = 0;
    saveCart();
    updateCartUI();
    cartModal.style.display = 'none';
  }

  if (checkoutModalBtn) checkoutModalBtn.addEventListener('click', placeOrderAndOpenWhatsApp);

  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => mainNav.classList.toggle('active'));
  }

  // ===== تحميل المنتجات من Firebase =====
  async function loadProducts() {
    try {
      const dbRef = ref(db);
      const snap = await get(child(dbRef, 'products'));
      productListContainer.innerHTML = '';
      if (!snap.exists()) {
        productListContainer.innerHTML = '<p class="loading-message">لا توجد منتجات لعرضها حالياً.</p>';
        return;
      }
      // المنتجات مخزّنة بـ keys تلقائية؛ نضيف id من المفتاح
      const products = [];
      snap.forEach(childSnap => {
        const product = childSnap.val() || {};
        products.push({
          id: product.id || childSnap.key,
          name: product.name || 'منتج',
          description: product.description || '',
          price: isNaN(parseFloat(product.price)) ? 0 : parseFloat(product.price),
          imageUrl: product.imageUrl || 'img/placeholder.jpg'
        });
      });

      products.forEach(p => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
          <img src="${p.imageUrl}" alt="${p.name}" class="product-image">
          <div class="product-info">
            <h3 class="product-title">${p.name}</h3>
            <p class="product-description">${p.description}</p>
            <div class="product-price">${p.price.toFixed(2)}$</div>
            <button class="btn btn-add-to-cart"
                    data-id="${p.id}"
                    data-name="${p.name}"
                    data-price="${p.price}"
                    data-image="${p.imageUrl}">
              <i class="fas fa-shopping-cart"></i> أضف للسلة
            </button>
          </div>
        `;
        productListContainer.appendChild(card);
      });
    } catch (err) {
      console.error("Error loading products:", err);
      productListContainer.innerHTML = '<p class="loading-message error">حدث خطأ أثناء تحميل المنتجات.</p>';
    }
  }

  function showFeedbackToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '1'; }, 100);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.addEventListener('transitionend', () => toast.remove());
    }, 3000);
  }

  // تشغيل
  loadProducts();
  updateCartUI();
});
