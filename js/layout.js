/**
 * layout.js — Shared Storefront Header, Footer, Search Suggestions & Cart/Wishlist Badges
 * Purpose: Injects a consistent header and footer across all customer pages and keeps
 * navigation, search autocomplete, and badge counts synchronized across tabs.
 */
(function (global) {
  'use strict';

  const S = global.ShopStorage;
  const U = global.ShopUtils;

  function isActivePage(filename) {
    const path = global.location.pathname.replace(/\\/g, '/');
    const current = path.split('/').pop() || 'index.html';
    return current === filename ? 'active' : '';
  }

  function renderHeader() {
    const host = document.getElementById('site-header');
    if (!host) return;

    const categories = S.getAll(S.KEYS.CATEGORIES);
    const user = global.ShopAuth ? global.ShopAuth.getCurrentUser() : null;
    const base = U.getBasePath();
    const initialSearch = U.getQueryParam('search') || '';

    const catLinksHTML = categories
      .map(
        (c) => `
        <a class="nav-dropdown-item" href="${base}shop.html?category=${encodeURIComponent(c.name)}">
          <span>${U.escapeHTML(c.name)}</span>
          <span aria-hidden="true">&rsaquo;</span>
        </a>`
      )
      .join('');

    const authSectionHTML = user
      ? `
      <div class="profile-dropdown" id="profile-dropdown">
        <button type="button" class="profile-trigger" id="profile-trigger" aria-expanded="false" aria-haspopup="true">
          <span class="profile-avatar">${U.escapeHTML(user.name.charAt(0).toUpperCase())}</span>
          <span class="profile-name-label">${U.escapeHTML(user.name.split(' ')[0])}</span>
          <span aria-hidden="true">&#9662;</span>
        </button>
        <div class="profile-menu" role="menu">
          <a class="profile-menu-item" href="${base}profile.html?tab=details" role="menuitem">My Profile</a>
          <a class="profile-menu-item" href="${base}profile.html?tab=orders" role="menuitem">My Orders</a>
          <a class="profile-menu-item" href="${base}wishlist.html" role="menuitem">Wishlist</a>
          <button type="button" class="profile-menu-item danger" id="header-logout-btn" role="menuitem">Logout</button>
        </div>
      </div>`
      : `
      <div class="auth-header-links">
        <a href="${base}login.html" class="btn btn-outline btn-sm">Login</a>
        <a href="${base}register.html" class="btn btn-primary btn-sm">Register</a>
      </div>`;

    host.className = 'site-header';
    host.innerHTML = `
      <div class="container header-inner">
        <div class="header-left">
          <button type="button" class="hamburger-btn" id="mobile-menu-open" aria-label="Open menu">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>
          <a href="${base}index.html" class="brand-link" aria-label="ShopSphere Home">
            <img src="${base}assets/logo/logo.svg" alt="ShopSphere Logo">
          </a>
        </div>

        <nav class="main-nav" aria-label="Primary Navigation">
          <a href="${base}index.html" class="nav-link ${isActivePage('index.html')}">Home</a>
          <a href="${base}shop.html" class="nav-link ${isActivePage('shop.html')}">Shop</a>
          <div class="nav-dropdown" id="categories-dropdown">
            <button type="button" class="nav-link" style="border:none; background:transparent; cursor:pointer;" aria-haspopup="true" aria-expanded="false">
              Categories <span aria-hidden="true">&#9662;</span>
            </button>
            <div class="nav-dropdown-menu" role="menu">
              <a class="nav-dropdown-item" href="${base}shop.html"><strong>All Categories</strong><span>&rsaquo;</span></a>
              ${catLinksHTML}
            </div>
          </div>
        </nav>

        <div class="header-search">
          <form class="header-search-form" id="header-search-form" role="search">
            <label for="header-search-input" class="sr-only">Search products</label>
            <input type="search" id="header-search-input" class="header-search-input" placeholder="Search electronics, fashion, decor..." value="${U.escapeHTML(initialSearch)}" autocomplete="off">
            <button type="submit" class="header-search-btn" aria-label="Search">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            </button>
          </form>
          <div class="search-suggestions" id="search-suggestions" role="listbox"></div>
        </div>

        <div class="header-actions">
          <a href="${base}wishlist.html" class="header-icon-btn" aria-label="Wishlist">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
            <span class="icon-badge" id="wishlist-badge" aria-live="polite">0</span>
          </a>
          <a href="${base}cart.html" class="header-icon-btn" aria-label="Shopping Cart">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
            <span class="icon-badge" id="cart-badge" aria-live="polite">0</span>
          </a>
          ${authSectionHTML}
        </div>
      </div>

      <!-- Mobile Drawer -->
      <div class="mobile-drawer-overlay" id="mobile-drawer-overlay"></div>
      <aside class="mobile-drawer" id="mobile-drawer" aria-label="Mobile Navigation">
        <div class="mobile-drawer-header">
          <img src="${base}assets/logo/logo.svg" alt="ShopSphere" style="height:32px;">
          <button type="button" class="btn btn-outline btn-icon" id="mobile-menu-close" aria-label="Close menu">&times;</button>
        </div>
        <a href="${base}index.html" class="nav-link">Home</a>
        <a href="${base}shop.html" class="nav-link">Shop All</a>
        <div style="font-size:var(--text-xs); font-weight:700; color:var(--text-muted); text-transform:uppercase; padding-inline:var(--space-3); margin-top:var(--space-2);">Categories</div>
        ${categories
          .map(
            (c) =>
              `<a href="${base}shop.html?category=${encodeURIComponent(c.name)}" class="nav-link">${U.escapeHTML(c.name)}</a>`
          )
          .join('')}
        <hr style="border:none; border-top:1px solid var(--border); margin-block:var(--space-2);">
        <a href="${base}wishlist.html" class="nav-link">Wishlist</a>
        <a href="${base}cart.html" class="nav-link">Cart</a>
        ${
          user
            ? `<a href="${base}profile.html" class="nav-link">My Profile &amp; Orders</a>`
            : `<a href="${base}login.html" class="nav-link">Login</a><a href="${base}register.html" class="nav-link">Create Account</a>`
        }
        <a href="${base}admin/login.html" class="nav-link" style="color:var(--primary);">Admin Portal</a>
      </aside>
    `;

    bindHeaderEvents(base);
    updateHeaderBadges(false);
  }

  function bindHeaderEvents(base) {
    // Mobile drawer
    const openBtn = document.getElementById('mobile-menu-open');
    const closeBtn = document.getElementById('mobile-menu-close');
    const drawer = document.getElementById('mobile-drawer');
    const overlay = document.getElementById('mobile-drawer-overlay');

    const toggleDrawer = (open) => {
      if (!drawer || !overlay) return;
      drawer.classList.toggle('open', open);
      overlay.classList.toggle('open', open);
    };

    if (openBtn) openBtn.addEventListener('click', () => toggleDrawer(true));
    if (closeBtn) closeBtn.addEventListener('click', () => toggleDrawer(false));
    if (overlay) overlay.addEventListener('click', () => toggleDrawer(false));

    // Profile dropdown
    const profDropdown = document.getElementById('profile-dropdown');
    const profTrigger = document.getElementById('profile-trigger');
    if (profDropdown && profTrigger) {
      profTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = profDropdown.classList.toggle('open');
        profTrigger.setAttribute('aria-expanded', String(isOpen));
      });
      document.addEventListener('click', () => {
        profDropdown.classList.remove('open');
        profTrigger.setAttribute('aria-expanded', 'false');
      });
    }

    const logoutBtn = document.getElementById('header-logout-btn');
    if (logoutBtn && global.ShopAuth) {
      logoutBtn.addEventListener('click', () => global.ShopAuth.logout(true));
    }

    // Search submit & live suggestions (up to 5 products)
    const searchForm = document.getElementById('header-search-form');
    const searchInput = document.getElementById('header-search-input');
    const suggestionsBox = document.getElementById('search-suggestions');

    if (searchForm && searchInput) {
      searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const term = searchInput.value.trim();
        global.location.href = term
          ? `${base}shop.html?search=${encodeURIComponent(term)}`
          : `${base}shop.html`;
      });

      const renderSuggestions = U.debounce(() => {
        const q = searchInput.value.trim().toLowerCase();
        if (q.length < 2) {
          suggestionsBox.classList.remove('open');
          suggestionsBox.innerHTML = '';
          return;
        }
        const products = S.getAll(S.KEYS.PRODUCTS);
        const matches = products
          .filter(
            (p) =>
              p.name.toLowerCase().includes(q) ||
              p.category.toLowerCase().includes(q) ||
              (Array.isArray(p.tags) && p.tags.some((t) => t.toLowerCase().includes(q)))
          )
          .slice(0, 5);

        if (matches.length === 0) {
          suggestionsBox.innerHTML = `<div style="padding:12px 14px; font-size:var(--text-sm); color:var(--text-muted);">No matching products found.</div>`;
          suggestionsBox.classList.add('open');
          return;
        }

        suggestionsBox.innerHTML = matches
          .map(
            (p) => `
            <a class="suggestion-item" href="${base}product-details.html?id=${encodeURIComponent(p.id)}">
              <img class="suggestion-thumb" src="${U.escapeHTML(U.resolveImagePath(p.image))}" alt="${U.escapeHTML(p.name)}" onerror="this.src='${base}assets/images/placeholder.svg'">
              <div class="suggestion-meta">
                <div class="suggestion-title">${U.escapeHTML(p.name)}</div>
                <div class="suggestion-sub">${U.escapeHTML(p.category)} &bull; ${U.formatCurrency(p.price)}</div>
              </div>
            </a>`
          )
          .join('');
        suggestionsBox.classList.add('open');
      }, 200);

      searchInput.addEventListener('input', renderSuggestions);
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.header-search')) {
          suggestionsBox.classList.remove('open');
        }
      });
    }
  }

  function renderFooter() {
    const host = document.getElementById('site-footer');
    if (!host) return;

    const settings = S.get(S.KEYS.SETTINGS, {});
    const storeName = (settings && settings.storeName) || 'ShopSphere';
    const categories = S.getAll(S.KEYS.CATEGORIES);
    const base = U.getBasePath();

    host.className = 'site-footer';
    host.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <a href="${base}index.html" style="display:inline-flex; align-items:center; gap:10px; margin-bottom:var(--space-3);">
              <img src="${base}assets/logo/logo-mark.svg" alt="${U.escapeHTML(storeName)} Mark" style="width:36px; height:36px;">
              <span style="font-size:1.35rem; font-weight:800; color:#ffffff;">${U.escapeHTML(storeName)}</span>
            </a>
            <p style="font-size:var(--text-sm); color:#cbd5e1; max-width:300px; line-height:1.6;">
              Your smart everyday storefront for curated electronics, fashion, home essentials, beauty, and sports gear across India.
            </p>
            <div class="footer-social" aria-label="Social Media">
              <a href="https://github.com" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>
              </a>
            </div>
          </div>

          <div>
            <h3 class="footer-heading">Quick Links</h3>
            <ul class="footer-links">
              <li><a href="${base}index.html">Home</a></li>
              <li><a href="${base}shop.html">All Products</a></li>
              <li><a href="${base}cart.html">Shopping Cart</a></li>
              <li><a href="${base}wishlist.html">My Wishlist</a></li>
              <li><a href="${base}admin/login.html">Admin Dashboard</a></li>
            </ul>
          </div>

          <div>
            <h3 class="footer-heading">Categories</h3>
            <ul class="footer-links">
              ${categories
                .slice(0, 6)
                .map(
                  (c) =>
                    `<li><a href="${base}shop.html?category=${encodeURIComponent(c.name)}">${U.escapeHTML(c.name)}</a></li>`
                )
                .join('')}
            </ul>
          </div>

          <div>
            <h3 class="footer-heading">Customer Care</h3>
            <ul class="footer-links">
              <li><a href="${base}profile.html?tab=orders">Track My Orders</a></li>
              <li><a href="${base}profile.html?tab=details">Account Settings</a></li>
              <li><a href="mailto:support@shopsphere.demo">support@shopsphere.demo</a></li>
              <li style="font-size:var(--text-sm); color:#cbd5e1;">+91 80 4567 8900 (Demo)</li>
              <li style="font-size:var(--text-sm); color:#cbd5e1;">Bengaluru, Karnataka, India</li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <span>&copy; ${new Date().getFullYear()} ${U.escapeHTML(storeName)}. MCA Semester 1 Web Development Project.</span>
          <span>Demo authentication stored in LocalStorage. Not production-grade security.</span>
        </div>
      </div>
    `;
  }

  function initBackToTop() {
    if (document.getElementById('ss-back-to-top')) return;
    const btn = document.createElement('button');
    btn.id = 'ss-back-to-top';
    btn.className = 'back-to-top no-print';
    btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = '&uarr;';
    btn.addEventListener('click', () => global.scrollTo({ top: 0, behavior: 'smooth' }));
    document.body.appendChild(btn);

    global.addEventListener('scroll', () => {
      btn.classList.toggle('visible', global.scrollY > 320);
    });
  }

  function updateHeaderBadges(pulseCart = false) {
    const cartBadge = document.getElementById('cart-badge');
    const wishBadge = document.getElementById('wishlist-badge');
    if (cartBadge && global.ShopCart) {
      cartBadge.textContent = String(global.ShopCart.getItemCount());
      if (pulseCart) {
        cartBadge.classList.remove('pulse');
        void cartBadge.offsetWidth;
        cartBadge.classList.add('pulse');
      }
    }
    if (wishBadge && global.ShopWishlist) {
      wishBadge.textContent = String(global.ShopWishlist.getWishlistIds().length);
    }
  }

  function initStorefrontLayout() {
    renderHeader();
    renderFooter();
    initBackToTop();
  }

  // Sync badges across browser tabs and same-tab storage writes
  global.addEventListener('storage', (e) => {
    if (e.key && e.key.startsWith('shopsphere_')) {
      updateHeaderBadges(false);
    }
  });
  global.addEventListener('shopsphere:storage', () => updateHeaderBadges(false));

  document.addEventListener('DOMContentLoaded', initStorefrontLayout);

  global.ShopLayout = {
    renderHeader,
    renderFooter,
    updateHeaderBadges
  };
})(window);
