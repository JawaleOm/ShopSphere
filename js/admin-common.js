/**
 * admin-common.js — Admin Auth Guard, Fixed Sidebar & Topbar Shell
 * Purpose: Protects every admin page from unauthorized access (customer sessions
 * cannot grant admin access), renders the SaaS sidebar & topbar with live
 * notification counts, and handles mobile drawer navigation.
 */
(function (global) {
  'use strict';

  const S = global.ShopStorage;
  const U = global.ShopUtils;

  const ADMIN_ICONS = {
    dashboard: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
    products: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
    categories: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    orders: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>',
    customers: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    inventory: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    reports: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    settings: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    store: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
    logout: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>'
  };

  function getAdminSession() {
    return global.ShopAuth ? global.ShopAuth.getAdminSession() : null;
  }

  function requireAdmin() {
    const session = getAdminSession();
    if (!session) {
      global.location.replace('login.html');
      return null;
    }
    return session;
  }

  function getNotificationCounts() {
    const settings = S.get(S.KEYS.SETTINGS, { lowStockThreshold: 5 });
    const threshold = Number(settings && settings.lowStockThreshold) || 5;
    const products = S.getAll(S.KEYS.PRODUCTS);
    const orders = S.getAll(S.KEYS.ORDERS);

    const lowStock = products.filter((p) => Number(p.stock) <= threshold).length;
    const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
    return { lowStock, pendingOrders, total: lowStock + pendingOrders };
  }

  function initAdminShell(activeKey, pageTitle) {
    const session = requireAdmin();
    if (!session) return null;

    const navItems = [
      { key: 'dashboard', label: 'Dashboard Overview', href: 'dashboard.html' },
      { key: 'products', label: 'Products', href: 'products.html' },
      { key: 'categories', label: 'Categories', href: 'categories.html' },
      { key: 'orders', label: 'Orders', href: 'orders.html' },
      { key: 'customers', label: 'Customers', href: 'customers.html' },
      { key: 'inventory', label: 'Inventory', href: 'inventory.html' },
      { key: 'reports', label: 'Reports', href: 'reports.html' },
      { key: 'settings', label: 'Settings', href: 'settings.html' }
    ];

    const counts = getNotificationCounts();
    const sidebarMount = document.getElementById('admin-sidebar-mount');
    const topbarMount = document.getElementById('admin-topbar-mount');

    if (sidebarMount) {
      sidebarMount.innerHTML = `
        <div class="admin-overlay" id="admin-overlay"></div>
        <aside class="admin-sidebar" id="admin-sidebar" aria-label="Admin Navigation">
          <div class="admin-sidebar-header">
            <a href="dashboard.html" style="display:flex;align-items:center;gap:10px;">
              <img src="../assets/logo/logo-mark.svg" alt="ShopSphere" style="width:34px;height:34px;">
              <span style="font-size:1.1rem;font-weight:800;color:#ffffff;">ShopSphere</span>
            </a>
            <span class="admin-sidebar-badge">Admin</span>
          </div>

          <nav class="admin-nav">
            ${navItems
              .map(
                (item) => `
              <a href="${item.href}" class="admin-nav-item ${activeKey === item.key ? 'active' : ''}">
                ${ADMIN_ICONS[item.key] || ''}
                <span>${U.escapeHTML(item.label)}</span>
              </a>`
              )
              .join('')}
          </nav>

          <div class="admin-sidebar-footer" style="display:flex;flex-direction:column;gap:4px;">
            <a href="../index.html" class="admin-nav-item">
              ${ADMIN_ICONS.store}
              <span>Storefront</span>
            </a>
            <button type="button" class="admin-nav-item" data-admin-logout style="color:#fca5a5;">
              ${ADMIN_ICONS.logout}
              <span>Logout</span>
            </button>
          </div>
        </aside>
      `;
    }

    if (topbarMount) {
      topbarMount.innerHTML = `
        <header class="admin-topbar">
          <div class="admin-topbar-left">
            <button type="button" class="admin-menu-btn" id="admin-sidebar-open" aria-label="Open navigation">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
            <h1 class="admin-page-title">${U.escapeHTML(pageTitle)}</h1>
          </div>

          <div class="admin-topbar-right">
            <div class="admin-notif-wrap" id="admin-notif-wrap">
              <button type="button" class="header-icon-btn" id="admin-notif-btn" aria-label="Store Notifications">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                <span class="icon-badge" id="admin-notif-badge" style="display:${counts.total > 0 ? 'inline-flex' : 'none'};">${counts.total}</span>
              </button>
              <div class="admin-notif-menu">
                <div style="font-size:var(--text-xs);font-weight:700;text-transform:uppercase;color:var(--text-muted);padding:4px 8px 8px;">Notifications</div>
                <a href="inventory.html" class="nav-dropdown-item">
                  <span>Low / Out-of-Stock</span>
                  <span class="badge ${counts.lowStock > 0 ? 'badge-warning' : 'badge-success'}">${counts.lowStock}</span>
                </a>
                <a href="orders.html" class="nav-dropdown-item">
                  <span>Pending Orders</span>
                  <span class="badge ${counts.pendingOrders > 0 ? 'badge-info' : 'badge-success'}">${counts.pendingOrders}</span>
                </a>
              </div>
            </div>

            <div class="profile-dropdown" id="admin-profile-dropdown">
              <button type="button" class="profile-trigger" id="admin-profile-trigger" aria-haspopup="true">
                <span class="profile-avatar">A</span>
                <span class="profile-name-label">Admin</span>
                <span aria-hidden="true">&#9662;</span>
              </button>
              <div class="profile-menu">
                <div style="padding:8px 12px;font-size:var(--text-xs);color:var(--text-muted);">${U.escapeHTML(session.email)}</div>
                <a href="settings.html" class="profile-menu-item">Store Settings</a>
                <a href="../index.html" class="profile-menu-item">View Storefront</a>
                <button type="button" class="profile-menu-item danger" data-admin-logout>Logout</button>
              </div>
            </div>
          </div>
        </header>
      `;
    }

    const sidebar = document.getElementById('admin-sidebar');
    const overlay = document.getElementById('admin-overlay');
    const openBtn = document.getElementById('admin-sidebar-open');
    if (openBtn && sidebar && overlay) {
      openBtn.addEventListener('click', () => {
        sidebar.classList.add('open');
        overlay.classList.add('open');
      });
      overlay.addEventListener('click', () => {
        sidebar.classList.remove('open');
        overlay.classList.remove('open');
      });
    }

    const notifWrap = document.getElementById('admin-notif-wrap');
    const notifBtn = document.getElementById('admin-notif-btn');
    if (notifWrap && notifBtn) {
      notifBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        notifWrap.classList.toggle('open');
      });
    }

    const profDrop = document.getElementById('admin-profile-dropdown');
    const profBtn = document.getElementById('admin-profile-trigger');
    if (profDrop && profBtn) {
      profBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        profDrop.classList.toggle('open');
      });
    }

    document.addEventListener('click', () => {
      if (notifWrap) notifWrap.classList.remove('open');
      if (profDrop) profDrop.classList.remove('open');
    });

    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-admin-logout]')) {
        global.ShopAuth.adminLogout();
      }
    });

    return session;
  }

  function refreshTopbarNotifications() {
    const badge = document.getElementById('admin-notif-badge');
    if (!badge) return;
    const counts = getNotificationCounts();
    badge.textContent = String(counts.total);
    badge.style.display = counts.total > 0 ? 'inline-flex' : 'none';
  }

  global.AdminCommon = {
    getAdminSession,
    requireAdmin,
    initAdminShell,
    refreshTopbarNotifications
  };
})(window);
