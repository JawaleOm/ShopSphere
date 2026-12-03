/**
 * auth.js — Customer & Admin Authentication
 * Purpose: Manages demo customer registration, login, logout, profile updates,
 * auth redirects, and isolated admin session authentication.
 */
(function (global) {
  'use strict';

  const S = global.ShopStorage;
  const U = global.ShopUtils;

  /**
   * Returns the currently logged-in customer object, or null.
   */
  function getCurrentUser() {
    const userId = S.get(S.KEYS.CURRENT_USER, null);
    if (!userId) return null;
    return S.getById(S.KEYS.USERS, userId);
  }

  function isLoggedIn() {
    return Boolean(getCurrentUser());
  }

  /**
   * Registers a new customer account, auto-logs in, and merges guest wishlist.
   */
  function register({ name, email, mobile, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const users = S.getAll(S.KEYS.USERS);
    const exists = users.some((u) => u.email.toLowerCase() === cleanEmail);
    if (exists) {
      return { ok: false, message: 'An account with this email already exists.' };
    }

    const newUser = {
      id: `user-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      name: String(name || '').trim(),
      email: cleanEmail,
      mobile: String(mobile || '').trim(),
      password: String(password || ''),
      registeredAt: new Date().toISOString(),
      address: null
    };

    S.add(S.KEYS.USERS, newUser);
    S.set(S.KEYS.CURRENT_USER, newUser.id);
    if (global.ShopWishlist) {
      global.ShopWishlist.mergeGuestToUser(newUser.id);
    }
    return { ok: true, user: newUser };
  }

  /**
   * Logs in a customer with email and password.
   */
  function login(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const users = S.getAll(S.KEYS.USERS);
    const user = users.find(
      (u) => u.email.toLowerCase() === cleanEmail && u.password === String(password || '')
    );
    if (!user) {
      return { ok: false, message: 'Invalid email or password.' };
    }
    S.set(S.KEYS.CURRENT_USER, user.id);
    if (global.ShopWishlist) {
      global.ShopWishlist.mergeGuestToUser(user.id);
    }
    return { ok: true, user };
  }

  /**
   * Logs out the current customer and redirects to the homepage.
   */
  function logout(redirectHome = true) {
    S.set(S.KEYS.CURRENT_USER, null);
    U.showToast('You have been logged out.', 'info');
    if (redirectHome) {
      setTimeout(() => {
        global.location.href = `${U.getBasePath()}index.html`;
      }, 350);
    }
  }

  /**
   * Updates the logged-in customer's profile details or password.
   */
  function updateProfile(patch) {
    const user = getCurrentUser();
    if (!user) return { ok: false, message: 'Not logged in.' };
    const success = S.update(S.KEYS.USERS, user.id, patch);
    return success
      ? { ok: true, user: getCurrentUser() }
      : { ok: false, message: 'Failed to update profile.' };
  }

  /**
   * Redirects guest users to login.html with ?redirect=... return parameter.
   */
  function requireCustomerAuth(redirectTarget) {
    if (isLoggedIn()) return true;
    const target = encodeURIComponent(redirectTarget || 'profile.html');
    global.location.href = `${U.getBasePath()}login.html?redirect=${target}`;
    return false;
  }

  /* ---------------- Admin Authentication (Isolated) ---------------- */

  function getAdminSession() {
    const session = S.get(S.KEYS.ADMIN_SESSION, null);
    if (session && session.loggedIn === true) {
      return session;
    }
    return null;
  }

  function isAdminLoggedIn() {
    return Boolean(getAdminSession());
  }

  function adminLogin(email, password) {
    const settings = S.get(S.KEYS.SETTINGS, {});
    const expectedEmail = (settings && settings.adminEmail) || 'admin@shopsphere.com';
    const expectedPass = (settings && settings.adminPassword) || 'admin123';
    if (
      String(email || '').trim().toLowerCase() === expectedEmail.toLowerCase() &&
      String(password || '') === expectedPass
    ) {
      const session = {
        loggedIn: true,
        email: expectedEmail,
        loginTime: new Date().toISOString()
      };
      S.set(S.KEYS.ADMIN_SESSION, session);
      return { ok: true, session };
    }
    return { ok: false, message: 'Invalid admin credentials.' };
  }

  function adminLogout() {
    S.remove(S.KEYS.ADMIN_SESSION);
    global.location.href = 'login.html';
  }

  global.ShopAuth = {
    getCurrentUser,
    isLoggedIn,
    register,
    login,
    logout,
    updateProfile,
    requireCustomerAuth,
    getAdminSession,
    isAdminLoggedIn,
    adminLogin,
    adminLogout
  };
})(window);
