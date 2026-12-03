/**
 * cart.js — Shopping Cart, Coupons, Stock Limits & Totals
 * Purpose: Single-source-of-truth cart engine storing only {productId, quantity}
 * while reading prices and stock live from shopsphere_products.
 */
(function (global) {
  'use strict';

  const S = global.ShopStorage;
  const U = global.ShopUtils;

  /**
   * Synchronizes the cart with live product inventory.
   * Removes deleted/out-of-stock products and caps quantities to available stock.
   */
  function syncAndValidateCart(notify = false) {
    const rawCart = S.getAll(S.KEYS.CART);
    const products = S.getAll(S.KEYS.PRODUCTS);
    let modified = false;
    const notices = [];

    const cleaned = [];
    rawCart.forEach((entry) => {
      if (!entry || !entry.productId) {
        modified = true;
        return;
      }
      const prod = products.find((p) => p.id === entry.productId);
      if (!prod) {
        modified = true;
        notices.push('An unavailable product was removed from your cart.');
        return;
      }
      if (prod.stock <= 0) {
        modified = true;
        notices.push(`"${prod.name}" is now out of stock and was removed from your cart.`);
        return;
      }
      let qty = Math.max(1, parseInt(entry.quantity, 10) || 1);
      if (qty > prod.stock) {
        qty = prod.stock;
        modified = true;
        notices.push(`Quantity for "${prod.name}" was adjusted to ${prod.stock} (available stock).`);
      }
      cleaned.push({ productId: prod.id, quantity: qty });
    });

    if (modified) {
      S.set(S.KEYS.CART, cleaned);
      if (notify) {
        notices.forEach((msg) => U.showToast(msg, 'warning', 4000));
      }
    }
    return cleaned;
  }

  /**
   * Computes discount for a given coupon and subtotal.
   */
  function computeCouponBenefit(coupon, subtotal, baseDelivery) {
    if (!coupon || !coupon.active || subtotal < (Number(coupon.minOrder) || 0)) {
      return { discount: 0, freeShipping: false };
    }
    if (coupon.type === 'freeship') {
      return { discount: 0, freeShipping: true };
    }
    if (coupon.type === 'flat') {
      return { discount: Math.min(subtotal, Number(coupon.value) || 0), freeShipping: false };
    }
    if (coupon.type === 'percent') {
      let disc = Math.round((subtotal * (Number(coupon.value) || 0)) / 100);
      if (coupon.maxDiscount && Number(coupon.maxDiscount) > 0) {
        disc = Math.min(disc, Number(coupon.maxDiscount));
      }
      return { discount: Math.min(subtotal, disc), freeShipping: false };
    }
    return { discount: 0, freeShipping: false };
  }

  /**
   * Returns complete live cart breakdown: items, itemCount, subtotal, discount, delivery, total.
   */
  function getCartDetails(notifyOnSync = false) {
    const cartEntries = syncAndValidateCart(notifyOnSync);
    const products = S.getAll(S.KEYS.PRODUCTS);
    const settings = S.get(S.KEYS.SETTINGS, {});
    const deliveryRate = Number(settings.deliveryCharge ?? 49);
    const freeThreshold = Number(settings.freeDeliveryThreshold ?? 999);

    const items = cartEntries
      .map((entry) => {
        const product = products.find((p) => p.id === entry.productId);
        if (!product) return null;
        return {
          productId: product.id,
          product,
          quantity: entry.quantity,
          lineTotal: product.price * entry.quantity
        };
      })
      .filter(Boolean);

    const itemCount = items.reduce((sum, it) => sum + it.quantity, 0);
    const subtotal = items.reduce((sum, it) => sum + it.lineTotal, 0);

    let delivery = subtotal === 0 ? 0 : subtotal >= freeThreshold ? 0 : deliveryRate;

    // Validate applied coupon against current subtotal
    let appliedCode = S.get(S.KEYS.APPLIED_COUPON, null);
    let appliedCoupon = null;
    let discount = 0;

    if (appliedCode) {
      const coupons = S.getAll(S.KEYS.COUPONS);
      const found = coupons.find((c) => c.code.toUpperCase() === String(appliedCode).toUpperCase());
      if (!found || !found.active || subtotal === 0 || subtotal < (Number(found.minOrder) || 0)) {
        S.remove(S.KEYS.APPLIED_COUPON);
        if (found && subtotal > 0 && subtotal < found.minOrder && notifyOnSync) {
          U.showToast(
            `Coupon ${found.code} removed: minimum order of ${U.formatCurrency(found.minOrder)} not met.`,
            'warning',
            3500
          );
        }
        appliedCode = null;
      } else {
        appliedCoupon = found;
        const benefit = computeCouponBenefit(found, subtotal, delivery);
        discount = benefit.discount;
        if (benefit.freeShipping) {
          delivery = 0;
        }
      }
    }

    const total = Math.max(0, subtotal - discount + delivery);

    return {
      items,
      itemCount,
      subtotal,
      discount,
      delivery,
      freeThreshold,
      deliveryRate,
      appliedCoupon,
      total
    };
  }

  function getItemCount() {
    const cart = S.getAll(S.KEYS.CART);
    return cart.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
  }

  /**
   * Adds a product to the cart (merges quantity) while respecting live stock limits.
   */
  function addItem(productId, qty = 1) {
    const product = S.getById(S.KEYS.PRODUCTS, productId);
    if (!product) {
      U.showToast('Product not found.', 'error');
      return { ok: false };
    }
    if (product.stock <= 0) {
      U.showToast(`"${product.name}" is currently out of stock.`, 'error');
      return { ok: false };
    }

    const cart = syncAndValidateCart(false);
    const existing = cart.find((item) => item.productId === productId);
    const addQty = Math.max(1, parseInt(qty, 10) || 1);

    if (existing) {
      if (existing.quantity >= product.stock) {
        U.showToast(`Maximum available stock (${product.stock}) reached for "${product.name}".`, 'warning');
        return { ok: false };
      }
      const nextQty = Math.min(product.stock, existing.quantity + addQty);
      if (existing.quantity + addQty > product.stock) {
        U.showToast(`Only ${product.stock} unit(s) available; quantity capped at ${product.stock}.`, 'warning');
      } else {
        U.showToast(`Updated "${product.name}" quantity to ${nextQty}.`, 'success');
      }
      existing.quantity = nextQty;
    } else {
      const safeQty = Math.min(product.stock, addQty);
      cart.push({ productId, quantity: safeQty });
      U.showToast(`Added "${product.name}" to cart!`, 'success');
    }

    S.set(S.KEYS.CART, cart);
    if (global.ShopLayout) global.ShopLayout.updateHeaderBadges(true);
    return { ok: true };
  }

  function updateQuantity(productId, nextQty) {
    const product = S.getById(S.KEYS.PRODUCTS, productId);
    if (!product) {
      removeItem(productId);
      return;
    }
    const cart = syncAndValidateCart(false);
    const item = cart.find((it) => it.productId === productId);
    if (!item) return;

    if (nextQty <= 0) {
      removeItem(productId);
      return;
    }
    if (nextQty > product.stock) {
      item.quantity = product.stock;
      U.showToast(`Only ${product.stock} unit(s) available in stock.`, 'warning');
    } else {
      item.quantity = nextQty;
    }
    S.set(S.KEYS.CART, cart);
    if (global.ShopLayout) global.ShopLayout.updateHeaderBadges();
  }

  function removeItem(productId) {
    const cart = S.getAll(S.KEYS.CART).filter((it) => it.productId !== productId);
    S.set(S.KEYS.CART, cart);
    U.showToast('Item removed from cart.', 'info');
    if (global.ShopLayout) global.ShopLayout.updateHeaderBadges();
  }

  function clearCart() {
    S.set(S.KEYS.CART, []);
    S.remove(S.KEYS.APPLIED_COUPON);
    if (global.ShopLayout) global.ShopLayout.updateHeaderBadges();
  }

  /**
   * Validates and applies a coupon code.
   */
  function applyCoupon(rawCode) {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) {
      return { ok: false, message: 'Please enter a coupon code.' };
    }
    const currentApplied = S.get(S.KEYS.APPLIED_COUPON, null);
    if (currentApplied && currentApplied.toUpperCase() === code) {
      return { ok: false, message: `Coupon ${code} is already applied.` };
    }

    const coupons = S.getAll(S.KEYS.COUPONS);
    const coupon = coupons.find((c) => c.code.toUpperCase() === code);
    if (!coupon || !coupon.active) {
      return { ok: false, message: 'Invalid or expired coupon code.' };
    }

    const details = getCartDetails(false);
    if (details.subtotal < (Number(coupon.minOrder) || 0)) {
      const needed = coupon.minOrder - details.subtotal;
      return {
        ok: false,
        message: `Minimum order of ${U.formatCurrency(coupon.minOrder)} required. Add ${U.formatCurrency(needed)} more.`
      };
    }

    S.set(S.KEYS.APPLIED_COUPON, coupon.code);
    const benefit = computeCouponBenefit(coupon, details.subtotal, details.delivery);
    const saved = benefit.freeShipping ? details.deliveryRate : benefit.discount;
    return {
      ok: true,
      message: `${coupon.code} applied! You saved ${U.formatCurrency(saved)}.`
    };
  }

  function removeCoupon() {
    S.remove(S.KEYS.APPLIED_COUPON);
  }

  /**
   * Renders the full interactive cart.html page.
   */
  function renderCartPage() {
    const container = document.getElementById('cart-page-container');
    if (!container) return;

    const details = getCartDetails(true);

    if (details.items.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
          </div>
          <h2 class="empty-state-title">Your shopping cart is empty</h2>
          <p class="empty-state-text">Looks like you haven't added anything yet. Browse our curated catalog to find great deals.</p>
          <a href="shop.html" class="btn btn-primary btn-lg">Continue Shopping</a>
        </div>
      `;
      return;
    }

    const amountForFreeDelivery = Math.max(0, details.freeThreshold - details.subtotal);
    const couponMsgEl = document.getElementById('coupon-feedback');
    const prevCouponMsg = couponMsgEl ? couponMsgEl.dataset.msg || '' : '';
    const prevCouponType = couponMsgEl ? couponMsgEl.dataset.type || '' : '';

    container.innerHTML = `
      <div class="cart-layout">
        <div class="cart-list-card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:var(--space-3); padding-bottom:var(--space-3); border-bottom:1px solid var(--border);">
            <h2 style="font-size:var(--text-lg); font-weight:700;">Cart Items (${details.itemCount})</h2>
            <a href="shop.html" class="btn btn-outline btn-sm">+ Add More Items</a>
          </div>

          <div id="cart-items-list">
            ${details.items
              .map(({ product, quantity, lineTotal }) => {
                const imgSrc = U.resolveImagePath(product.image);
                const stockInfo = U.getStockStatus(product.stock);
                return `
                <div class="cart-item-row" data-product-id="${U.escapeHTML(product.id)}">
                  <a href="product-details.html?id=${encodeURIComponent(product.id)}">
                    <img class="cart-item-img" src="${U.escapeHTML(imgSrc)}" alt="${U.escapeHTML(product.name)}" onerror="this.src='assets/images/placeholder.svg'">
                  </a>
                  <div>
                    <a href="product-details.html?id=${encodeURIComponent(product.id)}" style="font-weight:700; display:block;">${U.escapeHTML(product.name)}</a>
                    <div style="font-size:var(--text-xs); color:var(--text-muted); margin-top:2px;">
                      Unit price: ${U.formatCurrency(product.price)} &bull; <span class="badge ${stockInfo.badgeClass}" style="font-size:10px;">${U.escapeHTML(stockInfo.label)}</span>
                    </div>
                  </div>
                  <div class="qty-stepper" aria-label="Quantity for ${U.escapeHTML(product.name)}">
                    <button type="button" class="qty-btn" data-action="dec" aria-label="Decrease quantity" ${quantity <= 1 ? 'disabled' : ''}>−</button>
                    <span class="qty-value">${quantity}</span>
                    <button type="button" class="qty-btn" data-action="inc" aria-label="Increase quantity" ${quantity >= product.stock ? 'disabled' : ''}>+</button>
                  </div>
                  <div class="cart-line-total" style="font-weight:800; min-width:90px; text-align:right;">
                    ${U.formatCurrency(lineTotal)}
                  </div>
                  <button type="button" class="btn btn-outline btn-sm cart-remove-btn" data-action="remove" aria-label="Remove ${U.escapeHTML(product.name)}">Remove</button>
                </div>`;
              })
              .join('')}
          </div>
        </div>

        <aside class="summary-card" aria-label="Order Summary">
          <h2 style="font-size:var(--text-lg); font-weight:700; margin-bottom:var(--space-3);">Order Summary</h2>
          ${
            amountForFreeDelivery > 0
              ? `<div style="background:var(--primary-light); color:var(--primary-dark); padding:10px 12px; border-radius:var(--radius-sm); font-size:var(--text-xs); margin-bottom:var(--space-3);">
                   Add <strong>${U.formatCurrency(amountForFreeDelivery)}</strong> more for <strong>FREE delivery</strong>!
                 </div>`
              : `<div style="background:var(--success-bg); color:var(--success); padding:10px 12px; border-radius:var(--radius-sm); font-size:var(--text-xs); margin-bottom:var(--space-3);">
                   ✓ You qualify for <strong>FREE delivery</strong>!
                 </div>`
          }

          <div class="summary-line">
            <span>Subtotal (${details.itemCount} items)</span>
            <strong>${U.formatCurrency(details.subtotal)}</strong>
          </div>
          <div class="summary-line">
            <span>Coupon Discount ${details.appliedCoupon ? `(${U.escapeHTML(details.appliedCoupon.code)})` : ''}</span>
            <strong style="color:var(--success);">−${U.formatCurrency(details.discount)}</strong>
          </div>
          <div class="summary-line">
            <span>Delivery Charges</span>
            <strong>${details.delivery === 0 ? '<span style="color:var(--success);">FREE</span>' : U.formatCurrency(details.delivery)}</strong>
          </div>
          <div class="summary-line summary-total">
            <span>Total Payable</span>
            <span style="color:var(--primary);">${U.formatCurrency(details.total)}</span>
          </div>

          <div style="margin-top:var(--space-4); padding-top:var(--space-4); border-top:1px solid var(--border);">
            <label for="coupon-code-input" class="form-label">Have a coupon code?</label>
            <div class="coupon-input-row">
              <input type="text" id="coupon-code-input" class="form-control" placeholder="e.g. WELCOME10" value="${details.appliedCoupon ? U.escapeHTML(details.appliedCoupon.code) : ''}">
              ${
                details.appliedCoupon
                  ? `<button type="button" id="remove-coupon-btn" class="btn btn-outline">Remove</button>`
                  : `<button type="button" id="apply-coupon-btn" class="btn btn-secondary">Apply</button>`
              }
            </div>
            <div id="coupon-feedback" class="form-hint" data-msg="${U.escapeHTML(prevCouponMsg)}" data-type="${U.escapeHTML(prevCouponType)}" style="margin-top:6px; color:${prevCouponType === 'error' ? 'var(--danger)' : prevCouponType === 'success' ? 'var(--success)' : 'var(--text-muted)'};">
              ${U.escapeHTML(prevCouponMsg) || 'Try: WELCOME10, SAVE20, or FREESHIP'}
            </div>
          </div>

          <button type="button" id="proceed-checkout-btn" class="btn btn-primary btn-lg btn-block" style="margin-top:var(--space-5);">
            Proceed to Checkout &rarr;
          </button>
        </aside>
      </div>
    `;

    // Event delegation for cart item controls
    const listEl = document.getElementById('cart-items-list');
    listEl.onclick = (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const row = btn.closest('[data-product-id]');
      if (!row) return;
      const pid = row.getAttribute('data-product-id');
      const action = btn.getAttribute('data-action');
      const currentEntry = details.items.find((i) => i.productId === pid);
      if (!currentEntry) return;

      if (action === 'inc') {
        updateQuantity(pid, currentEntry.quantity + 1);
        renderCartPage();
      } else if (action === 'dec') {
        updateQuantity(pid, currentEntry.quantity - 1);
        renderCartPage();
      } else if (action === 'remove') {
        removeItem(pid);
        renderCartPage();
      }
    };

    const applyBtn = document.getElementById('apply-coupon-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        const input = document.getElementById('coupon-code-input');
        const res = applyCoupon(input.value);
        if (res.ok) {
          U.showToast(res.message, 'success');
          renderCartPage();
          const fb = document.getElementById('coupon-feedback');
          if (fb) {
            fb.textContent = res.message;
            fb.style.color = 'var(--success)';
            fb.dataset.msg = res.message;
            fb.dataset.type = 'success';
          }
        } else {
          U.showToast(res.message, 'error');
          const fb = document.getElementById('coupon-feedback');
          if (fb) {
            fb.textContent = res.message;
            fb.style.color = 'var(--danger)';
            fb.dataset.msg = res.message;
            fb.dataset.type = 'error';
          }
        }
      });
    }

    const removeCouponBtn = document.getElementById('remove-coupon-btn');
    if (removeCouponBtn) {
      removeCouponBtn.addEventListener('click', () => {
        removeCoupon();
        U.showToast('Coupon removed.', 'info');
        renderCartPage();
      });
    }

    const checkoutBtn = document.getElementById('proceed-checkout-btn');
    checkoutBtn.addEventListener('click', () => {
      if (global.ShopAuth && !global.ShopAuth.isLoggedIn()) {
        U.showToast('Please log in to continue to checkout.', 'info');
        global.location.href = 'login.html?redirect=checkout';
        return;
      }
      global.location.href = 'checkout.html';
    });
  }

  global.ShopCart = {
    syncAndValidateCart,
    getCartDetails,
    getItemCount,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    applyCoupon,
    removeCoupon,
    renderCartPage
  };
})(window);
