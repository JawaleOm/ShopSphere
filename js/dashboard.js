/**
 * dashboard.js — Admin Dashboard Overview KPIs, Chart.js Visualizations & Summary Lists
 */
(function (global) {
  'use strict';

  const S = global.ShopStorage;
  const U = global.ShopUtils;

  function getLast6MonthBuckets() {
    const buckets = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.push({
        year: d.getFullYear(),
        month: d.getMonth(),
        label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        revenue: 0,
        orders: 0
      });
    }
    return buckets;
  }

  function initDashboard() {
    if (!global.AdminCommon.initAdminShell('dashboard', 'Dashboard Overview')) return;

    const products = S.getAll(S.KEYS.PRODUCTS);
    const orders = S.getAll(S.KEYS.ORDERS);
    const users = S.getAll(S.KEYS.USERS);
    const settings = S.get(S.KEYS.SETTINGS, { lowStockThreshold: 5 });
    const lowThreshold = Number(settings && settings.lowStockThreshold) || 5;

    const nonCancelledOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalRevenue = nonCancelledOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
    const lowStockProducts = products.filter((p) => Number(p.stock) <= lowThreshold).length;

    const statsMount = document.getElementById('dashboard-stats-grid');
    if (statsMount) {
      const cards = [
        { label: 'Total Revenue', value: U.formatCurrency(totalRevenue), icon: '₹', bg: 'var(--primary-light)', color: 'var(--primary)' },
        { label: 'Total Orders', value: String(orders.length), icon: '📦', bg: 'var(--info-bg)', color: 'var(--info)' },
        { label: 'Total Products', value: String(products.length), icon: '🏷️', bg: '#f3e8ff', color: 'var(--secondary)' },
        { label: 'Total Customers', value: String(users.length), icon: '👥', bg: 'var(--success-bg)', color: 'var(--success)' },
        { label: 'Pending Orders', value: String(pendingOrders), icon: '⏳', bg: 'var(--warning-bg)', color: '#b45309' },
        { label: 'Low Stock Alerts', value: String(lowStockProducts), icon: '⚠️', bg: 'var(--danger-bg)', color: 'var(--danger)' }
      ];

      statsMount.innerHTML = cards
        .map(
          (c) => `
          <div class="stat-card">
            <div class="stat-card-top">
              <span class="stat-card-label">${U.escapeHTML(c.label)}</span>
              <span class="stat-card-icon" style="background:${c.bg};color:${c.color};font-weight:800;">${c.icon}</span>
            </div>
            <div class="stat-card-value">${U.escapeHTML(c.value)}</div>
          </div>`
        )
        .join('');
    }

    renderCharts(orders, products);

    // Recent Orders
    const recentOrdersBody = document.getElementById('dash-recent-orders-body');
    if (recentOrdersBody) {
      const latestOrders = [...orders]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 6);

      recentOrdersBody.innerHTML = latestOrders.length
        ? latestOrders
            .map(
              (o) => `
              <tr>
                <td><strong>${U.escapeHTML(o.id)}</strong></td>
                <td>${U.escapeHTML(o.customer && o.customer.name)}</td>
                <td>${U.formatDate(o.createdAt)}</td>
                <td><strong>${U.formatCurrency(o.total)}</strong></td>
                <td><span class="badge ${U.getOrderStatusBadge(o.status)}">${U.escapeHTML(o.status)}</span></td>
              </tr>`
            )
            .join('')
        : '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">No orders yet.</td></tr>';
    }

    // Top-Selling Products
    const topProductsMount = document.getElementById('dash-top-products-list');
    if (topProductsMount) {
      const salesMap = {};
      nonCancelledOrders.forEach((o) => {
        (o.items || []).forEach((it) => {
          if (!salesMap[it.productId]) {
            salesMap[it.productId] = { productId: it.productId, name: it.name, image: it.image, units: 0, revenue: 0 };
          }
          salesMap[it.productId].units += Number(it.quantity) || 0;
          salesMap[it.productId].revenue += (Number(it.price) || 0) * (Number(it.quantity) || 0);
        });
      });

      const topList = Object.values(salesMap).sort((a, b) => b.units - a.units).slice(0, 5);
      topProductsMount.innerHTML = topList.length
        ? topList
            .map((item) => {
              const liveProd = products.find((p) => p.id === item.productId);
              const imgSrc = U.resolveImagePath((liveProd && liveProd.image) || item.image);
              return `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding-block:10px;border-bottom:1px solid var(--border);">
                  <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                    <img src="${U.escapeHTML(imgSrc)}" alt="${U.escapeHTML(item.name)}" class="admin-thumb"
                         onerror="this.onerror=null;this.src='../assets/images/placeholder.svg'">
                    <div style="min-width:0;">
                      <div style="font-size:var(--text-sm);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${U.escapeHTML(item.name)}</div>
                      <div style="font-size:var(--text-xs);color:var(--text-muted);">${U.formatCurrency(item.revenue)}</div>
                    </div>
                  </div>
                  <span class="badge badge-info">${item.units} sold</span>
                </div>`;
            })
            .join('')
        : '<p style="color:var(--text-muted);font-size:var(--text-sm);">No sales recorded yet.</p>';
    }

    // Recent Customer Registrations
    const recentUsersBody = document.getElementById('dash-recent-customers-body');
    if (recentUsersBody) {
      const latestUsers = [...users]
        .sort((a, b) => new Date(b.registeredAt) - new Date(a.registeredAt))
        .slice(0, 5);

      recentUsersBody.innerHTML = latestUsers.length
        ? latestUsers
            .map(
              (u) => `
              <tr>
                <td><strong>${U.escapeHTML(u.name)}</strong></td>
                <td>${U.escapeHTML(u.email)}</td>
                <td>${U.formatDate(u.registeredAt)}</td>
              </tr>`
            )
            .join('')
        : '<tr><td colspan="3" style="text-align:center;color:var(--text-muted);">No customers yet.</td></tr>';
    }
  }

  function renderCharts(orders, products) {
    const buckets = getLast6MonthBuckets();
    orders.forEach((o) => {
      const d = new Date(o.createdAt);
      const b = buckets.find((x) => x.year === d.getFullYear() && x.month === d.getMonth());
      if (b) {
        b.orders += 1;
        if (o.status !== 'Cancelled') b.revenue += Number(o.total) || 0;
      }
    });

    const statusCounts = { Pending: 0, Processing: 0, Shipped: 0, Delivered: 0, Cancelled: 0 };
    orders.forEach((o) => {
      if (Object.prototype.hasOwnProperty.call(statusCounts, o.status)) statusCounts[o.status] += 1;
    });

    const prodCatMap = {};
    products.forEach((p) => { prodCatMap[p.id] = p.category; });
    const catSales = {};
    orders
      .filter((o) => o.status !== 'Cancelled')
      .forEach((o) => {
        (o.items || []).forEach((it) => {
          const cat = prodCatMap[it.productId] || 'Other';
          catSales[cat] = (catSales[cat] || 0) + (Number(it.price) || 0) * (Number(it.quantity) || 0);
        });
      });

    if (typeof global.Chart === 'undefined') {
      document.querySelectorAll('.chart-canvas-wrap').forEach((wrap) => {
        wrap.innerHTML = `<div style="height:100%;display:flex;align-items:center;justify-content:center;color:var(--text-muted);font-size:var(--text-sm);text-align:center;padding:16px;">
          Chart.js CDN unavailable offline. All live metrics and tables remain active.
        </div>`;
      });
      return;
    }

    const labels = buckets.map((b) => b.label);

    const revCtx = document.getElementById('chart-revenue-trend');
    if (revCtx) {
      new global.Chart(revCtx, {
        type: 'line',
        data: {
          labels,
          datasets: [{
            label: 'Revenue (₹)',
            data: buckets.map((b) => b.revenue),
            borderColor: '#3f2fa8',
            backgroundColor: 'rgba(63, 47, 168, 0.12)',
            fill: true,
            tension: 0.35
          }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });
    }

    const salesCtx = document.getElementById('chart-monthly-sales');
    if (salesCtx) {
      new global.Chart(salesCtx, {
        type: 'bar',
        data: {
          labels,
          datasets: [{ label: 'Orders', data: buckets.map((b) => b.orders), backgroundColor: '#7c3aed', borderRadius: 6 }]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
      });
    }

    const statusCtx = document.getElementById('chart-order-status');
    if (statusCtx) {
      new global.Chart(statusCtx, {
        type: 'doughnut',
        data: {
          labels: Object.keys(statusCounts),
          datasets: [{ data: Object.values(statusCounts), backgroundColor: ['#f59e0b', '#2563eb', '#3f2fa8', '#16a34a', '#dc2626'] }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });
    }

    const catCtx = document.getElementById('chart-category-sales');
    if (catCtx) {
      new global.Chart(catCtx, {
        type: 'pie',
        data: {
          labels: Object.keys(catSales),
          datasets: [{ data: Object.values(catSales), backgroundColor: ['#3f2fa8', '#7c3aed', '#5eead4', '#60a5fa', '#f59e0b', '#16a34a'] }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });
    }
  }

  global.AdminDashboard = { initDashboard };
})(window);
