/**
 * Marketplace Store - Cart, Wishlist, Checkout
 */
(function () {
  'use strict';

  const CART_KEY = 'awh-cart';
  const WISHLIST_KEY = 'awh-wishlist';

  let products = [];
  let cart = [];
  let wishlist = [];

  document.addEventListener('DOMContentLoaded', () => {
    products = window.STORE_PRODUCTS || [];
    cart = load(CART_KEY);
    wishlist = load(WISHLIST_KEY);
    renderProducts();
    updateCartUI();
    initCartSidebar();
    initCheckout();
  });

  function load(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || '[]');
    } catch {
      return [];
    }
  }

  function save(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  function renderProducts() {
    const grid = document.getElementById('productGrid');
    const empty = document.getElementById('productsEmpty');
    if (!grid) return;

    const category = document.querySelector('.filter-chip.active')?.dataset.category || 'all';
    const search = (document.getElementById('storeSearch')?.value || '').toLowerCase();

    const filtered = products.filter((p) => {
      const matchCat = category === 'all' || p.category === category;
      const matchSearch =
        !search ||
        p.name.toLowerCase().includes(search) ||
        p.description.toLowerCase().includes(search);
      return matchCat && matchSearch;
    });

    if (filtered.length === 0) {
      grid.innerHTML = '';
      empty?.classList.remove('d-none');
      return;
    }
    empty?.classList.add('d-none');

    grid.innerHTML = filtered
      .map(
        (p) => `
      <div class="col-sm-6 col-lg-4 col-xl-3" data-product-id="${p.id}">
        <article class="modern-card product-card">
          <div class="product-image"><i class="fas ${p.icon}"></i></div>
          <div class="p-3">
            <span class="badge-category badge bg-light text-secondary mb-2">${p.categoryLabel}</span>
            <h3 class="h6 fw-bold">${p.name}</h3>
            <p class="text-secondary small mb-2">${p.description}</p>
            <div class="product-price mb-3">
              $${p.price.toFixed(2)}
              ${p.oldPrice ? `<span class="old-price">$${p.oldPrice.toFixed(2)}</span>` : ''}
            </div>
            <div class="d-flex gap-2">
              <button type="button" class="btn btn-gradient btn-sm flex-grow-1" data-add-cart="${p.id}">
                <i class="fas fa-cart-plus me-1"></i> Add
              </button>
              <button type="button" class="btn btn-favorite ${wishlist.includes(p.id) ? 'active' : ''}" data-wishlist="${p.id}" aria-label="Add to wishlist">
                <i class="fas fa-heart"></i>
              </button>
              <button type="button" class="btn btn-outline-secondary btn-sm" data-view-product="${p.id}" aria-label="View details">
                <i class="fas fa-eye"></i>
              </button>
            </div>
          </div>
        </article>
      </div>`
      )
      .join('');

    grid.querySelectorAll('[data-add-cart]').forEach((btn) => {
      btn.addEventListener('click', () => addToCart(btn.dataset.addCart));
    });
    grid.querySelectorAll('[data-wishlist]').forEach((btn) => {
      btn.addEventListener('click', () => toggleWishlist(btn.dataset.wishlist, btn));
    });
    grid.querySelectorAll('[data-view-product]').forEach((btn) => {
      btn.addEventListener('click', () => showProductModal(btn.dataset.viewProduct));
    });
  }

  function addToCart(id) {
    const product = products.find((p) => p.id === id);
    if (!product) return;
    const existing = cart.find((c) => c.id === id);
    if (existing) existing.qty += 1;
    else cart.push({ id, qty: 1 });
    save(CART_KEY, cart);
    updateCartUI();
    if (window.showToast) showToast(`${product.name} added to cart`);
  }

  function toggleWishlist(id, btn) {
    const idx = wishlist.indexOf(id);
    if (idx >= 0) wishlist.splice(idx, 1);
    else wishlist.push(id);
    save(WISHLIST_KEY, wishlist);
    btn?.classList.toggle('active', wishlist.includes(id));
    if (window.showToast) showToast(wishlist.includes(id) ? 'Added to wishlist' : 'Removed from wishlist');
  }

  function updateCartUI() {
    const countEl = document.getElementById('cartCount');
    const itemsEl = document.getElementById('cartItems');
    const totalEl = document.getElementById('cartTotal');
    const total = cart.reduce((sum, item) => {
      const p = products.find((x) => x.id === item.id);
      return sum + (p ? p.price * item.qty : 0);
    }, 0);
    const count = cart.reduce((s, i) => s + i.qty, 0);

    if (countEl) countEl.textContent = count;
    if (totalEl) totalEl.textContent = `$${total.toFixed(2)}`;

    if (!itemsEl) return;
    if (cart.length === 0) {
      itemsEl.innerHTML =
        '<div class="empty-state py-4"><div class="empty-state-icon"><i class="fas fa-shopping-cart"></i></div><h4>Your cart is empty</h4><p>Browse products and add items to get started.</p></div>';
      return;
    }

    itemsEl.innerHTML = cart
      .map((item) => {
        const p = products.find((x) => x.id === item.id);
        if (!p) return '';
        return `
        <div class="d-flex gap-3 mb-3 pb-3 border-bottom">
          <div class="product-image flex-shrink-0" style="width:64px;height:64px;font-size:1.5rem;"><i class="fas ${p.icon}"></i></div>
          <div class="flex-grow-1">
            <h6 class="mb-1 fw-semibold">${p.name}</h6>
            <small class="text-secondary">$${p.price.toFixed(2)} × ${item.qty}</small>
            <div class="d-flex gap-2 mt-2">
              <button type="button" class="btn btn-sm btn-outline-secondary" data-qty-minus="${p.id}">−</button>
              <button type="button" class="btn btn-sm btn-outline-secondary" data-qty-plus="${p.id}">+</button>
              <button type="button" class="btn btn-sm btn-link text-danger ms-auto" data-remove-cart="${p.id}">Remove</button>
            </div>
          </div>
        </div>`;
      })
      .join('');

    itemsEl.querySelectorAll('[data-qty-plus]').forEach((b) => {
      b.addEventListener('click', () => changeQty(b.dataset.qtyPlus, 1));
    });
    itemsEl.querySelectorAll('[data-qty-minus]').forEach((b) => {
      b.addEventListener('click', () => changeQty(b.dataset.qtyMinus, -1));
    });
    itemsEl.querySelectorAll('[data-remove-cart]').forEach((b) => {
      b.addEventListener('click', () => {
        cart = cart.filter((c) => c.id !== b.dataset.removeCart);
        save(CART_KEY, cart);
        updateCartUI();
      });
    });
  }

  function changeQty(id, delta) {
    const item = cart.find((c) => c.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) cart = cart.filter((c) => c.id !== id);
    save(CART_KEY, cart);
    updateCartUI();
  }

  function initCartSidebar() {
    const sidebar = document.getElementById('cartSidebar');
    const overlay = document.getElementById('cartOverlay');

    function openCart() {
      sidebar?.classList.add('open');
      overlay?.classList.add('show');
    }
    function closeCart() {
      sidebar?.classList.remove('open');
      overlay?.classList.remove('show');
    }

    document.querySelectorAll('[data-cart-open]').forEach((b) => b.addEventListener('click', openCart));
    document.querySelectorAll('[data-cart-close]').forEach((b) => b.addEventListener('click', closeCart));
    overlay?.addEventListener('click', closeCart);

    document.getElementById('storeSearch')?.addEventListener('input', renderProducts);
    document.querySelectorAll('.filter-chip[data-category]').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.filter-chip[data-category]').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        renderProducts();
      });
    });
  }

  function showProductModal(id) {
    const p = products.find((x) => x.id === id);
    if (!p) return;
    const modal = document.getElementById('productModal');
    if (!modal) return;
    modal.querySelector('.modal-title').textContent = p.name;
    modal.querySelector('.product-modal-desc').textContent = p.description;
    modal.querySelector('.product-modal-price').textContent = `$${p.price.toFixed(2)}`;
    modal.querySelector('.product-modal-icon').className = `fas ${p.icon} fa-3x text-primary`;
    modal.querySelector('[data-modal-add-cart]')?.setAttribute('data-modal-add-cart', p.id);
    const addBtn = modal.querySelector('[data-modal-add-cart]');
    if (addBtn) {
      addBtn.onclick = () => {
        addToCart(p.id);
        bootstrap.Modal.getInstance(modal)?.hide();
      };
    }
    new bootstrap.Modal(modal).show();
  }

  function initCheckout() {
    const form = document.getElementById('checkoutForm');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (cart.length === 0) {
        if (window.showToast) showToast('Your cart is empty', 'info');
        return;
      }
      if (window.showLoading) showLoading(true);
      setTimeout(() => {
        showLoading(false);
        cart = [];
        save(CART_KEY, cart);
        updateCartUI();
        bootstrap.Modal.getInstance(document.getElementById('checkoutModal'))?.hide();
        if (window.showToast) showToast('Order placed successfully! Thank you for your purchase.');
      }, 1200);
    });

    document.getElementById('openCheckout')?.addEventListener('click', () => {
      if (cart.length === 0) {
        if (window.showToast) showToast('Add items to cart before checkout', 'info');
        return;
      }
      document.getElementById('cartSidebar')?.classList.remove('open');
      document.getElementById('cartOverlay')?.classList.remove('show');
      new bootstrap.Modal(document.getElementById('checkoutModal')).show();
    });
  }
})();
