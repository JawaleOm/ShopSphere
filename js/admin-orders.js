/**
 * admin-orders.js — Admin Order Management, Status Updates & Invoice View
 */
(function (global) {
  'use strict';

  const S = global.ShopStorage;
  const U = global.ShopUtils;
  const STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

  function initAdminOrders() {
    if (!global.AdminCommon.initAdminShell('orders', 'Order Management')) return;

    const searchEl = document.getElementById('admin-orders-search');
    const statusEl = document.getElementById('admin-orders-status');
    const sortEl = document.getElementById('admin-orders-sort');
    const tbody = document.getElementById('admin-orders-tbody');

    function render() {
      let orders = S.getAll(S.KEYS.ORDERS);
      const q = (searchEl ? searchEl.value : '').trim().toLowerCase();
      const st = statusEl ? statusEl.value : '';
      const sort = sortEl ? sortEl.value : 'newest';

      if (q) {
        orders = orders.filter(
          (o) =>
            o.id.toLowerCase().includes(q) ||
            (o.customer && o.customer.name && o.customer.name.toLowerCase().includes(q)) ||
            (o.customer && o.customer.email && o.customer.email.toLowerCase().includes(q))
        );
      }
      if (st) orders = orders.filter((o) => o.status === st);
      if (sort === 'oldest') orders.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      else orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      tbody.innerHTML = orders.length
        ? orders
            .map((o) => {
              const count = (o.items || []).reduce((s, it) => s + (Number(it.quantity) || 0), 0);
              const first = o.items && o.items[0] ? o.items[0].name : 'Items';
              const summaryTxt = count > 1 ? `${first} (+${count - 1} more)` : first;
              return `
                <tr>
                  <td><strong>${U.escapeHTML(o.id)}</strong></td>
                  <td>
                    <div style="font-weight:600;">${U.escapeHTML(o.customer && o.customer.name)}</div>
                    <div style="font-size:var(--text-xs);color:var(--text-muted);">${U.escapeHTML(o.customer && o.customer.mobile)}</div>
                  </td>
                  <td>${U.formatDate(o.createdAt)}</td>
                  <td style="max-width:220px;font-size:var(--text-xs);">${U.escapeHTML(summaryTxt)}</td>
                  <td><strong>${U.formatCurrency(o.total)}</strong><br><span style="font-size:11px;color:var(--text-muted);">${U.escapeHTML(o.paymentMethod)}</span></td>
                  <td>
                    <select class="form-control" data-order-status="${U.escapeHTML(o.id)}" aria-label="Status for ${U.escapeHTML(o.id)}" style="min-height:36px;padding:4px 8px;width:136px;">
                      ${STATUSES.map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                  </td>
                  <td><button type="button" class="btn btn-outline btn-sm" data-view-order="${U.escapeHTML(o.id)}">Details</button></td>
                </tr>`;
            })
            .join('')
        : '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:32px;">No orders found.</td></tr>';

      global.AdminCommon.refreshTopbarNotifications();
    }

    function openOrderModal(orderId) {
      const o = S.getById(S.KEYS.ORDERS, orderId);
      if (!o) return;

      U.showModal({
        title: `Order Details — ${o.id}`,
        large: true,
        bodyHTML: `
          <div class="form-grid-2" style="margin-bottom:16px;font-size:var(--text-sm);">
            <div style="background:var(--bg);padding:12px;border-radius:var(--radius-sm);">
              <div style="font-size:var(--text-xs);color:var(--text-muted);font-weight:700;">Customer</div>
              <div><strong>${U.escapeHTML(o.customer.name)}</strong></div>
              <div>${U.escapeHTML(o.customer.email)}</div>
              <div>${U.escapeHTML(o.customer.mobile)}</div>
            </div>
            <div style="background:var(--bg);padding:12px;border-radius:var(--radius-sm);">
              <div style="font-size:var(--text-xs);color:var(--text-muted);font-weight:700;">Shipping &amp; Payment</div>
              <div>${U.escapeHTML(o.address.line)}</div>
              <div>${U.escapeHTML(o.address.city)}, ${U.escapeHTML(o.address.state)} - ${U.escapeHTML(o.address.pin)}</div>
              <div style="margin-top:4px;">Method: <strong>${U.escapeHTML(o.paymentMethod)}</strong></div>
            </div>
          </div>

          <div class="table-wrapper" style="margin-bottom:16px;">
            <table class="data-table">
              <thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Total</th></tr></thead>
              <tbody>
                ${(o.items || [])
                  .map(
                    (it) => `
                  <tr>
                    <td>${U.escapeHTML(it.name)}</td>
                    <td>${U.formatCurrency(it.price)}</td>
                    <td>${it.quantity}</td>
                    <td><strong>${U.formatCurrency(it.price * it.quantity)}</strong></td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:16px;">
            <div>
              <div style="font-size:var(--text-xs);font-weight:700;color:var(--text-muted);">Status History</div>
              <div class="status-timeline">
                ${(o.statusHistory || [{ status: o.status, date: o.createdAt }])
                  .map((h) => `<div class="timeline-step"><strong>${U.escapeHTML(h.status)}</strong> — <span style="color:var(--text-muted);">${U.formatDateTime(h.date)}</span></div>`)
                  .join('')}
              </div>
            </div>
            <div style="min-width:220px;font-size:var(--text-sm);">
              <div class="summary-line"><span>Subtotal</span><span>${U.formatCurrency(o.subtotal)}</span></div>
              <div class="summary-line"><span>Discount</span><span style="color:var(--success);">−${U.formatCurrency(o.discount)}</span></div>
              <div class="summary-line"><span>Delivery</span><span>${o.delivery === 0 ? 'FREE' : U.formatCurrency(o.delivery)}</span></div>
              <div class="summary-line summary-total"><span>Total</span><span>${U.formatCurrency(o.total)}</span></div>
            </div>
          </div>
        `,
        footerHTML: `
          <button type="button" class="btn btn-outline" id="print-invoice-btn">Print Invoice</button>
          <button type="button" class="btn btn-primary" id="close-ord-modal">Close</button>
        `
      });

      document.getElementById('print-invoice-btn').addEventListener('click', () => global.print());
      document.getElementById('close-ord-modal').addEventListener('click', U.closeModal);
    }

    if (searchEl) searchEl.addEventListener('input', U.debounce(render, 200));
    if (statusEl) statusEl.addEventListener('change', render);
    if (sortEl) sortEl.addEventListener('change', render);

    tbody.addEventListener('change', (e) => {
      const sel = e.target.closest('[data-order-status]');
      if (!sel) return;
      const oid = sel.dataset.orderStatus;
      const newStatus = sel.value;
      const ord = S.getById(S.KEYS.ORDERS, oid);
      if (!ord) return;

      if (newStatus === 'Cancelled' && global.ShopOrders) {
        const res = global.ShopOrders.cancelOrder(oid, true);
        U.showToast(res.message, res.ok ? 'info' : 'error');
        render();
        return;
      }

      const history = Array.isArray(ord.statusHistory) ? [...ord.statusHistory] : [];
      history.push({ status: newStatus, date: new Date().toISOString() });
      S.update(S.KEYS.ORDERS, oid, { status: newStatus, statusHistory: history });
      U.showToast(`Order ${oid} status updated to ${newStatus}.`, 'success');
      render();
    });

    tbody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-view-order]');
      if (btn) openOrderModal(btn.dataset.viewOrder);
    });

    render();
  }

  global.AdminOrders = { initAdminOrders };
})(window);
