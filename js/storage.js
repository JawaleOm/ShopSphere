/**
 * storage.js — Safe LocalStorage Wrapper & Collection Helpers
 * Purpose: Provides fault-tolerant JSON persistence in browser LocalStorage
 * with automatic corrupted-key repair and QuotaExceededError handling.
 */
(function (global) {
  'use strict';

  const KEYS = {
    PRODUCTS: 'shopsphere_products',
    CATEGORIES: 'shopsphere_categories',
    CART: 'shopsphere_cart',
    USERS: 'shopsphere_users',
    CURRENT_USER: 'shopsphere_currentUser',
    WISHLIST: 'shopsphere_wishlist',
    ORDERS: 'shopsphere_orders',
    COUPONS: 'shopsphere_coupons',
    ADMIN_SESSION: 'shopsphere_adminSession',
    SETTINGS: 'shopsphere_settings',
    INITIALIZED: 'shopsphere_initialized',
    APPLIED_COUPON: 'shopsphere_appliedCoupon',
    NEWSLETTER: 'shopsphere_newsletter'
  };

  /**
   * Reads and parses JSON from LocalStorage safely.
   * Viva note: Wrapping JSON.parse in try/catch prevents the entire app from
   * crashing if a stored value is manually corrupted; it repairs the key with fallback.
   */
  function get(key, fallback = null) {
    try {
      const raw = global.localStorage.getItem(key);
      if (raw === null) {
        return fallback;
      }
      return JSON.parse(raw);
    } catch (error) {
      console.warn(`[ShopStorage] Corrupted JSON at key "${key}". Repairing with fallback.`, error);
      set(key, fallback);
      return fallback;
    }
  }

  /**
   * Serializes and writes a value to LocalStorage.
   * Handles QuotaExceededError gracefully with a user-friendly toast.
   */
  function set(key, value) {
    try {
      const serialized = JSON.stringify(value);
      global.localStorage.setItem(key, serialized);
      // Dispatch custom event so listeners in the same tab can sync (e.g. cart badge)
      global.dispatchEvent(new CustomEvent('shopsphere:storage', { detail: { key } }));
      return true;
    } catch (error) {
      const isQuota =
        error &&
        (error.name === 'QuotaExceededError' ||
          error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
          error.code === 22);
      if (isQuota) {
        const msg = 'Storage limit reached! Please remove unused items or upload a smaller image.';
        if (global.ShopUtils && typeof global.ShopUtils.showToast === 'function') {
          global.ShopUtils.showToast(msg, 'error', 4500);
        } else {
          console.error('[ShopStorage]', msg);
        }
      } else {
        console.error(`[ShopStorage] Failed to write key "${key}":`, error);
      }
      return false;
    }
  }

  /**
   * Removes a key from LocalStorage.
   */
  function remove(key) {
    try {
      global.localStorage.removeItem(key);
      global.dispatchEvent(new CustomEvent('shopsphere:storage', { detail: { key } }));
      return true;
    } catch (error) {
      console.error(`[ShopStorage] Failed to remove key "${key}":`, error);
      return false;
    }
  }

  /**
   * Generic helper: returns all items in an array collection.
   */
  function getAll(key) {
    const data = get(key, []);
    return Array.isArray(data) ? data : [];
  }

  /**
   * Generic helper: finds a single item by its `id` property.
   */
  function getById(key, id) {
    return getAll(key).find((item) => item && item.id === id) || null;
  }

  /**
   * Generic helper: appends a new item to an array collection.
   */
  function add(key, item) {
    const items = getAll(key);
    items.push(item);
    return set(key, items);
  }

  /**
   * Generic helper: updates an existing item by `id` with a partial patch object.
   */
  function update(key, id, patch) {
    const items = getAll(key);
    let updated = false;
    const next = items.map((item) => {
      if (item && item.id === id) {
        updated = true;
        return Object.assign({}, item, patch);
      }
      return item;
    });
    if (!updated) return false;
    return set(key, next);
  }

  /**
   * Generic helper: removes an item by `id` from an array collection.
   */
  function removeById(key, id) {
    const items = getAll(key);
    const next = items.filter((item) => item && item.id !== id);
    if (next.length === items.length) return false;
    return set(key, next);
  }

  global.ShopStorage = {
    KEYS,
    get,
    set,
    remove,
    getAll,
    getById,
    add,
    update,
    removeById
  };
})(window);
