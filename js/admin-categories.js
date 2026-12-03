/**
 * admin-categories.js — Category CRUD with Product Reassignment on Delete
 */
(function (global) {
  'use strict';

  const S = global.ShopStorage;
  const U = global.ShopUtils;

  function initAdminCategories() {
    if (!global.AdminCommon.initAdminShell('categories', 'Category Management')) return;

    const tbody = document.getElementById('admin-categories-tbody');
    const addForm = document.getElementById('admin-add-cat-form');

    function render() {
      const cats = S.getAll(S.KEYS.CATEGORIES);
      const products = S.getAll(S.KEYS.PRODUCTS);

      tbody.innerHTML = cats.length
        ? cats
            .map((c) => {
              const count = products.filter((p) => p.category === c.name).length;
              return `
                <tr>
                  <td><strong>${U.escapeHTML(c.name)}</strong></td>
                  <td style="color:var(--text-muted);font-size:var(--text-xs);">${U.escapeHTML(c.description || '-')}</td>
                  <td><span class="badge badge-info">${count} products</span></td>
                  <td>
                    <div style="display:flex;gap:8px;">
                      <button type="button" class="btn btn-outline btn-sm" data-rename-cat="${U.escapeHTML(c.id)}">Rename</button>
                      <button type="button" class="btn btn-danger btn-sm" data-del-cat="${U.escapeHTML(c.id)}">Delete</button>
                    </div>
                  </td>
                </tr>`;
            })
            .join('')
        : '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:24px;">No categories defined.</td></tr>';
    }

    if (addForm) {
      addForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const nameEl = document.getElementById('cat-new-name');
        const descEl = document.getElementById('cat-new-desc');
        const iconEl = document.getElementById('cat-new-icon');
        const name = nameEl.value.trim();

        if (name.length < 2) {
          U.showToast('Category name must be at least 2 characters.', 'error');
          nameEl.focus();
          return;
        }
        const cats = S.getAll(S.KEYS.CATEGORIES);
        if (cats.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
          U.showToast('A category with this name already exists.', 'error');
          return;
        }

        S.add(S.KEYS.CATEGORIES, {
          id: `cat-${Date.now()}`,
          name,
          icon: iconEl ? iconEl.value : 'tag',
          description: descEl ? descEl.value.trim() : ''
        });
        addForm.reset();
        U.showToast(`Category "${name}" added!`, 'success');
        render();
      });
    }

    tbody.addEventListener('click', async (e) => {
      const renameBtn = e.target.closest('[data-rename-cat]');
      if (renameBtn) {
        const cat = S.getById(S.KEYS.CATEGORIES, renameBtn.dataset.renameCat);
        if (!cat) return;

        U.showModal({
          title: `Rename Category — ${cat.name}`,
          bodyHTML: `
            <div class="form-group">
              <label class="form-label" for="rename-cat-input">Category Name</label>
              <input type="text" id="rename-cat-input" class="form-control" value="${U.escapeHTML(cat.name)}">
            </div>
            <div class="form-group">
              <label class="form-label" for="rename-cat-desc">Description</label>
              <input type="text" id="rename-cat-desc" class="form-control" value="${U.escapeHTML(cat.description || '')}">
            </div>
          `,
          footerHTML: `
            <button type="button" class="btn btn-outline" id="cancel-cat-rename">Cancel</button>
            <button type="button" class="btn btn-primary" id="save-cat-rename">Save</button>
          `
        });

        document.getElementById('cancel-cat-rename').addEventListener('click', U.closeModal);
        document.getElementById('save-cat-rename').addEventListener('click', () => {
          const newName = document.getElementById('rename-cat-input').value.trim();
          const newDesc = document.getElementById('rename-cat-desc').value.trim();
          if (newName.length < 2) {
            U.showToast('Enter a valid category name.', 'error');
            return;
          }
          const others = S.getAll(S.KEYS.CATEGORIES).filter((c) => c.id !== cat.id);
          if (others.some((c) => c.name.toLowerCase() === newName.toLowerCase())) {
            U.showToast('Another category already uses that name.', 'error');
            return;
          }

          const oldName = cat.name;
          S.update(S.KEYS.CATEGORIES, cat.id, { name: newName, description: newDesc });
          if (oldName !== newName) {
            const updatedProds = S.getAll(S.KEYS.PRODUCTS).map((p) =>
              p.category === oldName ? Object.assign({}, p, { category: newName }) : p
            );
            S.set(S.KEYS.PRODUCTS, updatedProds);
          }

          U.closeModal();
          U.showToast('Category updated across catalog!', 'success');
          render();
        });
        return;
      }

      const delBtn = e.target.closest('[data-del-cat]');
      if (delBtn) {
        const cat = S.getById(S.KEYS.CATEGORIES, delBtn.dataset.delCat);
        if (!cat) return;
        const products = S.getAll(S.KEYS.PRODUCTS);
        const usingProducts = products.filter((p) => p.category === cat.name);
        const otherCats = S.getAll(S.KEYS.CATEGORIES).filter((c) => c.id !== cat.id);

        if (usingProducts.length > 0) {
          if (otherCats.length === 0) {
            U.showToast('Cannot delete the only category while products use it.', 'error');
            return;
          }
          U.showModal({
            title: 'Reassign Products Before Deleting',
            bodyHTML: `
              <p style="font-size:var(--text-sm);color:var(--text-muted);margin-bottom:14px;">
                <strong>${usingProducts.length}</strong> product(s) currently belong to <strong>${U.escapeHTML(cat.name)}</strong>.
                Choose a target category to reassign them before deleting.
              </p>
              <div class="form-group">
                <label class="form-label" for="reassign-cat-select">Reassign to</label>
                <select id="reassign-cat-select" class="form-control">
                  ${otherCats.map((c) => `<option value="${U.escapeHTML(c.name)}">${U.escapeHTML(c.name)}</option>`).join('')}
                </select>
              </div>
            `,
            footerHTML: `
              <button type="button" class="btn btn-outline" id="cancel-reassign-del">Cancel</button>
              <button type="button" class="btn btn-danger" id="confirm-reassign-del">Reassign &amp; Delete</button>
            `
          });
          document.getElementById('cancel-reassign-del').addEventListener('click', U.closeModal);
          document.getElementById('confirm-reassign-del').addEventListener('click', () => {
            const targetCat = document.getElementById('reassign-cat-select').value;
            const nextProds = products.map((p) =>
              p.category === cat.name ? Object.assign({}, p, { category: targetCat }) : p
            );
            S.set(S.KEYS.PRODUCTS, nextProds);
            S.removeById(S.KEYS.CATEGORIES, cat.id);
            U.closeModal();
            U.showToast(`Reassigned ${usingProducts.length} products to ${targetCat} and deleted "${cat.name}".`, 'info');
            render();
          });
          return;
        }

        const ok = await U.showConfirm({
          title: 'Delete Category',
          message: `Delete empty category "${cat.name}"?`,
          confirmText: 'Delete',
          danger: true
        });
        if (!ok) return;
        S.removeById(S.KEYS.CATEGORIES, cat.id);
        U.showToast('Category deleted.', 'info');
        render();
      }
    });

    render();
  }

  global.AdminCategories = { initAdminCategories };
})(window);
