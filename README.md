<div align="center">
  <img src="assets/logo/logo.svg" alt="ShopSphere Logo" height="58" />
  <h1>ShopSphere — Online Shopping Cart &amp; E-Commerce Management System</h1>
  <p>A zero-backend, browser-native e-commerce storefront and SaaS-style admin dashboard built with HTML5, CSS3, Vanilla JavaScript, and LocalStorage.</p>

  <p>
    <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5" />
    <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3" />
    <img src="https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=1f2430" alt="Vanilla JavaScript" />
    <img src="https://img.shields.io/badge/Storage-LocalStorage-3f2fa8?style=for-the-badge" alt="LocalStorage" />
    <img src="https://img.shields.io/badge/License-MIT-16a34a?style=for-the-badge" alt="License MIT" />
    <a href="https://jawaleom.github.io/ShopSphere/">
      <img src="https://img.shields.io/badge/Live_Demo-GitHub_Pages-7c3aed?style=for-the-badge" alt="Live Demo" />
    </a>
  </p>
</div>

---

## Live Demo

- **Customer Storefront**: [https://jawaleom.github.io/ShopSphere/](https://jawaleom.github.io/ShopSphere/)
- **Admin Dashboard Login**: [https://jawaleom.github.io/ShopSphere/admin/login.html](https://jawaleom.github.io/ShopSphere/admin/login.html)

*(Runs completely in the browser—no installation, backend server, or database setup required.)*

---

## Demo Credentials & Coupons

> **Note:** All credentials below are **demonstration credentials** stored in browser `LocalStorage` for academic evaluation.

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@shopsphere.com` | `admin123` |
| **Customer 1** | `rahul@example.com` | `password123` |
| **Customer 2** | `priya@example.com` | `password123` |

### Active Coupon Codes
- `WELCOME10` — 10% off on orders of ₹500 or more
- `SAVE20` — 20% off (max ₹1,500) on orders above ₹2,000
- `FREESHIP` — Free delivery on orders above ₹299

---

## Project Overview & Objectives

**ShopSphere** is an MCA Semester 1 Web Development practical project designed to demonstrate a full-featured online shopping experience alongside a real-time administrative management portal using only core web standards.

### Key Objectives
- Implement a complete **single-source-of-truth** client architecture where admin product, stock, category, and order status updates propagate instantaneously to the customer storefront and order history.
- Practice clean, modular **Vanilla ES6+ JavaScript** (`IIFE` namespaces, DOM event delegation, XSS escaping, functional array pipelines) with zero external JS or CSS frameworks.
- Deliver a responsive, accessible UI (`320px` to `1440px+`) using CSS variables, CSS Grid, Flexbox, and custom SVG illustrations.

---

## Features

### Customer Website
- **Homepage (`index.html`)**: Hero showcase, 6 category tiles, featured picks, trending horizontal strip, special offers with clickable coupon copy, best sellers, customer benefits, and validated newsletter signup.
- **Catalog Discovery (`shop.html`)**: Debounced search, multi-category filters with live counts, min/max price validation, 4+ star rating filter, in-stock-only toggle, 5 sort options, pagination (12/page), URL query sync, skeleton loaders, and mobile filter drawer.
- **Product Details (`product-details.html`)**: Breadcrumbs, hover-zoom gallery with thumbnail switcher, live stock badge, delivery estimate, stock-capped quantity stepper, Add to Cart, Buy Now, Wishlist toggle, and related products.
- **Shopping Cart (`cart.html`)**: Stores `{ productId, quantity }` only (reading prices and stock live), merges duplicate adds, enforces stock caps, validates coupons & minimum-order rules dynamically, and calculates delivery (`₹49` under `₹999`, free at `₹999+`).
- **Checkout & Receipt (`checkout.html`, `order-success.html`)**: Customer auth & empty-cart guards, pre-filled profile shipping address, Indian states dropdown, COD / UPI (demo) / Card (demo) inline validation, stock verification & deduction, unique order ID, and printable receipt.
- **User Accounts (`login.html`, `register.html`, `profile.html`, `wishlist.html`)**: Registration with password strength indicator, redirect-and-return login, guest-to-user wishlist merge, editable profile/password, and order history timeline with Pending order cancellation (restoring stock).

### Admin Dashboard (`/admin`)
- **Isolated Auth Guard (`admin/login.html`)**: Customer sessions cannot access admin routes; fixed sidebar with mobile drawer and topbar notification bell for low-stock and pending-order alerts.
- **Analytics Overview (`admin/dashboard.html`)**: 6 live KPI cards + 4 Chart.js visualizations (Revenue Trend, Monthly Orders, Order Status Distribution, Sales by Category) + recent orders, top-selling products, and recent customers.
- **Product Management (`admin/products.html`)**: Full CRUD modal with URL or `<canvas>`-compressed file upload (max 600px, JPEG 0.7), inline price & stock updates, filters, sorting, pagination, and automatic cart/wishlist cleanup on delete.
- **Category Management (`admin/categories.html`)**: Add, rename (auto-updates products), and delete categories (with product reassignment modal when in use).
- **Order Management (`admin/orders.html`)**: Search/filter, printable invoice modal, live status dropdown appending `statusHistory`, and one-time stock restoration on cancellation.
- **Customer Management (`admin/customers.html`)**: Order counts, non-cancelled total spending, and customer order history modal.
- **Inventory Management (`admin/inventory.html`)**: Low-stock alert banner, visual stock bars, low/out-of-stock filters, and quick `-1` / `+5` / exact stock controls.
- **Reports (`admin/reports.html`)**: Date-range filtering, revenue by category, top products, payment split, status counts, Blob CSV export, and print report.
- **Settings (`admin/settings.html`)**: Store name, currency symbol, delivery charge/threshold, low-stock threshold, coupon CRUD, demo admin password change, and **Reset Demo Data**.

---

## Technologies Used

- **HTML5**: Semantic landmarks, accessible forms, `aria-*` attributes, data tables.
- **CSS3**: `:root` design tokens, CSS Grid, Flexbox, responsive breakpoints, print media queries, `prefers-reduced-motion` (no Bootstrap, Tailwind, or CSS frameworks).
- **Vanilla JavaScript (ES6+)**: Classic modular scripts via `IIFE` namespaces (no React, Vue, Angular, Node backend, or build tools).
- **LocalStorage**: Client-side JSON persistence with corruption self-healing and `QuotaExceededError` handling.
- **CDN Extras**: [Chart.js](https://www.chartjs.org/) (dashboard charts with offline fallback) and [Inter](https://fonts.google.com/specimen/Inter) font.

---

## Screenshots

> Save `1440px` desktop screenshots inside `docs/screenshots/` using the filenames below to replace the placeholder previews.

| Storefront Home | Shop & Filters |
| :---: | :---: |
| ![Home Screenshot](docs/screenshots/home.png) | ![Shop Screenshot](docs/screenshots/shop.png) |
| **Shopping Cart** | **Checkout Flow** |
| ![Cart Screenshot](docs/screenshots/cart.png) | ![Checkout Screenshot](docs/screenshots/checkout.png) |
| **Admin Dashboard** | **Admin Products CRUD** |
| ![Admin Dashboard Screenshot](docs/screenshots/admin-dashboard.png) | ![Admin Products Screenshot](docs/screenshots/admin-products.png) |

---

## Folder Structure

```text
ShopSphere/
├── .github/ISSUE_TEMPLATE/bug_report.md
├── .gitattributes
├── .gitignore
├── .nojekyll
├── LICENSE
├── README.md
├── index.html
├── shop.html
├── product-details.html
├── cart.html
├── checkout.html
├── order-success.html
├── login.html
├── register.html
├── wishlist.html
├── profile.html
├── admin/
│   ├── login.html
│   ├── dashboard.html
│   ├── products.html
│   ├── categories.html
│   ├── orders.html
│   ├── customers.html
│   ├── inventory.html
│   ├── reports.html
│   └── settings.html
├── css/
│   ├── style.css
│   ├── components.css
│   ├── responsive.css
│   └── admin.css
├── js/
│   ├── storage.js
│   ├── data.js
│   ├── utils.js
│   ├── auth.js
│   ├── products.js
│   ├── cart.js
│   ├── wishlist.js
│   ├── checkout.js
│   ├── orders.js
│   ├── layout.js
│   ├── dashboard.js
│   ├── admin-products.js
│   ├── admin-orders.js
│   ├── admin-customers.js
│   ├── admin-categories.js
│   ├── admin-inventory.js
│   ├── admin-reports.js
│   ├── admin-settings.js
│   └── admin-common.js
├── assets/
│   ├── logo/ (logo.svg, logo-mark.svg, favicon.svg)
│   └── images/ (hero-showcase.svg, placeholder.svg, prod-01.svg .. prod-30.svg)
└── docs/
    └── screenshots/
```

---

## How to Run

### Option 1: Open the Live Demo
Visit **[https://jawaleom.github.io/ShopSphere/](https://jawaleom.github.io/ShopSphere/)** in any modern browser.

### Option 2: Run Locally with VS Code Live Server
1. Clone or download this repository and open the `ShopSphere` folder in **VS Code**.
2. Install the **Live Server** extension (`ritwickdey.LiveServer`).
3. Right-click `index.html` and choose **Open with Live Server**.
4. *(No `npm install`, no build step, and no backend required.)*

---

## How the Data Works

ShopSphere stores all state in browser `LocalStorage` under `shopsphere_*` keys:
- `shopsphere_products`, `shopsphere_categories`, `shopsphere_coupons`, `shopsphere_settings`
- `shopsphere_cart` (`[{ productId, quantity }]` — prices & stock are always read live from products)
- `shopsphere_appliedCoupon`, `shopsphere_wishlist` (keyed by `userId` / `guest`)
- `shopsphere_users`, `shopsphere_currentUser`, `shopsphere_orders` (item snapshots at checkout)
- `shopsphere_adminSession`, `shopsphere_newsletter`, `shopsphere_initialized`

On first visit, `js/data.js` seeds the catalog, coupons, 2 demo customers, and 14 historical orders. You can restore the clean seed state anytime via **Admin → Settings → Reset Demo Data**.

---

## Academic Learning Outcomes

| Concept Demonstrated | Files |
| :--- | :--- |
| Semantic HTML5, Forms & Accessibility (`aria-*`, labels, print CSS) | `index.html`, `shop.html`, `checkout.html`, `admin/*.html` |
| CSS Design Tokens, Grid, Flexbox & Responsive Breakpoints | `css/style.css`, `css/components.css`, `css/admin.css`, `css/responsive.css` |
| LocalStorage Serialization, Error Handling & Data Seeding | `js/storage.js`, `js/data.js` |
| DOM Manipulation, Event Delegation & XSS Escaping (`escapeHTML`) | `js/layout.js`, `js/products.js`, `js/utils.js` |
| ES6+ Array Pipelines (`map`, `filter`, `reduce`, `sort`, `find`) | `js/cart.js`, `js/dashboard.js`, `js/admin-reports.js` |
| Asynchronous UX (`Promise` modals, `FileReader`, `<canvas>` image resize) | `js/utils.js`, `js/admin-products.js` |

---

## Limitations

- **Frontend-only simulation**: Data is stored per-browser in `LocalStorage` rather than a shared server database.
- **Demo authentication & payments**: Passwords are stored in plain text for academic clarity, and UPI/Card inputs only perform client-side format validation (card details are never saved).

---

## Project Information

- **Student Name**: `Om Jawale`
- **Roll Number**: `80`
- **Course**: `MCA, Semester 1`
- **Subject**: `Client-Side Web Development`
- **Institution**: `BHARATI VIDYAPEETH (DEEMED TO BE UNIVERSITY)
INSTITUTE OF MANAGEMENT AND ENTREPRENEURSHIP DEVELOPMENT (IMED), PUNE
`
- **Faculty Guide**: `Mrs. Swati Desai`

---

## License

This project is licensed under the [MIT License](LICENSE).
