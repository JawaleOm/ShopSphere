/**
 * admin-inventory.js — Stock Level Monitoring, Low-Stock Banner & Inline Updates
 */
(function (global) {
  'use strict';

  const S = global.ShopStorage;
  const U = global.ShopUtils;

  function initAdminInventory() {
    if (!global.AdminCommon.initAdminShell('inventory', 'Inventory Management')) return;

    const bannerEl = document.getElementById('inventory-alert-banner');
    const filterEl = document.getElementById('inventory-filter-select');
    const searchEl = document.getElementById('inventory-search-input');
    const tbody = document.getElementById('admin-inventory-tbody');

    function render() {
      const settings = S.get(S.KEYS.SETTINGS, { lowStockThreshold: 5 });
      const threshold = Number(settings && settings.lowStockThreshold) || 5;
      const allProducts = S.getAll(S.KEYS.PRODUCTS);

      const lowOrOut = allProducts.filter((p) => p.stock <= threshold);
      const outCount = allProducts.filter((p) => p.stock <= 0).length;

      if (bannerEl) {
        if (lowOrOut.length > 0) {
          bannerEl.style.display = 'flex';
          bannerEl.innerHTML = `
            <div>
              <strong>Low Stock Alert:</strong> ${lowOrOut.length} product(s) are at or below ${threshold} units (${outCount} out of stock).
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="banner-show-low-btn">Show Low &amp; Out of Stock</button>
          `;
          document.getElementById('banner-show-low-btn').addEventListener('click', () => {
            if (filterEl) filterEl.value = 'low-out';
            render();
          });
        } else {
          bannerEl.style.display = 'none';
        }
      }

      let list = [...allProducts];
      const q = (searchEl ? searchEl.value : '').trim().toLowerCase();
      const mode = filterEl ? filterEl.value : 'all';

      if (q) list = list.filter((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
      if (mode === 'low-out') list = list.filter((p) => p.stock <= threshold);
      else if (mode === 'out') list = list.filter((p) => p.stock <= 0);
      else if (mode === 'healthy') list = list.filter((p) => p.stock > threshold);

      list.sort((a, b) => a.stock - b.stock);

      tbody.innerHTML = list.length
        ? list
            .map((p) => {
              const pct = Math.min(100, Math.round((p.stock / 40) * 100));
              const fillClass = p.stock <= 0 ? 'out' : p.stock <= threshold ? 'low' : 'ok';
              const st = U.getStockStatus(p.stock);
              return `
                <tr>
                  <td>
                    <div style="display:flex;align-items:center;gap:10px;">
                      <img src="${U.escapeHTML(U.resolveImagePath(p.image))}" alt="${U.escapeHTML(p.name)}" class="admin-thumb"
                           onerror="this.onerror=null;this.src='../assets/images/placeholder.svg'">
                      <div>
                        <div style="font-weight:700;">${U.escapeHTML(p.name)}</div>
                        <div style="font-size:var(--text-xs);color:var(--text-muted);">${U.escapeHTML(p.category)}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style="display:flex;align-items:center;gap:8px;">
                      <div class="stock-bar-track" aria-hidden="true">
                        <div class="stock-bar-fill ${fillClass}" style="width:${pct}%;"></div>
                      </div>
                      <span style="font-size:var(--text-xs);font-weight:700;">${p.stock} units</span>
                    </div>
                  </td>
                  <td><span class="badge ${st.badgeClass}">${U.escapeHTML(st.label)}</span></td>
                  <td>
                    <div style="display:flex;align-items:center;gap:6px;">
                      <button type="button" class="btn btn-outline btn-sm" data-stock-delta="${U.escapeHTML(p.id)}" data-delta="-1">-1</button>
                      <input type="number" min="0" class="form-control" value="${p.stock}" data-stock-set="${U.escapeHTML(p.id)}" style="width:76px;min-height:36px;padding:4px 8px;">
                      <button type="button" class="btn btn-outline btn-sm" data-stock-delta="${U.escapeHTML(p.id)}" data-delta="5">+5</button>
                    </div>
                  </td>
                </tr>`;
            })
            .join('')
        : '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:28px;">No inventory items match this filter.</td></tr>';

      global.AdminCommon.refreshTopbarNotifications();
    }

    if (filterEl) filterEl.addEventListener('change', render);
    if (searchEl) searchEl.addEventListener('input', U.debounce(render, 200));

    tbody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-stock-delta]');
      if (!btn) return;
      const pid = btn.dataset.stockDelta;
      const delta = parseInt(btn.dataset.delta, 10) || 0;
      const prod = S.getById(S.KEYS.PRODUCTS, pid);
      if (!prod) return;
      const nextStock = Math.max(0, Number(prod.stock) + delta);
      S.update(S.KEYS.PRODUCTS, pid, { stock: nextStock });
      U.showToast(`Stock for ${prod.name} set to ${nextStock}.`, 'success');
      render();
    });

    tbody.addEventListener('change', (e) => {
      const input = e.target.closest('[data-stock-set]');
      if (!input) return;
      const pid = input.dataset.stockSet;
      const val = Math.max(0, Math.floor(Number(input.value) || 0));
      S.update(S.KEYS.PRODUCTS, pid, { stock: val });
      U.showToast('Stock level saved.', 'success');
      render();
    });

    render();
  }

  global.AdminInventory = { initAdminInventory };
})(window);
