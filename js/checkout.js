/**
 * checkout.js — Checkout Form Validation, Payment Methods & Order Submission
 * Purpose: Guards checkout.html, pre-fills customer data, validates all Indian
 * address & demo payment fields on blur/submit, and prevents double submission.
 */
(function (global) {
  'use strict';

  const U = global.ShopUtils;

  const INDIAN_STATES = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
    'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
    'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra',
    'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
    'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
    'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
  ];

  function initCheckoutPage() {
    const form = document.getElementById('checkout-form');
    if (!form) return;

    // Guards: guest -> login?redirect=checkout; empty cart -> cart.html
    if (global.ShopAuth && !global.ShopAuth.isLoggedIn()) {
      global.location.href = 'login.html?redirect=checkout';
      return;
    }

    const details = global.ShopCart ? global.ShopCart.getCartDetails(true) : null;
    if (!details || details.items.length === 0) {
      global.location.href = 'cart.html';
      return;
    }

    const user = global.ShopAuth.getCurrentUser();

    // Populate state dropdown
    const stateSelect = document.getElementById('co-state');
    if (stateSelect) {
      stateSelect.innerHTML =
        '<option value="">Select State</option>' +
        INDIAN_STATES.map((st) => `<option value="${U.escapeHTML(st)}">${U.escapeHTML(st)}</option>`).join('');
    }

    // Pre-fill profile fields
    document.getElementById('co-name').value = user.name || '';
    document.getElementById('co-email').value = user.email || '';
    document.getElementById('co-mobile').value = user.mobile || '';
    if (user.address) {
      document.getElementById('co-address').value = user.address.line || '';
      document.getElementById('co-city').value = user.address.city || '';
      document.getElementById('co-state').value = user.address.state || '';
      document.getElementById('co-pin').value = user.address.pin || '';
    }

    renderCheckoutSummary(details);

    // Payment method switching
    let selectedPayment = 'Cash on Delivery';
    const paymentCards = document.querySelectorAll('.payment-option-card');
    const upiPanel = document.getElementById('payment-upi-panel');
    const cardPanel = document.getElementById('payment-card-panel');

    function updatePaymentUI() {
      paymentCards.forEach((c) => {
        const radio = c.querySelector('input[type="radio"]');
        const active = radio.value === selectedPayment;
        c.classList.toggle('selected', active);
        radio.checked = active;
      });
      if (upiPanel) upiPanel.style.display = selectedPayment === 'UPI' ? 'block' : 'none';
      if (cardPanel) cardPanel.style.display = selectedPayment === 'Card' ? 'block' : 'none';
    }

    paymentCards.forEach((cardEl) => {
      cardEl.addEventListener('click', () => {
        selectedPayment = cardEl.querySelector('input[type="radio"]').value;
        updatePaymentUI();
      });
    });

    // Auto-format 16-digit card number with spaces
    const cardNumberInput = document.getElementById('co-card-number');
    if (cardNumberInput) {
      cardNumberInput.addEventListener('input', () => {
        const digits = cardNumberInput.value.replace(/\D/g, '').slice(0, 16);
        cardNumberInput.value = digits.replace(/(.{4})/g, '$1 ').trim();
      });
    }

    // Auto-format MM/YY expiry
    const expiryInput = document.getElementById('co-card-expiry');
    if (expiryInput) {
      expiryInput.addEventListener('input', () => {
        let digits = expiryInput.value.replace(/\D/g, '').slice(0, 4);
        if (digits.length >= 3) {
          digits = digits.slice(0, 2) + '/' + digits.slice(2);
        }
        expiryInput.value = digits;
      });
    }

    // Field-level validators
    function setFieldError(inputId, message) {
      const input = document.getElementById(inputId);
      const err = document.getElementById(`${inputId}-error`);
      if (input) input.classList.toggle('is-invalid', Boolean(message));
      if (err) err.textContent = message || '';
      return !message;
    }

    function validateField(id) {
      const val = (document.getElementById(id)?.value || '').trim();
      switch (id) {
        case 'co-name':
          return setFieldError(id, val.length >= 2 ? '' : 'Full name must be at least 2 characters.');
        case 'co-email':
          return setFieldError(id, U.validators.isEmail(val) ? '' : 'Enter a valid email address.');
        case 'co-mobile':
          return setFieldError(id, U.validators.isIndianMobile(val) ? '' : 'Enter a valid 10-digit Indian mobile starting with 6–9.');
        case 'co-address':
          return setFieldError(id, val.length >= 5 ? '' : 'Enter your complete street address.');
        case 'co-city':
          return setFieldError(id, val.length >= 2 ? '' : 'Enter a valid city name.');
        case 'co-state':
          return setFieldError(id, val ? '' : 'Please select a state.');
        case 'co-pin':
          return setFieldError(id, U.validators.isPinCode(val) ? '' : 'Enter a valid 6-digit PIN code.');
        case 'co-upi-id':
          if (selectedPayment !== 'UPI') return setFieldError(id, '');
          return setFieldError(id, U.validators.isUpiId(val) ? '' : 'Enter a valid UPI ID (e.g. rahul@okaxis).');
        case 'co-card-number':
          if (selectedPayment !== 'Card') return setFieldError(id, '');
          return setFieldError(id, U.validators.isCardNumber(val) ? '' : 'Enter a valid 16-digit card number.');
        case 'co-card-expiry':
          if (selectedPayment !== 'Card') return setFieldError(id, '');
          return setFieldError(id, U.validators.isCardExpiry(val) ? '' : 'Enter a valid future expiry (MM/YY).');
        case 'co-card-cvv':
          if (selectedPayment !== 'Card') return setFieldError(id, '');
          return setFieldError(id, U.validators.isCvv(val) ? '' : 'Enter a 3-digit CVV.');
        case 'co-card-name':
          if (selectedPayment !== 'Card') return setFieldError(id, '');
          return setFieldError(id, val.length >= 2 ? '' : 'Enter the name printed on the card.');
        default:
          return true;
      }
    }

    const fieldIds = [
      'co-name', 'co-email', 'co-mobile', 'co-address', 'co-city', 'co-state', 'co-pin',
      'co-upi-id', 'co-card-number', 'co-card-expiry', 'co-card-cvv', 'co-card-name'
    ];
    fieldIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('blur', () => validateField(id));
      }
    });

    // Submit handler with 800ms simulated processing & double-submit guard
    let submitting = false;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (submitting) return;

      let firstInvalid = null;
      fieldIds.forEach((id) => {
        const ok = validateField(id);
        if (!ok && !firstInvalid) {
          firstInvalid = document.getElementById(id);
        }
      });

      if (firstInvalid) {
        firstInvalid.focus();
        U.showToast('Please fix the highlighted checkout fields.', 'error');
        return;
      }

      submitting = true;
      const submitBtn = document.getElementById('place-order-btn');
      submitBtn.disabled = true;
      submitBtn.classList.add('loading');
      submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Processing Order...';

      setTimeout(() => {
        const res = global.ShopOrders.createOrder({
          customer: {
            name: document.getElementById('co-name').value,
            email: document.getElementById('co-email').value,
            mobile: document.getElementById('co-mobile').value
          },
          address: {
            line: document.getElementById('co-address').value,
            city: document.getElementById('co-city').value,
            state: document.getElementById('co-state').value,
            pin: document.getElementById('co-pin').value
          },
          paymentMethod: selectedPayment
        });

        if (!res.ok) {
          submitting = false;
          submitBtn.disabled = false;
          submitBtn.classList.remove('loading');
          submitBtn.textContent = 'Place Order';
          U.showToast(res.message, 'error', 4500);
          return;
        }

        // Save customer address back to profile for convenience (never store card/CVV!)
        global.ShopAuth.updateProfile({
          address: {
            line: document.getElementById('co-address').value.trim(),
            city: document.getElementById('co-city').value.trim(),
            state: document.getElementById('co-state').value.trim(),
            pin: document.getElementById('co-pin').value.trim()
          }
        });

        global.location.href = `order-success.html?id=${encodeURIComponent(res.order.id)}`;
      }, 800);
    });
  }

  function renderCheckoutSummary(details) {
    const summaryEl = document.getElementById('checkout-summary-card');
    if (!summaryEl) return;

    summaryEl.innerHTML = `
      <h2 style="font-size:var(--text-lg); font-weight:700; margin-bottom:var(--space-4);">Order Summary</h2>
      <div style="display:flex; flex-direction:column; gap:var(--space-3); margin-bottom:var(--space-4); max-height:280px; overflow-y:auto;">
        ${details.items
          .map(
            (it) => `
          <div style="display:flex; justify-content:space-between; gap:var(--space-3); font-size:var(--text-sm);">
            <div>
              <div style="font-weight:600;">${U.escapeHTML(it.product.name)}</div>
              <div style="font-size:var(--text-xs); color:var(--text-muted);">Qty: ${it.quantity} &times; ${U.formatCurrency(it.product.price)}</div>
            </div>
            <strong>${U.formatCurrency(it.lineTotal)}</strong>
          </div>`
          )
          .join('')}
      </div>
      <div style="border-top:1px solid var(--border); padding-top:var(--space-3);">
        <div class="summary-line"><span>Subtotal</span><strong>${U.formatCurrency(details.subtotal)}</strong></div>
        <div class="summary-line"><span>Discount ${details.appliedCoupon ? `(${U.escapeHTML(details.appliedCoupon.code)})` : ''}</span><strong style="color:var(--success);">−${U.formatCurrency(details.discount)}</strong></div>
        <div class="summary-line"><span>Delivery</span><strong>${details.delivery === 0 ? '<span style="color:var(--success);">FREE</span>' : U.formatCurrency(details.delivery)}</strong></div>
        <div class="summary-line summary-total"><span>Total Payable</span><span style="color:var(--primary);">${U.formatCurrency(details.total)}</span></div>
      </div>
    `;
  }

  global.ShopCheckout = {
    initCheckoutPage
  };
})(window);
