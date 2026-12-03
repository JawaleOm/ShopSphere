/**
 * admin-reports.js — Date-Range Sales Reports, Category Breakdown & CSV Exports
 */
(function (global) {
  'use strict';

  const S = global.ShopStorage;
  const U = global.ShopUtils;

  function downloadCSV(filename, rows) {
    const csvContent = rows
      .map((row) =>
        row.map((cell) => `"${String(cell === null || cell === undefined ? '' : cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function initAdminReports() {
    if (!global.AdminCommon.initAdminShell('reports', 'Sales & Analytics Reports')) return;

    const fromEl = document.getElementById('rep-date-from');
    const toEl = document.getElementById('rep-date-to');
    const summaryEl = document.getElementById('rep-summary-cards');
    const catBody = document.getElementById('rep-category-tbody');
    const payBody = document.getElementById('rep-payment-tbody');
    const statusBody = document.getElementById('rep-status-tbody');
    const topBody = document.getElementById('rep-top-tbody');

    const today = new Date();
    const past = new Date();
    past.setDate(today.getDate() - 180);
    if (fromEl && !fromEl.value) fromEl.value = past.toISOString().slice(0, 10);
    if (toEl && !toEl.value) toEl.value = today.toISOString().slice(0, 10);

    function getFilteredOrders() {
      const orders = S.getAll(S.KEYS.ORDERS);
      const fromVal = fromEl && fromEl.value ? new Date(fromEl.value + 'T00:00:00') : null;
      const toVal = toEl && toEl.value ? new Date(toEl.value + 'T23:59:59') : null;
      return orders.filter((o) => {
        const d = new Date(o.createdAt);
        if (fromVal && d < fromVal) return false;
        if (toVal && d > toVal) return false;
        return true;
      });
    }

    function render() {
      const orders = getFilteredOrders();
      const products = S.getAll(S.KEYS.PRODUCTS);
      const validOrders = orders.filter((o) => o.status !== 'Cancelled');

      const grossRevenue = validOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
      const totalDiscount = validOrders.reduce((s, o) => s + (Number(o.discount) || 0), 0);
      const avgOrder = validOrders.length > 0 ? Math.round(grossRevenue / validOrders.length) : 0;

      if (summaryEl) {
        summaryEl.innerHTML = `
          <div class="stat-card"><span class="stat-card-label">Orders in Range</span><div class="stat-card-value">${orders.length}</div></div>
          <div class="stat-card"><span class="stat-card-label">Net Revenue</span><div class="stat-card-value">${U.formatCurrency(grossRevenue)}</div></div>
          <div class="stat-card"><span class="stat-card-label">Avg Order Value</span><div class="stat-card-value">${U.formatCurrency(avgOrder)}</div></div>
          <div class="stat-card"><span class="stat-card-label">Discounts Given</span><div class="stat-card-value">${U.formatCurrency(totalDiscount)}</div></div>
        `;
      }

      const prodCat = {};
      products.forEach((p) => { prodCat[p.id] = p.category; });
      const catMap = {};
      const prodSales = {};

      validOrders.forEach((o) => {
        (o.items || []).forEach((it) => {
          const cat = prodCat[it.productId] || 'Uncategorized';
          if (!catMap[cat]) catMap[cat] = { units: 0, revenue: 0 };
          catMap[cat].units += Number(it.quantity) || 0;
          catMap[cat].revenue += (Number(it.price) || 0) * (Number(it.quantity) || 0);

          if (!prodSales[it.productId]) prodSales[it.productId] = { name: it.name, units: 0, revenue: 0 };
          prodSales[it.productId].units += Number(it.quantity) || 0;
          prodSales[it.productId].revenue += (Number(it.price) || 0) * (Number(it.quantity) || 0);
        });
      });

      if (catBody) {
        const entries = Object.entries(catMap).sort((a, b) => b[1].revenue - a[1].revenue);
        catBody.innerHTML = entries.length
          ? entries.map(([c, v]) => `<tr><td><strong>${U.escapeHTML(c)}</strong></td><td>${v.units}</td><td><strong>${U.formatCurrency(v.revenue)}</strong></td></tr>`).join('')
          : '<tr><td colspan="3" style="color:var(--text-muted);text-align:center;">No sales in range.</td></tr>';
      }

      if (topBody) {
        const top = Object.values(prodSales).sort((a, b) => b.units - a.units).slice(0, 6);
        topBody.innerHTML = top.length
          ? top.map((p) => `<tr><td>${U.escapeHTML(p.name)}</td><td>${p.units}</td><td><strong>${U.formatCurrency(p.revenue)}</strong></td></tr>`).join('')
          : '<tr><td colspan="3" style="color:var(--text-muted);text-align:center;">No product sales in range.</td></tr>';
      }

      const payMap = {};
      validOrders.forEach((o) => {
        const m = o.paymentMethod || 'Unknown';
        if (!payMap[m]) payMap[m] = { count: 0, amount: 0 };
        payMap[m].count += 1;
        payMap[m].amount += Number(o.total) || 0;
      });
      if (payBody) {
        const rows = Object.entries(payMap);
        payBody.innerHTML = rows.length
          ? rows.map(([m, v]) => `<tr><td><strong>${U.escapeHTML(m)}</strong></td><td>${v.count}</td><td>${U.formatCurrency(v.amount)}</td></tr>`).join('')
          : '<tr><td colspan="3" style="color:var(--text-muted);text-align:center;">No orders in range.</td></tr>';
      }

      const stMap = {};
      orders.forEach((o) => { stMap[o.status] = (stMap[o.status] || 0) + 1; });
      if (statusBody) {
        const rows = Object.entries(stMap);
        statusBody.innerHTML = rows.length
          ? rows.map(([s, c]) => `<tr><td><span class="badge ${U.getOrderStatusBadge(s)}">${U.escapeHTML(s)}</span></td><td><strong>${c}</strong></td></tr>`).join('')
          : '<tr><td colspan="2" style="color:var(--text-muted);text-align:center;">No orders in range.</td></tr>';
      }
    }

    if (fromEl) fromEl.addEventListener('change', render);
    if (toEl) toEl.addEventListener('change', render);

    document.getElementById('export-orders-csv').addEventListener('click', () => {
      const orders = getFilteredOrders();
      const rows = [
        ['Order ID', 'Date', 'Customer', 'Email', 'Mobile', 'Payment', 'Status', 'Subtotal', 'Discount', 'Delivery', 'Total'],
        ...orders.map((o) => [
          o.id, o.createdAt, o.customer.name, o.customer.email, o.customer.mobile,
          o.paymentMethod, o.status, o.subtotal, o.discount, o.delivery, o.total
        ])
      ];
      downloadCSV(`shopsphere-orders-${new Date().toISOString().slice(0, 10)}.csv`, rows);
      U.showToast(`Exported ${orders.length} orders to CSV.`, 'success');
    });

    document.getElementById('export-products-csv').addEventListener('click', () => {
      const products = S.getAll(S.KEYS.PRODUCTS);
      const rows = [
        ['Product ID', 'Name', 'Category', 'Price', 'Original Price', 'Stock', 'Rating', 'Popularity'],
        ...products.map((p) => [p.id, p.name, p.category, p.price, p.originalPrice, p.stock, p.rating, p.popularity])
      ];
      downloadCSV(`shopsphere-products-${new Date().toISOString().slice(0, 10)}.csv`, rows);
      U.showToast(`Exported ${products.length} products to CSV.`, 'success');
    });

    document.getElementById('print-report-btn').addEventListener('click', () => global.print());

    render();
  }

  global.AdminReports = { initAdminReports };
})(window);
