/**
 * admin-customers.js — Customer Management Table & Order History Modal
 */
(function (global) {
  'use strict';

  const S = global.ShopStorage;
  const U = global.ShopUtils;

  function initAdminCustomers() {
    if (!global.AdminCommon.initAdminShell('customers', 'Customer Management')) return;

    const searchEl = document.getElementById('admin-cust-search');
    const tbody = document.getElementById('admin-customers-tbody');

    function getCustomerStats(userId, allOrders) {
      const userOrders = allOrders.filter((o) => o.userId === userId);
      const validOrders = userOrders.filter((o) => o.status !== 'Cancelled');
      const totalSpend = validOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
      return { orders: userOrders, orderCount: userOrders.length, totalSpend };
    }

    function render() {
      const q = (searchEl ? searchEl.value : '').trim().toLowerCase();
      const orders = S.getAll(S.KEYS.ORDERS);
      let users = S.getAll(S.KEYS.USERS);

      if (q) {
        users = users.filter(
          (u) =>
            u.name.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            String(u.mobile || '').includes(q)
        );
      }

      tbody.innerHTML = users.length
        ? users
            .map((u) => {
              const st = getCustomerStats(u.id, orders);
              return `
                <tr>
                  <td><strong>${U.escapeHTML(u.name)}</strong></td>
                  <td>${U.escapeHTML(u.email)}</td>
                  <td>${U.escapeHTML(u.mobile || '-')}</td>
                  <td>${U.formatDate(u.registeredAt)}</td>
                  <td><span class="badge badge-info">${st.orderCount} orders</span></td>
                  <td>
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
                      <strong>${U.formatCurrency(st.totalSpend)}</strong>
                      <button type="button" class="btn btn-outline btn-sm" data-view-cust="${U.escapeHTML(u.id)}">View Orders</button>
                    </div>
                  </td>
                </tr>`;
            })
            .join('')
        : '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:32px;">No customers found.</td></tr>';
    }

    function openCustomerModal(userId) {
      const user = S.getById(S.KEYS.USERS, userId);
      if (!user) return;
      const orders = S.getAll(S.KEYS.ORDERS)
        .filter((o) => o.userId === userId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      const addr =
        user.address && user.address.line
          ? `${user.address.line}, ${user.address.city}, ${user.address.state} - ${user.address.pin}`
          : 'No saved address yet';

      const ordersHTML =
        orders.length === 0
          ? '<p style="color:var(--text-muted);font-size:var(--text-sm);">This customer has not placed any orders yet.</p>'
          : `
            <div class="table-wrapper">
              <table class="data-table">
                <thead><tr><th>Order ID</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>
                  ${orders
                    .map(
                      (o) => `
                    <tr>
                      <td><strong>${U.escapeHTML(o.id)}</strong></td>
                      <td>${U.formatDate(o.createdAt)}</td>
                      <td>${U.formatCurrency(o.total)}</td>
                      <td><span class="badge ${U.getOrderStatusBadge(o.status)}">${U.escapeHTML(o.status)}</span></td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`;

      U.showModal({
        title: `Customer — ${user.name}`,
        large: true,
        bodyHTML: `
          <div style="background:var(--bg);padding:14px;border-radius:var(--radius-sm);margin-bottom:16px;font-size:var(--text-sm);">
            <div><strong>Email:</strong> ${U.escapeHTML(user.email)} &bull; <strong>Mobile:</strong> ${U.escapeHTML(user.mobile || '-')}</div>
            <div style="margin-top:4px;"><strong>Address:</strong> ${U.escapeHTML(addr)}</div>
          </div>
          <h4 style="font-size:var(--text-sm);font-weight:700;margin-bottom:8px;">Order History (${orders.length})</h4>
          ${ordersHTML}
        `,
        footerHTML: '<button type="button" class="btn btn-primary" id="close-cust-modal">Close</button>'
      });
      document.getElementById('close-cust-modal').addEventListener('click', U.closeModal);
    }

    if (searchEl) searchEl.addEventListener('input', U.debounce(render, 200));
    tbody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-view-cust]');
      if (btn) openCustomerModal(btn.dataset.viewCust);
    });

    render();
  }

  global.AdminCustomers = { initAdminCustomers };
})(window);
