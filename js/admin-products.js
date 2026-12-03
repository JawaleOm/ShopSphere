/**
 * admin-products.js — Full Product CRUD, Image Compression Upload, Inline Updates
 */
(function (global) {
  'use strict';

  const S = global.ShopStorage;
  const U = global.ShopUtils;
  const PAGE_SIZE = 10;

  function initAdminProducts() {
    if (!global.AdminCommon.initAdminShell('products', 'Product Management')) return;

    const state = { search: '', category: '', stockFilter: 'all', sort: 'newest', page: 1 };
    const searchEl = document.getElementById('admin-prod-search');
    const catFilterEl = document.getElementById('admin-prod-cat');
    const stockFilterEl = document.getElementById('admin-prod-stock');
    const sortEl = document.getElementById('admin-prod-sort');
    const tbody = document.getElementById('admin-products-tbody');
    const pagEl = document.getElementById('admin-products-pagination');
    const addBtn = document.getElementById('admin-add-product-btn');

    function populateCategoryFilter() {
      if (!catFilterEl) return;
      const cats = S.getAll(S.KEYS.CATEGORIES);
      catFilterEl.innerHTML =
        '<option value="">All Categories</option>' +
        cats.map((c) => `<option value="${U.escapeHTML(c.name)}">${U.escapeHTML(c.name)}</option>`).join('');
    }

    function renderTable() {
      const settings = S.get(S.KEYS.SETTINGS, { lowStockThreshold: 5 });
      const threshold = Number(settings && settings.lowStockThreshold) || 5;
      let list = S.getAll(S.KEYS.PRODUCTS);

      const q = state.search.trim().toLowerCase();
      if (q) {
        list = list.filter(
          (p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)
        );
      }
      if (state.category) list = list.filter((p) => p.category === state.category);
      if (state.stockFilter === 'low') list = list.filter((p) => p.stock > 0 && p.stock <= threshold);
      else if (state.stockFilter === 'out') list = list.filter((p) => p.stock <= 0);
      else if (state.stockFilter === 'in') list = list.filter((p) => p.stock > threshold);

      if (state.sort === 'name-asc') list.sort((a, b) => a.name.localeCompare(b.name));
      else if (state.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
      else if (state.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
      else if (state.sort === 'stock-asc') list.sort((a, b) => a.stock - b.stock);
      else list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
      if (state.page > totalPages) state.page = totalPages;
      const pageItems = list.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);

      tbody.innerHTML = pageItems.length
        ? pageItems
            .map((p) => {
              const st = U.getStockStatus(p.stock);
              return `
                <tr data-pid="${U.escapeHTML(p.id)}">
                  <td>
                    <img src="${U.escapeHTML(U.resolveImagePath(p.image))}" alt="${U.escapeHTML(p.name)}" class="admin-thumb"
                         onerror="this.onerror=null;this.src='../assets/images/placeholder.svg'">
                  </td>
                  <td>
                    <div style="font-weight:700;">${U.escapeHTML(p.name)}</div>
                    <div style="font-size:var(--text-xs);color:var(--text-muted);">${U.escapeHTML(p.id)}</div>
                  </td>
                  <td>${U.escapeHTML(p.category)}</td>
                  <td>
                    <input type="number" class="form-control" data-inline-price="${U.escapeHTML(p.id)}"
                           value="${p.price}" min="1" style="width:105px;min-height:36px;padding:4px 8px;">
                  </td>
                  <td>
                    <input type="number" class="form-control" data-inline-stock="${U.escapeHTML(p.id)}"
                           value="${p.stock}" min="0" style="width:82px;min-height:36px;padding:4px 8px;">
                  </td>
                  <td><span class="badge ${st.badgeClass}">${U.escapeHTML(st.label)}</span></td>
                  <td>
                    <div style="display:flex;gap:6px;">
                      <button type="button" class="btn btn-outline btn-sm" data-edit-prod="${U.escapeHTML(p.id)}">Edit</button>
                      <button type="button" class="btn btn-danger btn-sm" data-del-prod="${U.escapeHTML(p.id)}">Delete</button>
                    </div>
                  </td>
                </tr>`;
            })
            .join('')
        : '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:32px;">No products match your filters.</td></tr>';

      if (pagEl) {
        pagEl.innerHTML =
          totalPages <= 1
            ? ''
            : Array.from({ length: totalPages }, (_, i) => i + 1)
                .map((i) => `<button type="button" class="page-btn ${i === state.page ? 'active' : ''}" data-page="${i}">${i}</button>`)
                .join('');
      }
      global.AdminCommon.refreshTopbarNotifications();
    }

    function openProductModal(existingProduct) {
      const isEdit = Boolean(existingProduct);
      const cats = S.getAll(S.KEYS.CATEGORIES);
      const prod = existingProduct || {
        name: '',
        category: cats[0] ? cats[0].name : 'Electronics',
        description: '',
        price: '',
        originalPrice: '',
        stock: 10,
        rating: 4.5,
        featured: false,
        trending: false,
        bestSeller: false,
        image: 'assets/images/placeholder.svg',
        tags: []
      };

      U.showModal({
        title: isEdit ? `Edit Product (${prod.id})` : 'Add New Product',
        large: true,
        bodyHTML: `
          <form id="admin-prod-form" novalidate>
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="mp-name">Product Name</label>
                <input type="text" id="mp-name" class="form-control" value="${U.escapeHTML(prod.name)}" required>
                <span class="form-error" id="mp-name-err"></span>
              </div>
              <div class="form-group">
                <label class="form-label" for="mp-cat">Category</label>
                <select id="mp-cat" class="form-control">
                  ${cats.map((c) => `<option value="${U.escapeHTML(c.name)}" ${prod.category === c.name ? 'selected' : ''}>${U.escapeHTML(c.name)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="mp-desc">Description</label>
              <textarea id="mp-desc" class="form-control" rows="3" required>${U.escapeHTML(prod.description)}</textarea>
              <span class="form-error" id="mp-desc-err"></span>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="mp-price">Selling Price (₹)</label>
                <input type="number" id="mp-price" class="form-control" min="1" value="${U.escapeHTML(prod.price)}" required>
                <span class="form-error" id="mp-price-err"></span>
              </div>
              <div class="form-group">
                <label class="form-label" for="mp-orig">Original MRP (₹)</label>
                <input type="number" id="mp-orig" class="form-control" min="1" value="${U.escapeHTML(prod.originalPrice || prod.price)}" required>
                <span class="form-error" id="mp-orig-err"></span>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="mp-stock">Stock Quantity</label>
                <input type="number" id="mp-stock" class="form-control" min="0" step="1" value="${U.escapeHTML(prod.stock)}" required>
                <span class="form-error" id="mp-stock-err"></span>
              </div>
              <div class="form-group">
                <label class="form-label" for="mp-rating">Rating (0 - 5)</label>
                <input type="number" id="mp-rating" class="form-control" min="0" max="5" step="0.1" value="${U.escapeHTML(prod.rating)}">
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="mp-tags">Tags (comma separated)</label>
              <input type="text" id="mp-tags" class="form-control" value="${U.escapeHTML((prod.tags || []).join(', '))}" placeholder="wireless, audio, bluetooth">
            </div>

            <div class="form-grid-2" style="align-items:center;">
              <div class="form-group">
                <label class="form-label" for="mp-img-url">Image URL or Path</label>
                <input type="text" id="mp-img-url" class="form-control" value="${U.escapeHTML(prod.image)}">
                <label class="form-label" for="mp-img-file" style="margin-top:8px;">Or Upload File (max 600px, JPEG 0.7)</label>
                <input type="file" id="mp-img-file" accept="image/*" class="form-control" style="padding:8px;">
              </div>
              <div style="text-align:center;">
                <img id="mp-img-preview" src="${U.escapeHTML(U.resolveImagePath(prod.image))}" alt="Preview" class="image-upload-preview"
                     onerror="this.onerror=null;this.src='../assets/images/placeholder.svg'">
              </div>
            </div>

            <div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:8px;">
              <label style="display:flex;align-items:center;gap:6px;font-size:var(--text-sm);cursor:pointer;">
                <input type="checkbox" id="mp-featured" ${prod.featured ? 'checked' : ''}> Featured
              </label>
              <label style="display:flex;align-items:center;gap:6px;font-size:var(--text-sm);cursor:pointer;">
                <input type="checkbox" id="mp-trending" ${prod.trending ? 'checked' : ''}> Trending
              </label>
              <label style="display:flex;align-items:center;gap:6px;font-size:var(--text-sm);cursor:pointer;">
                <input type="checkbox" id="mp-bestseller" ${prod.bestSeller ? 'checked' : ''}> Best Seller
              </label>
            </div>
          </form>
        `,
        footerHTML: `
          <button type="button" class="btn btn-outline" id="mp-cancel-btn">Cancel</button>
          <button type="button" id="mp-save-btn" class="btn btn-primary">${isEdit ? 'Save Changes' : 'Add Product'}</button>
        `
      });

      const imgUrlEl = document.getElementById('mp-img-url');
      const imgFileEl = document.getElementById('mp-img-file');
      const imgPreview = document.getElementById('mp-img-preview');

      document.getElementById('mp-cancel-btn').addEventListener('click', U.closeModal);

      imgUrlEl.addEventListener('input', () => {
        imgPreview.src = U.resolveImagePath(imgUrlEl.value.trim() || 'assets/images/placeholder.svg');
      });

      imgFileEl.addEventListener('change', async () => {
        const file = imgFileEl.files && imgFileEl.files[0];
        if (!file) return;
        try {
          const dataUrl = await U.compressImageFile(file, 600, 0.7);
          imgUrlEl.value = dataUrl;
          imgPreview.src = dataUrl;
          U.showToast('Image compressed and ready to save.', 'success');
        } catch (err) {
          U.showToast(err.message || 'Image upload failed.', 'error');
        }
      });

      document.getElementById('mp-save-btn').addEventListener('click', () => {
        const nameEl = document.getElementById('mp-name');
        const descEl = document.getElementById('mp-desc');
        const priceEl = document.getElementById('mp-price');
        const origEl = document.getElementById('mp-orig');
        const stockEl = document.getElementById('mp-stock');

        const price = Number(priceEl.value);
        const orig = Number(origEl.value);
        const stock = Number(stockEl.value);
        let valid = true;

        const setErr = (el, id, msg) => {
          el.classList.toggle('is-invalid', Boolean(msg));
          document.getElementById(id).textContent = msg || '';
          if (msg) valid = false;
        };

        setErr(nameEl, 'mp-name-err', nameEl.value.trim().length < 2 ? 'Product name is required.' : '');
        setErr(descEl, 'mp-desc-err', descEl.value.trim().length < 10 ? 'Description must be at least 10 characters.' : '');
        setErr(priceEl, 'mp-price-err', !(price > 0) ? 'Price must be greater than 0.' : '');
        setErr(origEl, 'mp-orig-err', !(orig >= price) ? 'MRP must be at least selling price.' : '');
        setErr(stockEl, 'mp-stock-err', !Number.isInteger(stock) || stock < 0 ? 'Stock must be a non-negative integer.' : '');

        if (!valid) return;

        const tags = document
          .getElementById('mp-tags')
          .value.split(',')
          .map((t) => t.trim())
          .filter(Boolean);

        const payload = {
          name: nameEl.value.trim(),
          category: document.getElementById('mp-cat').value,
          description: descEl.value.trim(),
          price,
          originalPrice: orig,
          discountPercent: U.calcDiscountPercent(price, orig),
          stock,
          rating: Math.max(0, Math.min(5, Number(document.getElementById('mp-rating').value) || 4.5)),
          image: imgUrlEl.value.trim() || 'assets/images/placeholder.svg',
          featured: document.getElementById('mp-featured').checked,
          trending: document.getElementById('mp-trending').checked,
          bestSeller: document.getElementById('mp-bestseller').checked,
          tags
        };

        if (isEdit) {
          S.update(S.KEYS.PRODUCTS, prod.id, payload);
          U.showToast('Product updated!', 'success');
        } else {
          S.add(
            S.KEYS.PRODUCTS,
            Object.assign(
              {
                id: `prod-${Date.now()}`,
                reviewCount: 0,
                popularity: 0,
                createdAt: new Date().toISOString()
              },
              payload
            )
          );
          U.showToast('Product added to catalog!', 'success');
        }
        U.closeModal();
        renderTable();
      });
    }

    if (addBtn) addBtn.addEventListener('click', () => openProductModal(null));
    if (searchEl) searchEl.addEventListener('input', U.debounce(() => { state.search = searchEl.value; state.page = 1; renderTable(); }, 200));
    if (catFilterEl) catFilterEl.addEventListener('change', () => { state.category = catFilterEl.value; state.page = 1; renderTable(); });
    if (stockFilterEl) stockFilterEl.addEventListener('change', () => { state.stockFilter = stockFilterEl.value; state.page = 1; renderTable(); });
    if (sortEl) sortEl.addEventListener('change', () => { state.sort = sortEl.value; state.page = 1; renderTable(); });

    if (pagEl) {
      pagEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-page]');
        if (!btn) return;
        state.page = parseInt(btn.dataset.page, 10) || 1;
        renderTable();
      });
    }

    tbody.addEventListener('change', (e) => {
      const priceInput = e.target.closest('[data-inline-price]');
      if (priceInput) {
        const pid = priceInput.dataset.inlinePrice;
        const val = Number(priceInput.value);
        if (val > 0) {
          const p = S.getById(S.KEYS.PRODUCTS, pid);
          const orig = Math.max(val, p ? p.originalPrice : val);
          S.update(S.KEYS.PRODUCTS, pid, { price: val, originalPrice: orig, discountPercent: U.calcDiscountPercent(val, orig) });
          U.showToast('Price updated.', 'success');
          renderTable();
        }
        return;
      }

      const stockInput = e.target.closest('[data-inline-stock]');
      if (stockInput) {
        const pid = stockInput.dataset.inlineStock;
        const val = Math.floor(Number(stockInput.value));
        if (val >= 0) {
          S.update(S.KEYS.PRODUCTS, pid, { stock: val });
          U.showToast('Stock updated.', 'success');
          renderTable();
        }
      }
    });

    tbody.addEventListener('click', async (e) => {
      const editBtn = e.target.closest('[data-edit-prod]');
      if (editBtn) {
        const prod = S.getById(S.KEYS.PRODUCTS, editBtn.dataset.editProd);
        if (prod) openProductModal(prod);
        return;
      }

      const delBtn = e.target.closest('[data-del-prod]');
      if (delBtn) {
        const pid = delBtn.dataset.delProd;
        const prod = S.getById(S.KEYS.PRODUCTS, pid);
        const ok = await U.showConfirm({
          title: 'Delete Product',
          message: `Delete "${prod ? prod.name : pid}"? It will also be removed from active carts and wishlists.`,
          confirmText: 'Delete Product',
          danger: true
        });
        if (!ok) return;

        S.removeById(S.KEYS.PRODUCTS, pid);
        const cart = S.getAll(S.KEYS.CART).filter((c) => c.productId !== pid);
        S.set(S.KEYS.CART, cart);
        if (global.ShopWishlist) global.ShopWishlist.removeProductFromAllWishlists(pid);

        U.showToast('Product deleted.', 'info');
        renderTable();
      }
    });

    populateCategoryFilter();
    renderTable();
  }

  global.AdminProducts = { initAdminProducts };
})(window);
