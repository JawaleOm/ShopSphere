/**
 * orders.js — Order Creation, Stock Deduction, Success Receipt & Customer Order History
 * Purpose: Handles transactional order placement, stock restoration on cancellation,
 * receipt rendering, and profile order history timelines.
 */
(function (global) {
  'use strict';

  const S = global.ShopStorage;
  const U = global.ShopUtils;

  /**
   * Creates a new order from the current cart, verifies stock, deducts inventory,
   * increments popularity, clears cart/coupon, and returns { ok, order, message }.
   */
  function createOrder({ customer, address, paymentMethod }) {
    const user = global.ShopAuth ? global.ShopAuth.getCurrentUser() : null;
    if (!user) {
      return { ok: false, message: 'Please log in before placing an order.' };
    }

    const details = global.ShopCart ? global.ShopCart.getCartDetails(false) : null;
    if (!details || details.items.length === 0) {
      return { ok: false, message: 'Your cart is empty.' };
    }

    // Re-verify live stock for every item
    const products = S.getAll(S.KEYS.PRODUCTS);
    for (const item of details.items) {
      const liveProd = products.find((p) => p.id === item.productId);
      if (!liveProd || liveProd.stock < item.quantity) {
        return {
          ok: false,
          message: `Insufficient stock for "${item.product.name}". Only ${liveProd ? liveProd.stock : 0} available.`
        };
      }
    }

    const now = new Date();
    const dateStamp = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderId = `SS-${dateStamp}-${randSuffix}`;

    // Snapshot items at purchase time so future admin price edits never alter past orders
    const snapshotItems = details.items.map((it) => ({
      productId: it.productId,
      name: it.product.name,
      image: it.product.image,
      price: it.product.price,
      quantity: it.quantity
    }));

    const newOrder = {
      id: orderId,
      userId: user.id,
      customer: {
        name: String(customer.name || '').trim(),
        email: String(customer.email || '').trim(),
        mobile: String(customer.mobile || '').trim()
      },
      address: {
        line: String(address.line || '').trim(),
        city: String(address.city || '').trim(),
        state: String(address.state || '').trim(),
        pin: String(address.pin || '').trim()
      },
      items: snapshotItems,
      subtotal: details.subtotal,
      discount: details.discount,
      couponCode: details.appliedCoupon ? details.appliedCoupon.code : null,
      delivery: details.delivery,
      total: details.total,
      paymentMethod,
      status: 'Pending',
      createdAt: now.toISOString(),
      statusHistory: [{ status: 'Pending', date: now.toISOString() }],
      stockRestored: false
    };

    // Deduct stock & increment popularity
    const updatedProducts = products.map((p) => {
      const ordered = snapshotItems.find((si) => si.productId === p.id);
      if (!ordered) return p;
      return Object.assign({}, p, {
        stock: Math.max(0, p.stock - ordered.quantity),
        popularity: (Number(p.popularity) || 0) + ordered.quantity
      });
    });

    S.set(S.KEYS.PRODUCTS, updatedProducts);
    S.add(S.KEYS.ORDERS, newOrder);
    if (global.ShopCart) global.ShopCart.clearCart();

    return { ok: true, order: newOrder };
  }

  /**
   * Cancels a Pending order and restores product stock safely (once only).
   */
  function cancelOrder(orderId, allowAnyStatus = false) {
    const orders = S.getAll(S.KEYS.ORDERS);
    const order = orders.find((o) => o.id === orderId);
    if (!order) return { ok: false, message: 'Order not found.' };
    if (!allowAnyStatus && order.status !== 'Pending') {
      return { ok: false, message: 'Only Pending orders can be cancelled.' };
    }
    if (order.status === 'Cancelled') {
      return { ok: false, message: 'Order is already cancelled.' };
    }

    // Restore stock if not already restored
    if (!order.stockRestored) {
      const products = S.getAll(S.KEYS.PRODUCTS);
      const nextProducts = products.map((p) => {
        const item = order.items.find((it) => it.productId === p.id);
        if (!item) return p;
        return Object.assign({}, p, {
          stock: (Number(p.stock) || 0) + (Number(item.quantity) || 0)
        });
      });
      S.set(S.KEYS.PRODUCTS, nextProducts);
    }

    const nextHistory = Array.isArray(order.statusHistory) ? [...order.statusHistory] : [];
    nextHistory.push({ status: 'Cancelled', date: new Date().toISOString() });

    S.update(S.KEYS.ORDERS, order.id, {
      status: 'Cancelled',
      statusHistory: nextHistory,
      stockRestored: true
    });

    return { ok: true, message: `Order ${order.id} cancelled and stock restored.` };
  }

  /**
   * Renders order-success.html receipt.
   */
  function renderOrderSuccessPage() {
    const container = document.getElementById('order-success-container');
    if (!container) return;

    const orderId = U.getQueryParam('id');
    const order = orderId ? S.getById(S.KEYS.ORDERS, orderId) : null;

    if (!order) {
      container.innerHTML = `
        <div class="empty-state">
          <h1 class="empty-state-title">Order Receipt Not Found</h1>
          <p class="empty-state-text">We couldn't find that order ID. You can view your orders from your profile.</p>
          <a href="profile.html?tab=orders" class="btn btn-primary">View My Orders</a>
        </div>`;
      return;
    }

    const estDate = new Date(order.createdAt);
    estDate.setDate(estDate.getDate() + 5);

    container.innerHTML = `
      <div class="success-card">
        <div style="text-align:center; margin-bottom:var(--space-6);">
          <div class="success-checkmark" aria-hidden="true">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <h1 style="font-size:var(--text-2xl); font-weight:800;">Order Placed Successfully!</h1>
          <p style="color:var(--text-muted); margin-top:4px;">Thank you for shopping with ShopSphere. Your order is confirmed.</p>
          <div style="margin-top:var(--space-3); display:inline-flex; gap:var(--space-3); flex-wrap:wrap; justify-content:center;">
            <span class="badge badge-info">Order ID: ${U.escapeHTML(order.id)}</span>
            <span class="badge badge-success">Est. Delivery: ${U.formatDate(estDate.toISOString())}</span>
          </div>
        </div>

        <div class="form-grid-2" style="background:var(--bg); padding:var(--space-4); border-radius:var(--radius-md); margin-bottom:var(--space-5); font-size:var(--text-sm);">
          <div>
            <strong>Delivery Address</strong>
            <p style="color:var(--text-muted); margin-top:4px;">
              ${U.escapeHTML(order.customer.name)}<br>
              ${U.escapeHTML(order.address.line)}<br>
              ${U.escapeHTML(order.address.city)}, ${U.escapeHTML(order.address.state)} - ${U.escapeHTML(order.address.pin)}<br>
              Mobile: ${U.escapeHTML(order.customer.mobile)}
            </p>
          </div>
          <div>
            <strong>Order Info</strong>
            <p style="color:var(--text-muted); margin-top:4px;">
              Date: ${U.formatDateTime(order.createdAt)}<br>
              Payment Method: ${U.escapeHTML(order.paymentMethod)}<br>
              Status: <span class="badge ${U.getOrderStatusBadge(order.status)}">${U.escapeHTML(order.status)}</span>
            </p>
          </div>
        </div>

        <div class="table-wrapper" style="margin-bottom:var(--space-5);">
          <table class="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Price</th>
                <th>Qty</th>
                <th style="text-align:right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${order.items
                .map(
                  (it) => `
                <tr>
                  <td><strong>${U.escapeHTML(it.name)}</strong></td>
                  <td>${U.formatCurrency(it.price)}</td>
                  <td>${it.quantity}</td>
                  <td style="text-align:right; font-weight:700;">${U.formatCurrency(it.price * it.quantity)}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>

        <div style="max-width:320px; margin-left:auto; font-size:var(--text-sm);">
          <div class="summary-line"><span>Subtotal</span><span>${U.formatCurrency(order.subtotal)}</span></div>
          <div class="summary-line"><span>Discount ${order.couponCode ? `(${U.escapeHTML(order.couponCode)})` : ''}</span><span style="color:var(--success);">−${U.formatCurrency(order.discount)}</span></div>
          <div class="summary-line"><span>Delivery</span><span>${order.delivery === 0 ? 'FREE' : U.formatCurrency(order.delivery)}</span></div>
          <div class="summary-line summary-total"><span>Total Paid</span><span style="color:var(--primary);">${U.formatCurrency(order.total)}</span></div>
        </div>

        <div class="no-print" style="display:flex; justify-content:center; gap:var(--space-3); margin-top:var(--space-6); flex-wrap:wrap;">
          <a href="profile.html?tab=orders" class="btn btn-primary">View My Orders</a>
          <button type="button" id="print-receipt-btn" class="btn btn-outline">Print Receipt</button>
          <a href="shop.html" class="btn btn-outline">Continue Shopping</a>
        </div>
      </div>
    `;

    const printBtn = document.getElementById('print-receipt-btn');
    if (printBtn) {
      printBtn.addEventListener('click', () => global.print());
    }
  }

  /**
   * Renders the customer's orders list inside profile.html with expandable details and timeline.
   */
  function renderCustomerOrdersList(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const user = global.ShopAuth ? global.ShopAuth.getCurrentUser() : null;
    if (!user) return;

    const myOrders = S.getAll(S.KEYS.ORDERS)
      .filter((o) => o.userId === user.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (myOrders.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon" aria-hidden="true">📦</div>
          <h3 class="empty-state-title">No orders placed yet</h3>
          <p class="empty-state-text">Once you place an order, you can track its status and timeline right here.</p>
          <a href="shop.html" class="btn btn-primary">Start Shopping</a>
        </div>`;
      return;
    }

    container.innerHTML = myOrders
      .map(
        (o) => `
        <article class="card" style="margin-bottom:var(--space-4);" data-order-id="${U.escapeHTML(o.id)}">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:var(--space-3); flex-wrap:wrap;">
            <div>
              <strong style="font-size:var(--text-base);">${U.escapeHTML(o.id)}</strong>
              <div style="font-size:var(--text-xs); color:var(--text-muted);">Placed on ${U.formatDateTime(o.createdAt)} &bull; ${o.items.length} item(s) &bull; ${U.escapeHTML(o.paymentMethod)}</div>
            </div>
            <div style="display:flex; align-items:center; gap:var(--space-3); flex-wrap:wrap;">
              <span class="badge ${U.getOrderStatusBadge(o.status)}">${U.escapeHTML(o.status)}</span>
              <strong style="color:var(--primary);">${U.formatCurrency(o.total)}</strong>
              <button type="button" class="btn btn-outline btn-sm" data-action="toggle-details">Details</button>
              ${
                o.status === 'Pending'
                  ? `<button type="button" class="btn btn-danger btn-sm" data-action="cancel-order">Cancel Order</button>`
                  : ''
              }
            </div>
          </div>

          <div class="order-expandable" style="display:none; margin-top:var(--space-4); padding-top:var(--space-4); border-top:1px solid var(--border);">
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:var(--space-4);">
              <div>
                <h4 style="font-size:var(--text-sm); font-weight:700; margin-bottom:var(--space-2);">Items Ordered</h4>
                ${o.items
                  .map(
                    (it) => `
                  <div style="display:flex; justify-content:space-between; font-size:var(--text-sm); padding-block:4px;">
                    <span>${U.escapeHTML(it.name)} &times; ${it.quantity}</span>
                    <strong>${U.formatCurrency(it.price * it.quantity)}</strong>
                  </div>`
                  )
                  .join('')}
                <div style="font-size:var(--text-xs); color:var(--text-muted); margin-top:8px;">
                  Subtotal: ${U.formatCurrency(o.subtotal)} | Discount: −${U.formatCurrency(o.discount)} | Delivery: ${o.delivery === 0 ? 'FREE' : U.formatCurrency(o.delivery)}
                </div>
              </div>
              <div>
                <h4 style="font-size:var(--text-sm); font-weight:700; margin-bottom:var(--space-2);">Status Timeline</h4>
                <div class="status-timeline">
                  ${(o.statusHistory || [{ status: o.status, date: o.createdAt }])
                    .map(
                      (h) => `
                    <div class="timeline-step">
                      <strong>${U.escapeHTML(h.status)}</strong>
                      <div style="font-size:var(--text-xs); color:var(--text-muted);">${U.formatDateTime(h.date)}</div>
                    </div>`
                    )
                    .join('')}
                </div>
              </div>
            </div>
          </div>
        </article>`
      )
      .join('');

    container.onclick = async (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const card = btn.closest('[data-order-id]');
      if (!card) return;
      const oid = card.getAttribute('data-order-id');
      const action = btn.getAttribute('data-action');

      if (action === 'toggle-details') {
        const panel = card.querySelector('.order-expandable');
        const open = panel.style.display === 'block';
        panel.style.display = open ? 'none' : 'block';
        btn.textContent = open ? 'Details' : 'Hide Details';
      } else if (action === 'cancel-order') {
        const confirmed = await U.showConfirm({
          title: 'Cancel Order',
          message: `Are you sure you want to cancel order ${oid}? Item stock will be restored.`,
          confirmText: 'Yes, Cancel Order',
          danger: true
        });
        if (!confirmed) return;
        const res = cancelOrder(oid, false);
        U.showToast(res.message, res.ok ? 'success' : 'error');
        renderCustomerOrdersList(containerId);
      }
    };
  }

  global.ShopOrders = {
    createOrder,
    cancelOrder,
    renderOrderSuccessPage,
    renderCustomerOrdersList
  };
})(window);
