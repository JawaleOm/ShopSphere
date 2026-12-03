/**
 * utils.js — Shared Formatters, Validators, Sanitizer, Toasts & Modals
 * Purpose: Centralizes reusable UI and data helpers to prevent code duplication.
 */
(function (global) {
  'use strict';

  /**
   * Returns '../' when inside /admin/, otherwise './' so asset paths work everywhere.
   */
  function getBasePath() {
    const path = global.location.pathname.replace(/\\/g, '/');
    return path.includes('/admin/') ? '../' : '';
  }

  /**
   * Escapes user-provided strings before inserting into innerHTML.
   * Viva note: Prevents broken HTML markup and XSS injection in dynamic DOM templates.
   */
  function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Formats a number as Indian Rupees (or configured currency symbol).
   */
  function formatCurrency(amount) {
    const settings = global.ShopStorage
      ? global.ShopStorage.get(global.ShopStorage.KEYS.SETTINGS, {})
      : {};
    const symbol = (settings && settings.currencySymbol) || '₹';
    const numeric = Number(amount) || 0;
    const formatted = new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: 0
    }).format(Math.round(numeric));
    return `${symbol}${formatted}`;
  }

  /**
   * Formats an ISO date string into a readable short date (e.g., 15 Jan 2026).
   */
  function formatDate(isoString) {
    if (!isoString) return '—';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  /**
   * Formats an ISO date string with date and time.
   */
  function formatDateTime(isoString) {
    if (!isoString) return '—';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /**
   * Debounce helper for search inputs and live filters.
   */
  function debounce(fn, delay = 250) {
    let timer = null;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  /**
   * Reads a URL query parameter by name.
   */
  function getQueryParam(name) {
    const params = new URLSearchParams(global.location.search);
    return params.get(name);
  }

  /**
   * Updates URL query parameters without reloading the page.
   */
  function setQueryParams(paramsObj) {
    const url = new URL(global.location.href);
    Object.keys(paramsObj).forEach((key) => {
      const val = paramsObj[key];
      if (val === null || val === undefined || val === '' || val === false) {
        url.searchParams.delete(key);
      } else {
        url.searchParams.set(key, String(val));
      }
    });
    global.history.replaceState({}, '', url.toString());
  }

  /**
   * Validation helpers used across Auth, Checkout, and Admin forms.
   */
  const validators = {
    isEmail(val) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val || '').trim());
    },
    email(val) {
      return validators.isEmail(val);
    },
    isIndianMobile(val) {
      return /^[6-9]\d{9}$/.test(String(val || '').trim());
    },
    mobile(val) {
      return validators.isIndianMobile(val);
    },
    isPinCode(val) {
      return /^\d{6}$/.test(String(val || '').trim());
    },
    pin(val) {
      return validators.isPinCode(val);
    },
    isUpiId(val) {
      return /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(String(val || '').trim());
    },
    isCardNumber(val) {
      const digits = String(val || '').replace(/\s+/g, '');
      return /^\d{16}$/.test(digits);
    },
    isCardExpiry(val) {
      const match = /^(\d{2})\/(\d{2})$/.exec(String(val || '').trim());
      if (!match) return false;
      const month = parseInt(match[1], 10);
      const year = 2000 + parseInt(match[2], 10);
      if (month < 1 || month > 12) return false;
      const now = new Date();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();
      if (year < currentYear) return false;
      if (year === currentYear && month < currentMonth) return false;
      return true;
    },
    isCvv(val) {
      return /^\d{3}$/.test(String(val || '').trim());
    }
  };

  /**
   * Ensures a toast container exists and renders stacked, auto-dismissing toasts.
   */
  function showToast(message, type = 'info', duration = 3000) {
    let container = document.getElementById('ss-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'ss-toast-container';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      container.setAttribute('aria-atomic', 'false');
      document.body.appendChild(container);
    }

    const icons = {
      success: '✓',
      error: '✕',
      warning: '⚠',
      info: 'ℹ'
    };

    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
      <span aria-hidden="true" style="font-weight:700;">${icons[type] || icons.info}</span>
      <span class="toast-msg">${escapeHTML(message)}</span>
      <button type="button" class="toast-close" aria-label="Close notification">&times;</button>
    `;

    const closeBtn = toast.querySelector('.toast-close');
    const removeToast = () => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    };
    closeBtn.addEventListener('click', removeToast);
    container.appendChild(toast);

    if (duration > 0) {
      setTimeout(removeToast, duration);
    }
  }

  /**
   * Creates and opens a reusable modal dialog.
   */
  function showModal({ title, contentHTML, footerHTML = '', size = '' }) {
    closeModal();
    const backdrop = document.createElement('div');
    backdrop.id = 'ss-modal-backdrop';
    backdrop.className = 'modal-backdrop open';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    const sizeClass = size === 'lg' ? 'modal-lg' : '';
    backdrop.innerHTML = `
      <div class="modal-dialog ${sizeClass}">
        <div class="modal-header">
          <h3 class="modal-title">${escapeHTML(title)}</h3>
          <button type="button" class="btn btn-outline btn-icon" id="ss-modal-close" aria-label="Close dialog">&times;</button>
        </div>
        <div class="modal-body">${contentHTML}</div>
        ${footerHTML ? `<div class="modal-footer">${footerHTML}</div>` : ''}
      </div>
    `;

    document.body.appendChild(backdrop);

    const closeBtn = backdrop.querySelector('#ss-modal-close');
    closeBtn.addEventListener('click', closeModal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });

    const onEsc = (e) => {
      if (e.key === 'Escape') {
        closeModal();
        document.removeEventListener('keydown', onEsc);
      }
    };
    document.addEventListener('keydown', onEsc);
    return backdrop;
  }

  function closeModal() {
    const existing = document.getElementById('ss-modal-backdrop');
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
  }

  /**
   * Custom Promise-based confirmation dialog (replaces native window.confirm).
   */
  function showConfirm({
    title = 'Confirm Action',
    message = 'Are you sure?',
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    danger = false
  }) {
    return new Promise((resolve) => {
      const btnClass = danger ? 'btn-danger' : 'btn-primary';
      const backdrop = showModal({
        title,
        contentHTML: `<p style="color: var(--text); line-height: 1.6;">${escapeHTML(message)}</p>`,
        footerHTML: `
          <button type="button" class="btn btn-outline" id="ss-confirm-cancel">${escapeHTML(cancelText)}</button>
          <button type="button" class="btn ${btnClass}" id="ss-confirm-ok">${escapeHTML(confirmText)}</button>
        `
      });

      const finish = (result) => {
        closeModal();
        resolve(result);
      };

      backdrop.querySelector('#ss-confirm-cancel').addEventListener('click', () => finish(false));
      backdrop.querySelector('#ss-confirm-ok').addEventListener('click', () => finish(true));
      backdrop.querySelector('#ss-modal-close').addEventListener('click', () => finish(false));
    });
  }

  /**
   * Renders star icons and review count text.
   */
  function renderStars(rating, reviewCount) {
    const r = Math.max(0, Math.min(5, Number(rating) || 0));
    const full = Math.round(r);
    const starsStr = '★'.repeat(full) + '☆'.repeat(5 - full);
    const countPart = typeof reviewCount === 'number' ? `(${reviewCount})` : '';
    return `<div class="star-rating" aria-label="Rated ${r} out of 5">
      <span class="stars" aria-hidden="true">${starsStr}</span>
      <span>${r.toFixed(1)} ${countPart}</span>
    </div>`;
  }

  /**
   * Computes stock status label and badge class using store settings threshold.
   */
  function getStockStatus(stock) {
    const settings = global.ShopStorage
      ? global.ShopStorage.get(global.ShopStorage.KEYS.SETTINGS, {})
      : {};
    const threshold = Number(settings && settings.lowStockThreshold) || 5;
    const qty = Number(stock) || 0;
    if (qty <= 0) {
      return { label: 'Out of Stock', badgeClass: 'badge-danger', state: 'out' };
    }
    if (qty <= threshold) {
      return { label: `Only ${qty} left`, badgeClass: 'badge-warning', state: 'low' };
    }
    return { label: 'In Stock', badgeClass: 'badge-success', state: 'ok' };
  }

  /**
   * Maps order status to semantic badge class.
   */
  function getOrderStatusBadge(status) {
    const map = {
      Pending: 'badge-warning',
      Processing: 'badge-info',
      Shipped: 'badge-info',
      Delivered: 'badge-success',
      Cancelled: 'badge-danger'
    };
    return map[status] || 'badge-neutral';
  }

  /**
   * Resolves a product image URL cleanly from root or /admin/ and binds placeholder fallback.
   */
  function resolveImagePath(imgPath) {
    if (!imgPath) return `${getBasePath()}assets/images/placeholder.svg`;
    if (imgPath.startsWith('data:') || imgPath.startsWith('http://') || imgPath.startsWith('https://')) {
      return imgPath;
    }
    const clean = imgPath.replace(/^\.\//, '').replace(/^\.\.\//, '');
    return `${getBasePath()}${clean}`;
  }

  /**
   * Reads an uploaded image file, resizes/compresses it via Canvas to protect LocalStorage quota.
   */
  function compressImageFile(file, maxDim = 600, quality = 0.7) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Please select a valid image file.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.onload = (event) => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image content.'));
        img.onload = () => {
          let width = img.width;
          let height = img.height;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(dataUrl);
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Computes discount percentage from price and originalPrice.
   */
  function calcDiscountPercent(price, originalPrice) {
    const p = Number(price) || 0;
    const o = Number(originalPrice) || 0;
    if (o <= p || o <= 0) return 0;
    return Math.round(((o - p) / o) * 100);
  }

  global.ShopUtils = {
    getBasePath,
    escapeHTML,
    formatCurrency,
    formatDate,
    formatDateTime,
    debounce,
    getQueryParam,
    setQueryParams,
    validators,
    showToast,
    showModal,
    closeModal,
    showConfirm,
    renderStars,
    getStockStatus,
    getOrderStatusBadge,
    resolveImagePath,
    compressImageFile,
    calcDiscountPercent
  };
})(window);
