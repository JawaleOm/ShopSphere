/**
 * wishlist.js — Customer & Guest Wishlist Management
 * Purpose: Manages per-user and guest wishlist product IDs, merges guest items
 * upon login, and renders the wishlist.html page.
 */
(function (global) {
  'use strict';

  const S = global.ShopStorage;
  const U = global.ShopUtils;

  function getOwnerKey() {
    const userId = S.get(S.KEYS.CURRENT_USER, null);
    return userId || 'guest';
  }

  function getWishlistMap() {
    const map = S.get(S.KEYS.WISHLIST, {});
    return map && typeof map === 'object' && !Array.isArray(map) ? map : {};
  }

  /**
   * Returns valid product IDs saved by the current user or guest.
   */
  function getWishlistIds() {
    const map = getWishlistMap();
    const rawIds = Array.isArray(map[getOwnerKey()]) ? map[getOwnerKey()] : [];
    const products = S.getAll(S.KEYS.PRODUCTS);
    const validSet = new Set(products.map((p) => p.id));
    const filtered = rawIds.filter((id) => validSet.has(id));
    if (filtered.length !== rawIds.length) {
      map[getOwnerKey()] = filtered;
      S.set(S.KEYS.WISHLIST, map);
    }
    return filtered;
  }

  function isInWishlist(productId) {
    return getWishlistIds().includes(productId);
  }

  function toggle(productId) {
    const map = getWishlistMap();
    const key = getOwnerKey();
    const current = Array.isArray(map[key]) ? [...map[key]] : [];
    const idx = current.indexOf(productId);
    let added = false;

    if (idx >= 0) {
      current.splice(idx, 1);
      U.showToast('Removed from wishlist.', 'info');
    } else {
      current.push(productId);
      added = true;
      U.showToast('Saved to wishlist!', 'success');
    }

    map[key] = current;
    S.set(S.KEYS.WISHLIST, map);
    if (global.ShopLayout) global.ShopLayout.updateHeaderBadges();
    return { added, count: current.length };
  }

  function remove(productId) {
    const map = getWishlistMap();
    const key = getOwnerKey();
    const current = Array.isArray(map[key]) ? map[key] : [];
    map[key] = current.filter((id) => id !== productId);
    S.set(S.KEYS.WISHLIST, map);
    if (global.ShopLayout) global.ShopLayout.updateHeaderBadges();
  }

  /**
   * Merges guest wishlist items into a user's wishlist when they log in or register.
   */
  function mergeGuestToUser(userId) {
    if (!userId) return;
    const map = getWishlistMap();
    const guestIds = Array.isArray(map.guest) ? map.guest : [];
    if (guestIds.length === 0) return;

    const userIds = Array.isArray(map[userId]) ? map[userId] : [];
    const merged = Array.from(new Set([...userIds, ...guestIds]));
    map[userId] = merged;
    delete map.guest;
    S.set(S.KEYS.WISHLIST, map);
  }

  /**
   * Removes a deleted product ID from every user's wishlist.
   */
  function removeProductFromAllWishlists(productId) {
    const map = getWishlistMap();
    let changed = false;
    Object.keys(map).forEach((owner) => {
      if (Array.isArray(map[owner]) && map[owner].includes(productId)) {
        map[owner] = map[owner].filter((id) => id !== productId);
        changed = true;
      }
    });
    if (changed) S.set(S.KEYS.WISHLIST, map);
  }

  /**
   * Renders the wishlist.html grid using event delegation.
   */
  function renderWishlistPage() {
    const container = document.getElementById('wishlist-container');
    if (!container) return;

    const ids = getWishlistIds();
    const products = S.getAll(S.KEYS.PRODUCTS);
    const savedProducts = ids
      .map((id) => products.find((p) => p.id === id))
      .filter(Boolean);

    if (savedProducts.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon" aria-hidden="true">♡</div>
          <h2 class="empty-state-title">Your wishlist is empty</h2>
          <p class="empty-state-text">Save products you love by clicking the heart icon while browsing our catalog.</p>
          <a href="shop.html" class="btn btn-primary">Explore Products</a>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="product-grid">
        ${savedProducts
          .map((p) => {
            const stockInfo = U.getStockStatus(p.stock);
            const imgSrc = U.resolveImagePath(p.image);
            return `
            <article class="product-card" data-product-id="${U.escapeHTML(p.id)}">
              <div class="product-card-media" data-action="view">
                <img src="${U.escapeHTML(imgSrc)}" alt="${U.escapeHTML(p.name)}" loading="lazy" onerror="this.src='assets/images/placeholder.svg'">
                ${p.discountPercent > 0 ? `<div class="product-card-badges"><span class="badge badge-discount">-${p.discountPercent}%</span></div>` : ''}
                <button type="button" class="wishlist-toggle-btn active" data-action="remove-wishlist" aria-label="Remove ${U.escapeHTML(p.name)} from wishlist">♥</button>
              </div>
              <div class="product-card-body">
                <span class="product-card-category">${U.escapeHTML(p.category)}</span>
                <h3 class="product-card-title" data-action="view">${U.escapeHTML(p.name)}</h3>
                <div><span class="badge ${stockInfo.badgeClass}">${U.escapeHTML(stockInfo.label)}</span></div>
                <div class="product-price-group">
                  <span class="product-price">${U.formatCurrency(p.price)}</span>
                  ${p.originalPrice > p.price ? `<span class="product-original-price">${U.formatCurrency(p.originalPrice)}</span>` : ''}
                </div>
                <div class="product-card-footer">
                  <button type="button" class="btn btn-primary btn-sm" style="flex:1" data-action="move-to-cart" ${p.stock <= 0 ? 'disabled' : ''}>
                    ${p.stock <= 0 ? 'Out of Stock' : 'Move to Cart'}
                  </button>
                  <button type="button" class="btn btn-outline btn-sm" data-action="remove-wishlist">Remove</button>
                </div>
              </div>
            </article>`;
          })
          .join('')}
      </div>
    `;

    container.onclick = (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const card = btn.closest('[data-product-id]');
      if (!card) return;
      const pid = card.getAttribute('data-product-id');
      const action = btn.getAttribute('data-action');

      if (action === 'view') {
        global.location.href = `product-details.html?id=${encodeURIComponent(pid)}`;
      } else if (action === 'remove-wishlist') {
        remove(pid);
        U.showToast('Removed from wishlist.', 'info');
        renderWishlistPage();
      } else if (action === 'move-to-cart') {
        if (global.ShopCart) {
          const res = global.ShopCart.addItem(pid, 1);
          if (res.ok) {
            remove(pid);
            renderWishlistPage();
          }
        }
      }
    };
  }

  global.ShopWishlist = {
    getWishlistIds,
    isInWishlist,
    toggle,
    remove,
    mergeGuestToUser,
    removeProductFromAllWishlists,
    renderWishlistPage
  };
})(window);
