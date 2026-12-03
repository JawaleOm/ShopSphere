/**
 * admin-settings.js — Store Config, Coupon CRUD, Admin Password & Demo Data Reset
 */
(function (global) {
  'use strict';

  const S = global.ShopStorage;
  const U = global.ShopUtils;

  function initAdminSettings() {
    if (!global.AdminCommon.initAdminShell('settings', 'Store Settings')) return;

    const storeForm = document.getElementById('admin-store-settings-form');
    const couponForm = document.getElementById('admin-add-coupon-form');
    const couponTbody = document.getElementById('admin-coupons-tbody');
    const passForm = document.getElementById('admin-password-form');
    const resetBtn = document.getElementById('admin-reset-demo-btn');

    function loadSettingsForm() {
      const st = S.get(S.KEYS.SETTINGS, {});
      document.getElementById('set-store-name').value = st.storeName || 'ShopSphere';
      document.getElementById('set-currency').value = st.currencySymbol || '₹';
      document.getElementById('set-delivery-charge').value = st.deliveryCharge ?? 49;
      document.getElementById('set-free-threshold').value = st.freeDeliveryThreshold ?? 999;
      document.getElementById('set-low-stock').value = st.lowStockThreshold ?? 5;
    }

    if (storeForm) {
      storeForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const cur = S.get(S.KEYS.SETTINGS, {});
        const updated = Object.assign({}, cur, {
          storeName: document.getElementById('set-store-name').value.trim() || 'ShopSphere',
          currencySymbol: document.getElementById('set-currency').value.trim() || '₹',
          deliveryCharge: Math.max(0, Number(document.getElementById('set-delivery-charge').value) || 0),
          freeDeliveryThreshold: Math.max(0, Number(document.getElementById('set-free-threshold').value) || 0),
          lowStockThreshold: Math.max(1, Math.floor(Number(document.getElementById('set-low-stock').value) || 5))
        });
        S.set(S.KEYS.SETTINGS, updated);
        U.showToast('Store settings saved and applied live!', 'success');
        global.AdminCommon.refreshTopbarNotifications();
      });
    }

    function renderCoupons() {
      const coupons = S.getAll(S.KEYS.COUPONS);
      if (!couponTbody) return;
      couponTbody.innerHTML = coupons.length
        ? coupons
            .map(
              (c) => `
              <tr>
                <td><strong>${U.escapeHTML(c.code)}</strong></td>
                <td>${U.escapeHTML(c.type)}</td>
                <td>${c.type === 'percent' ? `${c.value}%` : c.type === 'flat' ? U.formatCurrency(c.value) : 'Free Delivery'}</td>
                <td>${U.formatCurrency(c.minOrder)}</td>
                <td>
                  <button type="button" class="badge ${c.active !== false ? 'badge-success' : 'badge-neutral'}"
                          style="border:none;cursor:pointer;" data-toggle-coupon="${U.escapeHTML(c.code)}">
                    ${c.active !== false ? 'Active' : 'Disabled'}
                  </button>
                </td>
                <td>
                  <button type="button" class="btn btn-danger btn-sm" data-del-coupon="${U.escapeHTML(c.code)}">Delete</button>
                </td>
              </tr>`
            )
            .join('')
        : '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:20px;">No coupons available.</td></tr>';
    }

    if (couponForm) {
      couponForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = document.getElementById('cp-code').value.trim().toUpperCase();
        const type = document.getElementById('cp-type').value;
        const value = Number(document.getElementById('cp-value').value) || 0;
        const minOrder = Math.max(0, Number(document.getElementById('cp-min').value) || 0);
        const desc = document.getElementById('cp-desc').value.trim();

        if (code.length < 3) {
          U.showToast('Coupon code must be at least 3 characters.', 'error');
          return;
        }
        const list = S.getAll(S.KEYS.COUPONS);
        if (list.some((c) => c.code.toUpperCase() === code)) {
          U.showToast('Coupon code already exists.', 'error');
          return;
        }

        list.push({
          code,
          type,
          value: type === 'freeship' ? 0 : value,
          minOrder,
          maxDiscount: null,
          active: true,
          description: desc || `${code} promotional discount`
        });
        S.set(S.KEYS.COUPONS, list);
        couponForm.reset();
        U.showToast(`Coupon ${code} created!`, 'success');
        renderCoupons();
      });
    }

    if (couponTbody) {
      couponTbody.addEventListener('click', async (e) => {
        const toggleBtn = e.target.closest('[data-toggle-coupon]');
        if (toggleBtn) {
          const code = toggleBtn.dataset.toggleCoupon;
          const list = S.getAll(S.KEYS.COUPONS).map((c) =>
            c.code === code ? Object.assign({}, c, { active: c.active === false }) : c
          );
          S.set(S.KEYS.COUPONS, list);
          U.showToast(`Coupon ${code} status updated.`, 'info');
          renderCoupons();
          return;
        }

        const delBtn = e.target.closest('[data-del-coupon]');
        if (delBtn) {
          const code = delBtn.dataset.delCoupon;
          const ok = await U.showConfirm({
            title: 'Delete Coupon',
            message: `Remove coupon "${code}" permanently?`,
            confirmText: 'Delete',
            danger: true
          });
          if (!ok) return;
          const list = S.getAll(S.KEYS.COUPONS).filter((c) => c.code !== code);
          S.set(S.KEYS.COUPONS, list);
          U.showToast(`Coupon ${code} deleted.`, 'info');
          renderCoupons();
        }
      });
    }

    if (passForm) {
      passForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const curEl = document.getElementById('adm-pwd-cur');
        const newEl = document.getElementById('adm-pwd-new');
        const st = S.get(S.KEYS.SETTINGS, { adminPassword: 'admin123' });
        const expected = st.adminPassword || 'admin123';

        if (curEl.value !== expected) {
          U.showToast('Current admin password is incorrect.', 'error');
          return;
        }
        if (newEl.value.length < 6) {
          U.showToast('New password must be at least 6 characters.', 'error');
          return;
        }
        st.adminPassword = newEl.value;
        S.set(S.KEYS.SETTINGS, st);
        passForm.reset();
        U.showToast('Admin password updated (demo).', 'success');
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', async () => {
        const ok = await U.showConfirm({
          title: 'Reset All Demo Data',
          message: 'This will restore the original 30 products, 6 categories, demo customers, and 14 sample orders.',
          confirmText: 'Reset Demo Data',
          danger: true
        });
        if (!ok) return;
        global.ShopData.resetDemoData();
        U.showToast('Demo data restored cleanly!', 'success');
        loadSettingsForm();
        renderCoupons();
        global.AdminCommon.refreshTopbarNotifications();
      });
    }

    loadSettingsForm();
    renderCoupons();
  }

  global.AdminSettings = { initAdminSettings };
})(window);
