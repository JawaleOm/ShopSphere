/**
 * products.js — Catalog Discovery, Search, Filter, Sort, Pagination & Details
 * Purpose: Powers index.html product showcases, shop.html dynamic filtering,
 * and product-details.html views using event delegation.
 */
(function (global) {
  'use strict';

  const S = global.ShopStorage;
  const U = global.ShopUtils;

  const CATEGORY_ICONS = {
    Electronics: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/></svg>',
    Fashion: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>',
    'Home & Living': '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    Beauty: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.912 5.813a2 2 0 0 0 1.275 1.275L21 12l-5.813 1.912a2 2 0 0 0-1.275 1.275L12 21l-1.912-5.813a2 2 0 0 0-1.275-1.275L3 12l5.813-1.912a2 2 0 0 0 1.275-1.275L12 3z"/></svg>',
    Accessories: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="7"/><polyline points="12 9 12 12 13.5 13.5"/><path d="M16.51 17.35l-.35 3.83a2 2 0 0 1-2 1.82H9.83a2 2 0 0 1-2-1.82l-.35-3.83m.01-10.7l.35-3.83A2 2 0 0 1 9.83 1h4.35a2 2 0 0 1 2 1.82l.35 3.83"/></svg>',
    Sports: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6.5 6.5h11"/><path d="M6.5 17.5h11"/><path d="M3 10v4"/><path d="M21 10v4"/><path d="M6 7v10"/><path d="M18 7v10"/></svg>'
  };

  /**
   * Builds HTML for a single product card.
   */
  function createProductCardHTML(product) {
    const base = U.getBasePath();
    const imgSrc = U.resolveImagePath(product.image);
    const stockInfo = U.getStockStatus(product.stock);
    const wished = global.ShopWishlist ? global.ShopWishlist.isInWishlist(product.id) : false;
    const discount = product.discountPercent || U.calcDiscountPercent(product.price, product.originalPrice);

    return `
      <article class="product-card" data-product-id="${U.escapeHTML(product.id)}">
        <div class="product-card-media" data-action="view">
          <img src="${U.escapeHTML(imgSrc)}" alt="${U.escapeHTML(product.name)}" loading="lazy" onerror="this.src='${base}assets/images/placeholder.svg'">
          <div class="product-card-badges">
            ${discount > 0 ? `<span class="badge badge-discount">-${discount}%</span>` : ''}
          </div>
          <button type="button" class="wishlist-toggle-btn ${wished ? 'active' : ''}" data-action="wishlist" aria-label="${wished ? 'Remove from wishlist' : 'Add to wishlist'}">
            ${wished ? '♥' : '♡'}
          </button>
        </div>
        <div class="product-card-body">
          <span class="product-card-category">${U.escapeHTML(product.category)}</span>
          <h3 class="product-card-title" data-action="view">${U.escapeHTML(product.name)}</h3>
          ${U.renderStars(product.rating, product.reviewCount)}
          <div>
            <span class="badge ${stockInfo.badgeClass}">${U.escapeHTML(stockInfo.label)}</span>
          </div>
          <div class="product-price-group">
            <span class="product-price">${U.formatCurrency(product.price)}</span>
            ${product.originalPrice > product.price ? `<span class="product-original-price">${U.formatCurrency(product.originalPrice)}</span>` : ''}
          </div>
          <div class="product-card-footer">
            <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-action="add-cart" ${product.stock <= 0 ? 'disabled' : ''}>
              ${product.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}
            </button>
            <a href="product-details.html?id=${encodeURIComponent(product.id)}" class="btn btn-outline btn-sm">Details</a>
          </div>
        </div>
      </article>
    `;
  }

  /**
   * Attaches delegated click events for Add to Cart, Wishlist toggle, and View Details.
   */
  function attachProductGridEvents(container) {
    if (!container || container.dataset.bound === 'true') return;
    container.dataset.bound = 'true';

    container.addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;
      const card = actionEl.closest('[data-product-id]');
      if (!card) return;
      const pid = card.getAttribute('data-product-id');
      const action = actionEl.getAttribute('data-action');

      if (action === 'view') {
        global.location.href = `product-details.html?id=${encodeURIComponent(pid)}`;
      } else if (action === 'add-cart') {
        if (global.ShopCart) global.ShopCart.addItem(pid, 1);
      } else if (action === 'wishlist') {
        if (global.ShopWishlist) {
          const res = global.ShopWishlist.toggle(pid);
          actionEl.classList.toggle('active', res.added);
          actionEl.textContent = res.added ? '♥' : '♡';
          actionEl.setAttribute('aria-label', res.added ? 'Remove from wishlist' : 'Add to wishlist');
        }
      }
    });
  }

  function renderSkeletons(container, count = 8) {
    if (!container) return;
    container.innerHTML = Array.from({ length: count })
      .map(
        () => `
        <div class="skeleton-card" aria-hidden="true">
          <div class="skeleton" style="height:170px; width:100%;"></div>
          <div class="skeleton" style="height:14px; width:40%;"></div>
          <div class="skeleton" style="height:20px; width:85%;"></div>
          <div class="skeleton" style="height:20px; width:50%;"></div>
          <div class="skeleton" style="height:38px; width:100%;"></div>
        </div>`
      )
      .join('');
  }

  /* ---------------- Homepage Rendering ---------------- */

  function renderHomePage() {
    const products = S.getAll(S.KEYS.PRODUCTS);
    const categories = S.getAll(S.KEYS.CATEGORIES);
    const coupons = S.getAll(S.KEYS.COUPONS).filter((c) => c.active);

    // 1. Category Tiles
    const catContainer = document.getElementById('home-categories');
    if (catContainer) {
      catContainer.innerHTML = categories
        .slice(0, 6)
        .map((c) => {
          const count = products.filter((p) => p.category === c.name).length;
          const icon = CATEGORY_ICONS[c.name] || CATEGORY_ICONS.Accessories;
          return `
            <a href="shop.html?category=${encodeURIComponent(c.name)}" class="category-tile">
              <div class="category-icon-wrap" aria-hidden="true">${icon}</div>
              <div>
                <div class="category-tile-name">${U.escapeHTML(c.name)}</div>
                <div class="category-tile-count">${count} Products</div>
              </div>
            </a>`;
        })
        .join('');
    }

    // 2. Featured Products (max 8)
    const featuredEl = document.getElementById('home-featured');
    if (featuredEl) {
      const featured = products.filter((p) => p.featured).slice(0, 8);
      featuredEl.innerHTML = featured.map(createProductCardHTML).join('');
      attachProductGridEvents(featuredEl);
    }

    // 3. Trending Products
    const trendingEl = document.getElementById('home-trending');
    if (trendingEl) {
      const trending = products.filter((p) => p.trending).slice(0, 4);
      trendingEl.innerHTML = trending.map(createProductCardHTML).join('');
      attachProductGridEvents(trendingEl);
    }

    // 4. Coupon Highlight Strip + Special Offers (highest discounts)
    const couponEl = document.getElementById('home-coupons');
    if (couponEl) {
      couponEl.innerHTML = coupons
        .slice(0, 3)
        .map(
          (c) => `
          <div class="coupon-card">
            <div>
              <span class="coupon-code-pill">${U.escapeHTML(c.code)}</span>
              <p style="font-size:var(--text-xs); color:var(--text-muted);">${U.escapeHTML(c.description)}</p>
            </div>
            <button type="button" class="btn btn-outline btn-sm copy-coupon-btn" data-code="${U.escapeHTML(c.code)}">Copy</button>
          </div>`
        )
        .join('');

      couponEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.copy-coupon-btn');
        if (!btn) return;
        const code = btn.getAttribute('data-code');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).catch(() => {});
        }
        U.showToast(`Coupon code "${code}" copied! Apply it in your cart.`, 'success');
      });
    }

    const offersEl = document.getElementById('home-offers');
    if (offersEl) {
      const topDiscounts = [...products]
        .sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0))
        .slice(0, 4);
      offersEl.innerHTML = topDiscounts.map(createProductCardHTML).join('');
      attachProductGridEvents(offersEl);
    }

    // 5. Best Sellers (by popularity)
    const bestEl = document.getElementById('home-bestsellers');
    if (bestEl) {
      const best = [...products].sort((a, b) => (b.popularity || 0) - (a.popularity || 0)).slice(0, 4);
      bestEl.innerHTML = best.map(createProductCardHTML).join('');
      attachProductGridEvents(bestEl);
    }

    // 6. Newsletter Form
    const newsForm = document.getElementById('newsletter-form');
    if (newsForm) {
      newsForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const emailInput = document.getElementById('newsletter-email');
        const errEl = document.getElementById('newsletter-error');
        const email = (emailInput.value || '').trim();
        if (!U.validators.isEmail(email)) {
          emailInput.classList.add('is-invalid');
          if (errEl) errEl.textContent = 'Please enter a valid email address.';
          return;
        }
        emailInput.classList.remove('is-invalid');
        if (errEl) errEl.textContent = '';

        const list = S.getAll(S.KEYS.NEWSLETTER);
        if (!list.includes(email.toLowerCase())) {
          list.push(email.toLowerCase());
          S.set(S.KEYS.NEWSLETTER, list);
        }
        emailInput.value = '';
        U.showToast('Subscribed! Welcome to ShopSphere weekly offers.', 'success');
      });
    }
  }

  /* ---------------- Shop Page (Search, Filter, Sort, Pagination) ---------------- */

  function renderShopPage() {
    const gridEl = document.getElementById('shop-products-grid');
    if (!gridEl) return;

    const PER_PAGE = 12;
    const state = {
      search: U.getQueryParam('search') || '',
      categories: U.getQueryParam('category') ? U.getQueryParam('category').split(',').filter(Boolean) : [],
      minPrice: U.getQueryParam('minPrice') || '',
      maxPrice: U.getQueryParam('maxPrice') || '',
      minRating: Number(U.getQueryParam('rating')) || 0,
      inStockOnly: U.getQueryParam('inStock') === 'true',
      sort: U.getQueryParam('sort') || 'relevance',
      page: Math.max(1, parseInt(U.getQueryParam('page'), 10) || 1)
    };

    const searchInput = document.getElementById('shop-search-input');
    const minPriceInput = document.getElementById('filter-min-price');
    const maxPriceInput = document.getElementById('filter-max-price');
    const priceErrEl = document.getElementById('price-filter-error');
    const ratingCheck = document.getElementById('filter-rating-4');
    const inStockCheck = document.getElementById('filter-instock');
    const sortSelect = document.getElementById('shop-sort-select');
    const catListEl = document.getElementById('filter-categories-list');
    const countEl = document.getElementById('shop-results-count');
    const paginationEl = document.getElementById('shop-pagination');
    const clearBtn = document.getElementById('clear-filters-btn');

    // Sync initial control values
    if (searchInput) searchInput.value = state.search;
    if (minPriceInput) minPriceInput.value = state.minPrice;
    if (maxPriceInput) maxPriceInput.value = state.maxPrice;
    if (ratingCheck) ratingCheck.checked = state.minRating >= 4;
    if (inStockCheck) inStockCheck.checked = state.inStockOnly;
    if (sortSelect) sortSelect.value = state.sort;

    function renderCategoryFilters() {
      if (!catListEl) return;
      const products = S.getAll(S.KEYS.PRODUCTS);
      const categories = S.getAll(S.KEYS.CATEGORIES);
      catListEl.innerHTML = categories
        .map((c) => {
          const count = products.filter((p) => p.category === c.name).length;
          const checked = state.categories.includes(c.name) ? 'checked' : '';
          return `
            <div class="filter-option">
              <label>
                <input type="checkbox" class="cat-filter-cb" value="${U.escapeHTML(c.name)}" ${checked}>
                <span>${U.escapeHTML(c.name)}</span>
              </label>
              <span style="font-size:var(--text-xs); color:var(--text-muted);">(${count})</span>
            </div>`;
        })
        .join('');
    }

    function applyFiltersAndRender() {
      const products = S.getAll(S.KEYS.PRODUCTS);
      const minP = state.minPrice !== '' ? Number(state.minPrice) : null;
      const maxP = state.maxPrice !== '' ? Number(state.maxPrice) : null;

      if (minP !== null && maxP !== null && minP > maxP) {
        if (priceErrEl) priceErrEl.textContent = 'Min price cannot exceed Max price.';
        return;
      }
      if (priceErrEl) priceErrEl.textContent = '';

      // Update URL
      U.setQueryParams({
        search: state.search,
        category: state.categories.length ? state.categories.join(',') : '',
        minPrice: state.minPrice,
        maxPrice: state.maxPrice,
        rating: state.minRating >= 4 ? '4' : '',
        inStock: state.inStockOnly ? 'true' : '',
        sort: state.sort !== 'relevance' ? state.sort : '',
        page: state.page > 1 ? state.page : ''
      });

      const q = state.search.trim().toLowerCase();
      let filtered = products.filter((p) => {
        // Search
        if (q) {
          const inName = p.name.toLowerCase().includes(q);
          const inCat = p.category.toLowerCase().includes(q);
          const inTags = Array.isArray(p.tags) && p.tags.some((t) => t.toLowerCase().includes(q));
          if (!inName && !inCat && !inTags) return false;
        }
        // Category
        if (state.categories.length > 0 && !state.categories.includes(p.category)) {
          return false;
        }
        // Price range
        if (minP !== null && !Number.isNaN(minP) && p.price < minP) return false;
        if (maxP !== null && !Number.isNaN(maxP) && p.price > maxP) return false;
        // Rating
        if (state.minRating > 0 && p.rating < state.minRating) return false;
        // In stock
        if (state.inStockOnly && p.stock <= 0) return false;
        return true;
      });

      // Sort
      filtered = [...filtered];
      if (state.sort === 'price-asc') {
        filtered.sort((a, b) => a.price - b.price);
      } else if (state.sort === 'price-desc') {
        filtered.sort((a, b) => b.price - a.price);
      } else if (state.sort === 'popularity') {
        filtered.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
      } else if (state.sort === 'newest') {
        filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      } else {
        // Relevance: featured first, then popularity
        filtered.sort((a, b) => Number(b.featured) - Number(a.featured) || (b.popularity || 0) - (a.popularity || 0));
      }

      const totalFiltered = filtered.length;
      const totalPages = Math.max(1, Math.ceil(totalFiltered / PER_PAGE));
      if (state.page > totalPages) state.page = 1;

      const startIdx = (state.page - 1) * PER_PAGE;
      const pageItems = filtered.slice(startIdx, startIdx + PER_PAGE);

      if (countEl) {
        countEl.textContent =
          totalFiltered === 0
            ? 'Showing 0 products'
            : `Showing ${startIdx + 1}–${startIdx + pageItems.length} of ${totalFiltered} products`;
      }

      if (pageItems.length === 0) {
        gridEl.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1;">
            <div class="empty-state-icon" aria-hidden="true">🔍</div>
            <h2 class="empty-state-title">No matching products found</h2>
            <p class="empty-state-text">Try adjusting your search keywords, price range, or category filters.</p>
            <button type="button" class="btn btn-primary" id="empty-clear-filters">Clear All Filters</button>
          </div>`;
        if (paginationEl) paginationEl.innerHTML = '';
        const emptyClear = document.getElementById('empty-clear-filters');
        if (emptyClear) emptyClear.addEventListener('click', resetAllFilters);
        return;
      }

      gridEl.innerHTML = pageItems.map(createProductCardHTML).join('');
      attachProductGridEvents(gridEl);
      renderPagination(totalPages);
    }

    function renderPagination(totalPages) {
      if (!paginationEl) return;
      if (totalPages <= 1) {
        paginationEl.innerHTML = '';
        return;
      }
      let html = `<button type="button" class="page-btn" data-page="${state.page - 1}" ${state.page <= 1 ? 'disabled' : ''}>Prev</button>`;
      for (let i = 1; i <= totalPages; i++) {
        html += `<button type="button" class="page-btn ${i === state.page ? 'active' : ''}" data-page="${i}">${i}</button>`;
      }
      html += `<button type="button" class="page-btn" data-page="${state.page + 1}" ${state.page >= totalPages ? 'disabled' : ''}>Next</button>`;
      paginationEl.innerHTML = html;
    }

    function resetAllFilters() {
      state.search = '';
      state.categories = [];
      state.minPrice = '';
      state.maxPrice = '';
      state.minRating = 0;
      state.inStockOnly = false;
      state.sort = 'relevance';
      state.page = 1;

      if (searchInput) searchInput.value = '';
      if (minPriceInput) minPriceInput.value = '';
      if (maxPriceInput) maxPriceInput.value = '';
      if (priceErrEl) priceErrEl.textContent = '';
      if (ratingCheck) ratingCheck.checked = false;
      if (inStockCheck) inStockCheck.checked = false;
      if (sortSelect) sortSelect.value = 'relevance';
      renderCategoryFilters();
      applyFiltersAndRender();
    }

    renderCategoryFilters();

    // Events
    if (searchInput) {
      searchInput.addEventListener(
        'input',
        U.debounce(() => {
          state.search = searchInput.value;
          state.page = 1;
          applyFiltersAndRender();
        }, 250)
      );
    }

    if (catListEl) {
      catListEl.addEventListener('change', (e) => {
        if (!e.target.classList.contains('cat-filter-cb')) return;
        const checked = Array.from(catListEl.querySelectorAll('.cat-filter-cb:checked')).map((el) => el.value);
        state.categories = checked;
        state.page = 1;
        applyFiltersAndRender();
      });
    }

    const handlePrice = U.debounce(() => {
      state.minPrice = minPriceInput ? minPriceInput.value : '';
      state.maxPrice = maxPriceInput ? maxPriceInput.value : '';
      state.page = 1;
      applyFiltersAndRender();
    }, 250);

    if (minPriceInput) minPriceInput.addEventListener('input', handlePrice);
    if (maxPriceInput) maxPriceInput.addEventListener('input', handlePrice);

    if (ratingCheck) {
      ratingCheck.addEventListener('change', () => {
        state.minRating = ratingCheck.checked ? 4 : 0;
        state.page = 1;
        applyFiltersAndRender();
      });
    }

    if (inStockCheck) {
      inStockCheck.addEventListener('change', () => {
        state.inStockOnly = inStockCheck.checked;
        state.page = 1;
        applyFiltersAndRender();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        state.sort = sortSelect.value;
        state.page = 1;
        applyFiltersAndRender();
      });
    }

    if (paginationEl) {
      paginationEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.page-btn');
        if (!btn || btn.disabled) return;
        state.page = parseInt(btn.getAttribute('data-page'), 10) || 1;
        applyFiltersAndRender();
        global.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    if (clearBtn) clearBtn.addEventListener('click', resetAllFilters);

    // Mobile filter drawer
    const filterSidebar = document.getElementById('filter-sidebar');
    const filterOpenBtn = document.getElementById('mobile-filter-open');
    const filterCloseBtn = document.getElementById('mobile-filter-close');
    if (filterOpenBtn && filterSidebar) {
      filterOpenBtn.addEventListener('click', () => filterSidebar.classList.add('open'));
    }
    if (filterCloseBtn && filterSidebar) {
      filterCloseBtn.addEventListener('click', () => filterSidebar.classList.remove('open'));
    }

    // Show subtle loading skeleton on first render
    renderSkeletons(gridEl, 8);
    setTimeout(applyFiltersAndRender, 300);
  }

  /* ---------------- Product Details Page ---------------- */

  function renderProductDetailsPage() {
    const container = document.getElementById('product-details-container');
    if (!container) return;

    const pid = U.getQueryParam('id');
    const product = pid ? S.getById(S.KEYS.PRODUCTS, pid) : null;

    if (!product) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon" aria-hidden="true">!</div>
          <h1 class="empty-state-title">Product Not Found</h1>
          <p class="empty-state-text">The product you are looking for may have been removed or the link is invalid.</p>
          <a href="shop.html" class="btn btn-primary">Back to Shop</a>
        </div>`;
      return;
    }

    document.title = `${product.name} — ShopSphere`;
    const imgSrc = U.resolveImagePath(product.image);
    const stockInfo = U.getStockStatus(product.stock);
    const discount = product.discountPercent || U.calcDiscountPercent(product.price, product.originalPrice);
    const wished = global.ShopWishlist ? global.ShopWishlist.isInWishlist(product.id) : false;

    const estDate = new Date();
    estDate.setDate(estDate.getDate() + 5);

    container.innerHTML = `
      <nav class="breadcrumbs" aria-label="Breadcrumb">
        <a href="index.html">Home</a>
        <span aria-hidden="true">&rsaquo;</span>
        <a href="shop.html?category=${encodeURIComponent(product.category)}">${U.escapeHTML(product.category)}</a>
        <span aria-hidden="true">&rsaquo;</span>
        <span aria-current="page" style="color:var(--text); font-weight:600;">${U.escapeHTML(product.name)}</span>
      </nav>

      <div class="product-detail-card">
        <div>
          <div class="detail-gallery-main">
            <img id="detail-main-img" src="${U.escapeHTML(imgSrc)}" alt="${U.escapeHTML(product.name)}" onerror="this.src='assets/images/placeholder.svg'">
          </div>
          <div class="detail-thumbs" aria-label="Product thumbnails">
            <button type="button" class="detail-thumb-btn active" data-filter="none">
              <img src="${U.escapeHTML(imgSrc)}" alt="${U.escapeHTML(product.name)} front view" onerror="this.src='assets/images/placeholder.svg'">
            </button>
            <button type="button" class="detail-thumb-btn" data-filter="brightness(1.06) contrast(1.06)">
              <img src="${U.escapeHTML(imgSrc)}" alt="${U.escapeHTML(product.name)} studio highlight" style="filter:brightness(1.06) contrast(1.06);" onerror="this.src='assets/images/placeholder.svg'">
            </button>
            <button type="button" class="detail-thumb-btn" data-filter="saturate(1.25)">
              <img src="${U.escapeHTML(imgSrc)}" alt="${U.escapeHTML(product.name)} vibrant view" style="filter:saturate(1.25);" onerror="this.src='assets/images/placeholder.svg'">
            </button>
          </div>
        </div>

        <div>
          <span class="badge badge-info" style="margin-bottom:var(--space-2);">${U.escapeHTML(product.category)}</span>
          <h1 style="font-size:clamp(1.5rem, 2.5vw, 2rem); font-weight:800; line-height:1.2; margin-bottom:var(--space-3);">${U.escapeHTML(product.name)}</h1>
          <div style="display:flex; align-items:center; gap:var(--space-4); flex-wrap:wrap;">
            ${U.renderStars(product.rating, product.reviewCount)}
            <span class="badge ${stockInfo.badgeClass}">${U.escapeHTML(stockInfo.label)}</span>
          </div>

          <div class="detail-price-row">
            <span class="detail-price">${U.formatCurrency(product.price)}</span>
            ${product.originalPrice > product.price ? `<span class="detail-original-price">${U.formatCurrency(product.originalPrice)}</span>` : ''}
            ${discount > 0 ? `<span class="badge badge-discount">Save ${discount}%</span>` : ''}
          </div>

          <p style="color:var(--text-muted); line-height:1.7; margin-bottom:var(--space-5);">${U.escapeHTML(product.description)}</p>

          <div style="background:var(--bg); border:1px solid var(--border); border-radius:var(--radius-md); padding:var(--space-3) var(--space-4); font-size:var(--text-sm); margin-bottom:var(--space-5);">
            <strong>Delivery Estimate:</strong> Arrives by <strong>${U.formatDate(estDate.toISOString())}</strong> &bull; Free delivery above ${U.formatCurrency(999)}.
          </div>

          <div style="display:flex; align-items:center; gap:var(--space-4); flex-wrap:wrap;">
            <div>
              <span style="font-size:var(--text-xs); font-weight:700; display:block; margin-bottom:4px;">Quantity</span>
              <div class="qty-stepper">
                <button type="button" class="qty-btn" id="detail-qty-dec" ${product.stock <= 0 ? 'disabled' : ''}>−</button>
                <span class="qty-value" id="detail-qty-val">${product.stock <= 0 ? 0 : 1}</span>
                <button type="button" class="qty-btn" id="detail-qty-inc" ${product.stock <= 0 ? 'disabled' : ''}>+</button>
              </div>
            </div>
            <div id="detail-stock-msg" style="font-size:var(--text-xs); color:var(--warning); font-weight:600;"></div>
          </div>

          <div class="detail-actions-row">
            <button type="button" id="detail-add-cart" class="btn btn-primary btn-lg" ${product.stock <= 0 ? 'disabled' : ''}>
              ${product.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}
            </button>
            <button type="button" id="detail-buy-now" class="btn btn-secondary btn-lg" ${product.stock <= 0 ? 'disabled' : ''}>
              Buy Now
            </button>
            <button type="button" id="detail-wishlist-btn" class="btn btn-outline btn-lg">
              ${wished ? '♥ Saved in Wishlist' : '♡ Add to Wishlist'}
            </button>
          </div>
        </div>
      </div>

      <section class="section" aria-label="Related Products">
        <div class="section-header">
          <h2 class="section-title">Related Products</h2>
          <a href="shop.html?category=${encodeURIComponent(product.category)}" class="btn btn-outline btn-sm">View All in ${U.escapeHTML(product.category)}</a>
        </div>
        <div class="product-grid" id="related-products-grid"></div>
      </section>
    `;

    // Thumbnail switching
    const mainImg = document.getElementById('detail-main-img');
    container.querySelectorAll('.detail-thumb-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.detail-thumb-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        mainImg.style.filter = btn.getAttribute('data-filter') || 'none';
      });
    });

    // Quantity selector
    let selectedQty = product.stock > 0 ? 1 : 0;
    const qtyValEl = document.getElementById('detail-qty-val');
    const stockMsgEl = document.getElementById('detail-stock-msg');
    const decBtn = document.getElementById('detail-qty-dec');
    const incBtn = document.getElementById('detail-qty-inc');

    if (decBtn && incBtn && product.stock > 0) {
      decBtn.addEventListener('click', () => {
        if (selectedQty > 1) {
          selectedQty -= 1;
          qtyValEl.textContent = String(selectedQty);
          stockMsgEl.textContent = '';
        }
      });
      incBtn.addEventListener('click', () => {
        if (selectedQty < product.stock) {
          selectedQty += 1;
          qtyValEl.textContent = String(selectedQty);
          stockMsgEl.textContent = '';
        } else {
          stockMsgEl.textContent = `Maximum available stock (${product.stock}) reached.`;
          U.showToast(`Only ${product.stock} unit(s) available in stock.`, 'warning');
        }
      });
    }

    const addBtn = document.getElementById('detail-add-cart');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        if (global.ShopCart) global.ShopCart.addItem(product.id, selectedQty);
      });
    }

    const buyBtn = document.getElementById('detail-buy-now');
    if (buyBtn) {
      buyBtn.addEventListener('click', () => {
        if (global.ShopCart) {
          const res = global.ShopCart.addItem(product.id, selectedQty);
          if (res.ok) {
            if (global.ShopAuth && !global.ShopAuth.isLoggedIn()) {
              global.location.href = 'login.html?redirect=checkout';
            } else {
              global.location.href = 'checkout.html';
            }
          }
        }
      });
    }

    const wishBtn = document.getElementById('detail-wishlist-btn');
    if (wishBtn && global.ShopWishlist) {
      wishBtn.addEventListener('click', () => {
        const res = global.ShopWishlist.toggle(product.id);
        wishBtn.textContent = res.added ? '♥ Saved in Wishlist' : '♡ Add to Wishlist';
      });
    }

    // Related Products (same category, max 4)
    const relatedGrid = document.getElementById('related-products-grid');
    if (relatedGrid) {
      const related = S.getAll(S.KEYS.PRODUCTS)
        .filter((p) => p.category === product.category && p.id !== product.id)
        .slice(0, 4);
      relatedGrid.innerHTML =
        related.length > 0
          ? related.map(createProductCardHTML).join('')
          : '<p style="color:var(--text-muted);">No related products in this category yet.</p>';
      attachProductGridEvents(relatedGrid);
    }
  }

  global.ShopProducts = {
    createProductCardHTML,
    attachProductGridEvents,
    renderHomePage,
    renderShopPage,
    renderProductDetailsPage
  };
})(window);
