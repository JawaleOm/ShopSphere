/**
 * data.js — Seed Data & Initializer
 * Purpose: Populates LocalStorage once on first visit with 6 categories,
 * 30 Indian-market products, 3 coupons, store settings, 2 demo customers,
 * and 14 historical demo orders over the last 6 months.
 */
(function (global) {
  'use strict';

  const DATA_VERSION = '1.0';

  function daysAgoISO(days) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString();
  }

  const DEFAULT_SETTINGS = {
    storeName: 'ShopSphere',
    currencySymbol: '₹',
    deliveryCharge: 49,
    freeDeliveryThreshold: 999,
    taxRate: 0,
    lowStockThreshold: 5,
    adminEmail: 'admin@shopsphere.com',
    adminPassword: 'admin123'
  };

  const DEFAULT_CATEGORIES = [
    { id: 'cat-electronics', name: 'Electronics', icon: 'cpu', description: 'Audio gear, wearables, keyboards, and smart charging tech.' },
    { id: 'cat-fashion', name: 'Fashion', icon: 'shirt', description: 'Modern apparel, footwear, bags, and everyday essentials.' },
    { id: 'cat-home', name: 'Home & Living', icon: 'home', description: 'Minimalist lighting, kitchenware, cushions, and decor.' },
    { id: 'cat-beauty', name: 'Beauty', icon: 'sparkles', description: 'Dermatologist-tested skincare, fragrances, and grooming.' },
    { id: 'cat-accessories', name: 'Accessories', icon: 'watch', description: 'Backpacks, leather wallets, timepieces, and desk stands.' },
    { id: 'cat-sports', name: 'Sports', icon: 'dumbbell', description: 'Fitness equipment, yoga gear, hydration, and activewear.' }
  ];

  const DEFAULT_COUPONS = [
    {
      code: 'WELCOME10',
      type: 'percent',
      value: 10,
      minOrder: 500,
      maxDiscount: null,
      active: true,
      description: 'Flat 10% off on orders of ₹500 or more.'
    },
    {
      code: 'SAVE20',
      type: 'percent',
      value: 20,
      minOrder: 2000,
      maxDiscount: 1500,
      active: true,
      description: '20% off on orders above ₹2,000 (max discount ₹1,500).'
    },
    {
      code: 'FREESHIP',
      type: 'freeship',
      value: 0,
      minOrder: 299,
      maxDiscount: null,
      active: true,
      description: 'Free standard delivery on orders of ₹299 or more.'
    }
  ];

  function buildProducts() {
    const raw = [
      // Electronics (5)
      {
        id: 'prod-01', name: 'SonicPulse Studio ANC Headphones', category: 'Electronics',
        description: 'Over-ear wireless headphones with hybrid active noise cancellation and 45-hour battery life. Features plush memory-foam ear cushions and dual-device Bluetooth 5.3 pairing.',
        price: 4999, originalPrice: 7999, image: 'assets/images/prod-01.svg', stock: 18,
        rating: 4.8, reviewCount: 342, popularity: 420, createdAt: daysAgoISO(12),
        featured: true, trending: true, bestSeller: true, tags: ['headphones', 'wireless', 'anc', 'audio']
      },
      {
        id: 'prod-02', name: 'ChronoFit AMOLED Smart Watch', category: 'Electronics',
        description: 'Crisp 1.43-inch AMOLED display with continuous SpO2, heart rate, and sleep tracking. Built with an IP68 water-resistant aluminum case and 10-day battery backup.',
        price: 3499, originalPrice: 5499, image: 'assets/images/prod-02.svg', stock: 4, // low stock
        rating: 4.6, reviewCount: 215, popularity: 310, createdAt: daysAgoISO(20),
        featured: true, trending: true, bestSeller: false, tags: ['smartwatch', 'fitness', 'amoled', 'wearable']
      },
      {
        id: 'prod-03', name: 'KeyForge Mechanical RGB Keyboard', category: 'Electronics',
        description: 'Compact 75% hot-swappable mechanical keyboard with tactile brown switches and PBT keycaps. Supports wired USB-C and multi-host wireless modes for seamless desk setups.',
        price: 4299, originalPrice: 5999, image: 'assets/images/prod-03.svg', stock: 14,
        rating: 4.9, reviewCount: 189, popularity: 265, createdAt: daysAgoISO(5),
        featured: true, trending: false, bestSeller: true, tags: ['keyboard', 'mechanical', 'rgb', 'gaming']
      },
      {
        id: 'prod-04', name: 'AeroPods Pro TWS Earbuds', category: 'Electronics',
        description: 'Lightweight true wireless earbuds engineered with 11mm dynamic drivers and quad-mic ENC for clear calls. Pocket-sized fast charging case delivers 32 hours of total playback.',
        price: 1799, originalPrice: 2999, image: 'assets/images/prod-04.svg', stock: 32,
        rating: 4.4, reviewCount: 510, popularity: 540, createdAt: daysAgoISO(35),
        featured: false, trending: true, bestSeller: true, tags: ['earbuds', 'tws', 'bluetooth', 'audio']
      },
      {
        id: 'prod-05', name: 'VoltCore 20000mAh 65W Power Bank', category: 'Electronics',
        description: 'High-capacity PD 65W portable charger capable of powering laptops, tablets, and smartphones simultaneously. Includes a smart digital percentage display and multi-layer surge protection.',
        price: 2499, originalPrice: 3499, image: 'assets/images/prod-05.svg', stock: 22,
        rating: 4.7, reviewCount: 144, popularity: 190, createdAt: daysAgoISO(48),
        featured: false, trending: false, bestSeller: false, tags: ['powerbank', 'charger', 'usb-c', 'travel']
      },

      // Fashion (5)
      {
        id: 'prod-06', name: 'UrbanDenim Classic Bomber Jacket', category: 'Fashion',
        description: 'Tailored cotton-blend bomber jacket designed for crisp evenings and layered street style. Finished with ribbed cuffs, smooth metal zippers, and dual utility pockets.',
        price: 2299, originalPrice: 3799, image: 'assets/images/prod-06.svg', stock: 16,
        rating: 4.5, reviewCount: 98, popularity: 155, createdAt: daysAgoISO(15),
        featured: true, trending: false, bestSeller: false, tags: ['jacket', 'denim', 'outerwear', 'men']
      },
      {
        id: 'prod-07', name: 'StrideAir Cushioned Running Sneakers', category: 'Fashion',
        description: 'Breathable knit upper sneakers paired with dual-density EVA midsoles for responsive daily comfort. Slip-resistant rubber outsole offers dependable grip on city pavement.',
        price: 2899, originalPrice: 4499, image: 'assets/images/prod-07.svg', stock: 24,
        rating: 4.7, reviewCount: 276, popularity: 380, createdAt: daysAgoISO(8),
        featured: true, trending: true, bestSeller: true, tags: ['sneakers', 'shoes', 'running', 'footwear']
      },
      {
        id: 'prod-08', name: 'LoomCraft Pure Linen Mandarin Kurta', category: 'Fashion',
        description: 'Hand-finished breathable linen-cotton kurta tailored for festive occasions and warm Indian summers. Features mother-of-pearl buttons and subtle tonal stitching.',
        price: 1499, originalPrice: 2199, image: 'assets/images/prod-08.svg', stock: 28,
        rating: 4.3, reviewCount: 112, popularity: 205, createdAt: daysAgoISO(42),
        featured: false, trending: false, bestSeller: false, tags: ['kurta', 'linen', 'ethnic', 'shirt']
      },
      {
        id: 'prod-09', name: 'AuraWeave Everyday Canvas Tote Bag', category: 'Fashion',
        description: 'Spacious 16oz organic cotton canvas tote with a padded 15-inch laptop sleeve and magnetic snap closure. Reinforced shoulder straps carry heavy daily essentials comfortably.',
        price: 999, originalPrice: 1499, image: 'assets/images/prod-09.svg', stock: 3, // low stock
        rating: 4.6, reviewCount: 84, popularity: 170, createdAt: daysAgoISO(27),
        featured: false, trending: true, bestSeller: false, tags: ['tote', 'bag', 'canvas', 'women']
      },
      {
        id: 'prod-10', name: 'Solstice Polarized Wayfarer Sunglasses', category: 'Fashion',
        description: 'UV400 polarized lenses housed in lightweight TR90 matte frames to reduce harsh glare while driving or outdoors. Includes a hard-shell travel case and microfiber cloth.',
        price: 1199, originalPrice: 1999, image: 'assets/images/prod-10.svg', stock: 35,
        rating: 4.4, reviewCount: 163, popularity: 230, createdAt: daysAgoISO(60),
        featured: false, trending: false, bestSeller: false, tags: ['sunglasses', 'eyewear', 'polarized']
      },

      // Home & Living (5)
      {
        id: 'prod-11', name: 'Lumina Nordic Warm Desk Lamp', category: 'Home & Living',
        description: 'Minimalist matte-metal study lamp with 3-stage touch dimming and an eye-care warm LED bulb. Ideal for late-night reading, study desks, and cozy bedside corners.',
        price: 1699, originalPrice: 2499, image: 'assets/images/prod-11.svg', stock: 19,
        rating: 4.7, reviewCount: 132, popularity: 210, createdAt: daysAgoISO(10),
        featured: true, trending: false, bestSeller: false, tags: ['lamp', 'lighting', 'desk', 'decor']
      },
      {
        id: 'prod-12', name: 'BrewMaster Pour-Over Coffee Maker', category: 'Home & Living',
        description: 'Borosilicate glass coffee carafe with a laser-etched stainless steel micro-filter for clean, aromatic brews. Heat-resistant silicone collar ensures comfortable pouring.',
        price: 1299, originalPrice: 1899, image: 'assets/images/prod-12.svg', stock: 0, // out of stock
        rating: 4.8, reviewCount: 204, popularity: 295, createdAt: daysAgoISO(25),
        featured: false, trending: true, bestSeller: true, tags: ['coffee', 'kitchen', 'carafe', 'brew']
      },
      {
        id: 'prod-13', name: 'CloudWeave Velvet Throw Cushion Set', category: 'Home & Living',
        description: 'Set of two ultra-soft geometric velvet cushions filled with hypoallergenic micro-plush inserts. Concealed zippers allow effortless machine washing.',
        price: 899, originalPrice: 1399, image: 'assets/images/prod-13.svg', stock: 40,
        rating: 4.2, reviewCount: 75, popularity: 140, createdAt: daysAgoISO(55),
        featured: false, trending: false, bestSeller: false, tags: ['pillow', 'cushion', 'living room', 'decor']
      },
      {
        id: 'prod-14', name: 'TerraGlaze Handcrafted Ceramic Vase', category: 'Home & Living',
        description: 'Artisan-glazed stoneware flower vase featuring a modern ribbed silhouette and matte mint finish. Elevates dining tables, bookshelves, and entryway consoles.',
        price: 799, originalPrice: 1199, image: 'assets/images/prod-14.svg', stock: 15,
        rating: 4.5, reviewCount: 64, popularity: 115, createdAt: daysAgoISO(70),
        featured: false, trending: false, bestSeller: false, tags: ['vase', 'ceramic', 'decor', 'artisan']
      },
      {
        id: 'prod-15', name: 'ModuGrid Bamboo Desk Organizer', category: 'Home & Living',
        description: 'Multi-compartment sustainable bamboo organizer for stationery, chargers, notebooks, and small gadgets. Keeps study and work-from-home desks clutter-free.',
        price: 1099, originalPrice: 1599, image: 'assets/images/prod-15.svg', stock: 21,
        rating: 4.6, reviewCount: 118, popularity: 185, createdAt: daysAgoISO(31),
        featured: false, trending: false, bestSeller: false, tags: ['organizer', 'bamboo', 'desk', 'storage']
      },

      // Beauty (5)
      {
        id: 'prod-16', name: 'GlowDrop 15% Vitamin C Face Serum', category: 'Beauty',
        description: 'Lightweight antioxidant serum formulated with stabilized Vitamin C, ferulic acid, and hyaluronic acid. Brightens uneven skin tone and delivers daily hydration without stickiness.',
        price: 699, originalPrice: 999, image: 'assets/images/prod-16.svg', stock: 45,
        rating: 4.6, reviewCount: 412, popularity: 490, createdAt: daysAgoISO(14),
        featured: true, trending: true, bestSeller: true, tags: ['serum', 'skincare', 'vitamin-c', 'face']
      },
      {
        id: 'prod-17', name: 'SunShield SPF 50+ Matte Sunscreen', category: 'Beauty',
        description: 'Broad-spectrum PA++++ gel sunscreen that leaves zero white cast and controls excess oil all day. Enriched with niacinamide and ceramides for sensitive skin.',
        price: 549, originalPrice: 749, image: 'assets/images/prod-17.svg', stock: 38,
        rating: 4.7, reviewCount: 330, popularity: 410, createdAt: daysAgoISO(22),
        featured: false, trending: false, bestSeller: true, tags: ['sunscreen', 'spf50', 'skincare']
      },
      {
        id: 'prod-18', name: 'VelvetKiss Matte Lip Tint Duo', category: 'Beauty',
        description: 'Long-wear, smudge-proof liquid lipsticks infused with shea butter and jojoba oil for featherlight comfort. Includes two universally flattering everyday berry and rose shades.',
        price: 799, originalPrice: 1199, image: 'assets/images/prod-18.svg', stock: 5, // low stock
        rating: 4.5, reviewCount: 156, popularity: 225, createdAt: daysAgoISO(38),
        featured: false, trending: true, bestSeller: false, tags: ['lipstick', 'makeup', 'lip-tint']
      },
      {
        id: 'prod-19', name: 'NoirBloom Eau De Parfum 50ml', category: 'Beauty',
        description: 'Sophisticated floral-woody fragrance blending bergamot, jasmine petals, and warm sandalwood notes. High-concentration perfume oil lasts up to 10 hours on skin.',
        price: 1899, originalPrice: 2699, image: 'assets/images/prod-19.svg', stock: 17,
        rating: 4.8, reviewCount: 129, popularity: 198, createdAt: daysAgoISO(6),
        featured: false, trending: false, bestSeller: false, tags: ['perfume', 'fragrance', 'gift']
      },
      {
        id: 'prod-20', name: 'SilkAir Ionic Pro Hair Dryer', category: 'Beauty',
        description: '1800W salon-grade hair dryer with negative-ion technology to minimize frizz and lock in natural shine. Features 3 heat settings, cool-shot button, and concentrator nozzle.',
        price: 2199, originalPrice: 3299, image: 'assets/images/prod-20.svg', stock: 12,
        rating: 4.4, reviewCount: 91, popularity: 145, createdAt: daysAgoISO(50),
        featured: false, trending: false, bestSeller: false, tags: ['hair-dryer', 'grooming', 'styling']
      },

      // Accessories (5)
      {
        id: 'prod-21', name: 'NomadPro 28L Anti-Theft Laptop Backpack', category: 'Accessories',
        description: 'Water-repellent commuter backpack with a padded 16-inch laptop compartment, hidden passport pocket, and external USB charging pass-through. Ergonomic mesh back panel keeps travel comfortable.',
        price: 2199, originalPrice: 3499, image: 'assets/images/prod-21.svg', stock: 25,
        rating: 4.8, reviewCount: 288, popularity: 360, createdAt: daysAgoISO(9),
        featured: true, trending: true, bestSeller: true, tags: ['backpack', 'laptop-bag', 'travel']
      },
      {
        id: 'prod-22', name: 'CraftHide RFID Blocking Leather Wallet', category: 'Accessories',
        description: 'Slim bifold wallet crafted from full-grain vegetable-tanned leather with integrated RFID protection. Features 8 card slots, a quick-access ID window, and dual currency sleeves.',
        price: 899, originalPrice: 1399, image: 'assets/images/prod-22.svg', stock: 30,
        rating: 4.5, reviewCount: 174, popularity: 250, createdAt: daysAgoISO(45),
        featured: false, trending: false, bestSeller: false, tags: ['wallet', 'leather', 'rfid', 'gift']
      },
      {
        id: 'prod-23', name: 'Meridian Minimalist Analog Wristwatch', category: 'Accessories',
        description: 'Japanese quartz movement timepiece featuring scratch-resistant mineral glass and a brushed stainless-steel case. Water-resistant to 30m for effortless daily wear.',
        price: 2799, originalPrice: 3999, image: 'assets/images/prod-23.svg', stock: 11,
        rating: 4.6, reviewCount: 109, popularity: 165, createdAt: daysAgoISO(29),
        featured: false, trending: false, bestSeller: false, tags: ['watch', 'analog', 'timepiece']
      },
      {
        id: 'prod-24', name: 'BuckleCraft Reversible Formal Belt', category: 'Accessories',
        description: 'Versatile black-and-tan reversible dress belt with a twist-lock zinc alloy buckle. Easily pairs with both formal trousers and weekend chinos.',
        price: 749, originalPrice: 1199, image: 'assets/images/prod-24.svg', stock: 27,
        rating: 3.9, reviewCount: 68, popularity: 120, createdAt: daysAgoISO(75),
        featured: false, trending: false, bestSeller: false, tags: ['belt', 'formal', 'menswear']
      },
      {
        id: 'prod-25', name: 'FlexMount Aluminum Phone & Tablet Stand', category: 'Accessories',
        description: 'Foldable aerospace-grade aluminum stand with dual-axis height and angle adjustments. Silicone pads prevent device scratches during video calls and desk viewing.',
        price: 649, originalPrice: 999, image: 'assets/images/prod-25.svg', stock: 36,
        rating: 4.7, reviewCount: 245, popularity: 315, createdAt: daysAgoISO(18),
        featured: false, trending: false, bestSeller: false, tags: ['stand', 'mobile-holder', 'desk']
      },

      // Sports (5)
      {
        id: 'prod-26', name: 'ZenGrip 6mm TPE Non-Slip Yoga Mat', category: 'Sports',
        description: 'Eco-friendly dual-texture TPE yoga mat offering superior joint cushioning and sweat-resistant grip. Comes complete with a breathable mesh carry strap.',
        price: 1199, originalPrice: 1799, image: 'assets/images/prod-26.svg', stock: 26,
        rating: 4.7, reviewCount: 230, popularity: 290, createdAt: daysAgoISO(16),
        featured: false, trending: true, bestSeller: false, tags: ['yoga', 'mat', 'fitness', 'exercise']
      },
      {
        id: 'prod-27', name: 'IronCore Hex Rubber Dumbbell Pair (5kg)', category: 'Sports',
        description: 'Anti-roll hexagonal cast-iron dumbbells coated in odorless protective rubber to safeguard floors. Contoured knurled steel handles ensure a secure workout grip.',
        price: 1999, originalPrice: 2799, image: 'assets/images/prod-27.svg', stock: 13,
        rating: 4.8, reviewCount: 142, popularity: 215, createdAt: daysAgoISO(33),
        featured: false, trending: false, bestSeller: false, tags: ['dumbbells', 'weights', 'gym', 'fitness']
      },
      {
        id: 'prod-28', name: 'HydroPeak Insulated Steel Bottle 1L', category: 'Sports',
        description: 'Double-wall vacuum-insulated 304 stainless steel flask keeps beverages icy cold for 24 hours or piping hot for 12. Leak-proof sports chug cap suits gym bags and hikes.',
        price: 799, originalPrice: 1199, image: 'assets/images/prod-28.svg', stock: 42,
        rating: 4.6, reviewCount: 318, popularity: 395, createdAt: daysAgoISO(24),
        featured: false, trending: false, bestSeller: true, tags: ['bottle', 'flask', 'hydration', 'outdoor']
      },
      {
        id: 'prod-29', name: 'AeroSmash Carbon Badminton Racket', category: 'Sports',
        description: 'Ultra-lightweight 82g full-graphite badminton racket engineered for rapid smash recovery and crisp net control. Pre-strung at 24 lbs tension with a full padded cover.',
        price: 1599, originalPrice: 2499, image: 'assets/images/prod-29.svg', stock: 19,
        rating: 4.5, reviewCount: 97, popularity: 160, createdAt: daysAgoISO(40),
        featured: false, trending: false, bestSeller: false, tags: ['badminton', 'racket', 'sports']
      },
      {
        id: 'prod-30', name: 'PulseLoop Smart Fitness Activity Band', category: 'Sports',
        description: 'Featherweight 20g activity tracker monitoring steps, calories, 14 sport modes, and smartphone notifications. Swim-proof 5ATM design with quick magnetic charging.',
        price: 1899, originalPrice: 2599, image: 'assets/images/prod-30.svg', stock: 23,
        rating: 3.7, reviewCount: 81, popularity: 135, createdAt: daysAgoISO(65),
        featured: false, trending: false, bestSeller: false, tags: ['fitness-band', 'tracker', 'sports']
      }
    ];

    return raw.map((p) =>
      Object.assign({}, p, {
        discountPercent: global.ShopUtils
          ? global.ShopUtils.calcDiscountPercent(p.price, p.originalPrice)
          : Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
      })
    );
  }

  function buildDemoUsers() {
    return [
      {
        id: 'user-demo-1',
        name: 'Rahul Sharma',
        email: 'rahul@example.com',
        mobile: '9876543210',
        password: 'password123',
        registeredAt: daysAgoISO(120),
        isDemo: true,
        address: {
          line: '42 MG Road, Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          pin: '560038'
        }
      },
      {
        id: 'user-demo-2',
        name: 'Priya Verma',
        email: 'priya@example.com',
        mobile: '9820112233',
        password: 'password123',
        registeredAt: daysAgoISO(75),
        isDemo: true,
        address: {
          line: '18 Bandra West, Pali Hill',
          city: 'Mumbai',
          state: 'Maharashtra',
          pin: '400050'
        }
      }
    ];
  }

  function buildDemoOrders(products, users) {
    const u1 = users[0];
    const u2 = users[1];
    const specs = [
      { daysAgo: 155, user: u1, items: [{ p: products[0], q: 1 }], status: 'Delivered', pay: 'UPI' },
      { daysAgo: 140, user: u2, items: [{ p: products[6], q: 1 }, { p: products[15], q: 1 }], status: 'Delivered', pay: 'Card' },
      { daysAgo: 122, user: u1, items: [{ p: products[2], q: 1 }], status: 'Delivered', pay: 'Card' },
      { daysAgo: 105, user: u2, items: [{ p: products[20], q: 1 }], status: 'Delivered', pay: 'COD' },
      { daysAgo: 92, user: u1, items: [{ p: products[3], q: 2 }], status: 'Cancelled', pay: 'UPI' },
      { daysAgo: 78, user: u2, items: [{ p: products[10], q: 1 }, { p: products[13], q: 1 }], status: 'Delivered', pay: 'UPI' },
      { daysAgo: 64, user: u1, items: [{ p: products[11], q: 1 }, { p: products[27], q: 1 }], status: 'Delivered', pay: 'Card' },
      { daysAgo: 51, user: u2, items: [{ p: products[18], q: 1 }], status: 'Delivered', pay: 'UPI' },
      { daysAgo: 37, user: u1, items: [{ p: products[26], q: 1 }], status: 'Delivered', pay: 'COD' },
      { daysAgo: 25, user: u2, items: [{ p: products[5], q: 1 }, { p: products[9], q: 1 }], status: 'Shipped', pay: 'Card' },
      { daysAgo: 14, user: u1, items: [{ p: products[1], q: 1 }], status: 'Shipped', pay: 'UPI' },
      { daysAgo: 7, user: u2, items: [{ p: products[15], q: 2 }, { p: products[16], q: 1 }], status: 'Processing', pay: 'UPI' },
      { daysAgo: 3, user: u1, items: [{ p: products[24], q: 1 }, { p: products[27], q: 1 }], status: 'Pending', pay: 'COD' },
      { daysAgo: 1, user: u2, items: [{ p: products[0], q: 1 }], status: 'Pending', pay: 'Card' }
    ];

    return specs.map((spec, idx) => {
      const createdISO = daysAgoISO(spec.daysAgo);
      const dateStamp = createdISO.slice(0, 10).replace(/-/g, '');
      const items = spec.items.map((it) => ({
        productId: it.p.id,
        name: it.p.name,
        image: it.p.image,
        price: it.p.price,
        quantity: it.q
      }));
      const subtotal = items.reduce((sum, it) => sum + it.price * it.quantity, 0);
      const delivery = subtotal >= DEFAULT_SETTINGS.freeDeliveryThreshold ? 0 : DEFAULT_SETTINGS.deliveryCharge;
      const total = subtotal + delivery;

      const history = [{ status: 'Pending', date: createdISO }];
      if (['Processing', 'Shipped', 'Delivered'].includes(spec.status)) {
        history.push({ status: 'Processing', date: daysAgoISO(Math.max(0, spec.daysAgo - 1)) });
      }
      if (['Shipped', 'Delivered'].includes(spec.status)) {
        history.push({ status: 'Shipped', date: daysAgoISO(Math.max(0, spec.daysAgo - 2)) });
      }
      if (spec.status === 'Delivered') {
        history.push({ status: 'Delivered', date: daysAgoISO(Math.max(0, spec.daysAgo - 4)) });
      }
      if (spec.status === 'Cancelled') {
        history.push({ status: 'Cancelled', date: daysAgoISO(Math.max(0, spec.daysAgo - 1)) });
      }

      return {
        id: `SS-${dateStamp}-${4100 + idx}`,
        userId: spec.user.id,
        customer: {
          name: spec.user.name,
          email: spec.user.email,
          mobile: spec.user.mobile
        },
        address: Object.assign({}, spec.user.address),
        items,
        subtotal,
        discount: 0,
        couponCode: null,
        delivery,
        total,
        paymentMethod: spec.pay,
        status: spec.status,
        createdAt: createdISO,
        statusHistory: history,
        stockRestored: spec.status === 'Cancelled',
        isDemo: true
      };
    });
  }

  /**
   * Initializes LocalStorage once if `shopsphere_initialized` is missing.
   */
  function init(forceReset = false) {
    const S = global.ShopStorage;
    if (!S) return;
    const alreadyInit = S.get(S.KEYS.INITIALIZED, null);
    if (alreadyInit && !forceReset) {
      return;
    }

    const products = buildProducts();
    const users = buildDemoUsers();
    const orders = buildDemoOrders(products, users);

    S.set(S.KEYS.SETTINGS, DEFAULT_SETTINGS);
    S.set(S.KEYS.CATEGORIES, DEFAULT_CATEGORIES);
    S.set(S.KEYS.PRODUCTS, products);
    S.set(S.KEYS.COUPONS, DEFAULT_COUPONS);
    S.set(S.KEYS.USERS, users);
    S.set(S.KEYS.ORDERS, orders);
    S.set(S.KEYS.CART, []);
    S.set(S.KEYS.WISHLIST, {});
    S.set(S.KEYS.CURRENT_USER, null);
    S.remove(S.KEYS.APPLIED_COUPON);
    S.set(S.KEYS.INITIALIZED, DATA_VERSION);
  }

  /**
   * Resets demo data back to factory state while preserving admin session if requested.
   */
  function resetDemoData() {
    init(true);
  }

  global.ShopData = {
    init,
    resetDemoData,
    DEFAULT_SETTINGS
  };

  // Auto-seed immediately when data.js loads
  init(false);
})(window);
