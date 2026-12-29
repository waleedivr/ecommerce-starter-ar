/* ============================================================
   Shared store logic: catalogue storage, cart, totals, helpers.
   Plain browser JavaScript, no build step, no dependencies.
   ============================================================ */

var STORE = (function () {
  var PRODUCTS_KEY = 'ec_products_v1';
  var CART_KEY = 'ec_cart_v1';
  var ORDERS_KEY = 'ec_orders_v1';

  var FREE_SHIPPING_FROM = 1500;
  var SHIPPING_FLAT = 60;
  var COUPONS = {
    SAVE10: { type: 'percent', value: 10, label: 'خصم 10%' },
    WELCOME50: { type: 'amount', value: 50, label: 'خصم 50 ج.م' }
  };

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed === null ? fallback : parsed;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ---------- products ---------- */

  function getProducts() {
    var stored = read(PRODUCTS_KEY, null);
    if (Array.isArray(stored) && stored.length) return stored;
    return SAMPLE_PRODUCTS.slice();
  }

  function saveProducts(list) {
    return write(PRODUCTS_KEY, list);
  }

  function resetProducts() {
    try {
      localStorage.removeItem(PRODUCTS_KEY);
    } catch (e) {}
    return SAMPLE_PRODUCTS.slice();
  }

  function findProduct(id) {
    var list = getProducts();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function categories() {
    var seen = {};
    var out = [];
    getProducts().forEach(function (p) {
      if (!seen[p.category]) {
        seen[p.category] = true;
        out.push(p.category);
      }
    });
    return out;
  }

  /* ---------- cart ---------- */

  function getCart() {
    var cart = read(CART_KEY, []);
    if (!Array.isArray(cart)) return [];
    return cart.filter(function (line) {
      return line && typeof line.id === 'string' && line.qty > 0;
    });
  }

  function setCart(cart) {
    write(CART_KEY, cart);
    paintCartBadge();
    return cart;
  }

  function cartCount() {
    return getCart().reduce(function (n, line) {
      return n + line.qty;
    }, 0);
  }

  function addToCart(id, qty) {
    qty = Math.max(1, parseInt(qty, 10) || 1);
    var product = findProduct(id);
    if (!product) return getCart();
    var cart = getCart();
    var line = null;
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].id === id) line = cart[i];
    }
    if (line) {
      line.qty += qty;
    } else {
      cart.push({ id: id, qty: qty });
    }
    return setCart(cart);
  }

  function setQty(id, qty) {
    qty = parseInt(qty, 10) || 0;
    var cart = getCart();
    if (qty <= 0) {
      cart = cart.filter(function (line) {
        return line.id !== id;
      });
    } else {
      cart.forEach(function (line) {
        if (line.id === id) line.qty = qty;
      });
    }
    return setCart(cart);
  }

  function removeFromCart(id) {
    return setCart(
      getCart().filter(function (line) {
        return line.id !== id;
      })
    );
  }

  function clearCart() {
    return setCart([]);
  }

  /* ---------- totals ---------- */

  function round2(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  function cartDetails(couponCode) {
    var items = [];
    var subtotal = 0;
    var physicalCount = 0;
    var digitalCount = 0;

    getCart().forEach(function (line) {
      var product = findProduct(line.id);
      if (!product) return;
      var lineTotal = round2(product.price * line.qty);
      subtotal += lineTotal;
      if (product.type === 'digital') {
        digitalCount += line.qty;
      } else {
        physicalCount += line.qty;
      }
      items.push({
        product: product,
        qty: line.qty,
        lineTotal: lineTotal
      });
    });

    subtotal = round2(subtotal);
    var shipping = 0;
    if (physicalCount > 0 && subtotal < FREE_SHIPPING_FROM) {
      shipping = SHIPPING_FLAT;
    }

    var coupon = null;
    var discount = 0;
    var code = (couponCode || '').trim().toUpperCase();
    if (code && COUPONS[code]) {
      coupon = COUPONS[code];
      discount =
        coupon.type === 'percent'
          ? round2((subtotal * coupon.value) / 100)
          : Math.min(coupon.value, subtotal);
    }

    var total = round2(Math.max(0, subtotal - discount) + shipping);

    return {
      items: items,
      subtotal: subtotal,
      shipping: shipping,
      discount: round2(discount),
      coupon: coupon,
      total: total,
      physicalCount: physicalCount,
      digitalCount: digitalCount,
      freeShippingFrom: FREE_SHIPPING_FROM,
      remainingForFreeShipping: round2(Math.max(0, FREE_SHIPPING_FROM - subtotal))
    };
  }

  /* ---------- orders ---------- */

  function saveOrder(order) {
    var orders = read(ORDERS_KEY, []);
    if (!Array.isArray(orders)) orders = [];
    orders.unshift(order);
    write(ORDERS_KEY, orders);
    return order;
  }

  function getOrders() {
    var orders = read(ORDERS_KEY, []);
    return Array.isArray(orders) ? orders : [];
  }

  function newOrderNumber() {
    var d = new Date();
    var pad = function (n, w) {
      var s = String(n);
      while (s.length < (w || 2)) s = '0' + s;
      return s;
    };
    var stamp =
      pad(d.getFullYear(), 4) +
      pad(d.getMonth() + 1) +
      pad(d.getDate()) +
      '-' +
      pad(d.getHours()) +
      pad(d.getMinutes()) +
      pad(d.getSeconds());
    return 'ORD-' + stamp;
  }

  /* ---------- formatting ---------- */

  function money(n) {
    var value = Math.round((Number(n) || 0) * 100) / 100;
    var parts = value.toFixed(2).split('.');
    var whole = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    var decimals = parts[1] === '00' ? '' : '.' + parts[1];
    return whole + decimals + ' ج.م';
  }

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function stars(rating) {
    var full = Math.round(rating);
    var out = '';
    for (var i = 0; i < 5; i++) out += i < full ? '★' : '☆';
    return out;
  }

  /* ---------- cart badge + toast ---------- */

  function paintCartBadge() {
    var badges = document.querySelectorAll('[data-cart-count]');
    var count = cartCount();
    for (var i = 0; i < badges.length; i++) {
      badges[i].textContent = count;
      badges[i].setAttribute('data-empty', count === 0 ? 'true' : 'false');
    }
  }

  function toast(message, kind) {
    var host = document.getElementById('toast-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'toast-host';
      document.body.appendChild(host);
    }
    var el = document.createElement('div');
    el.className = 'toast' + (kind ? ' toast--' + kind : '');
    el.setAttribute('role', 'status');
    el.textContent = message;
    host.appendChild(el);
    setTimeout(function () {
      el.classList.add('toast--out');
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 300);
    }, 2600);
  }

  function money0(n) {
    return money(n);
  }

  return {
    FREE_SHIPPING_FROM: FREE_SHIPPING_FROM,
    COUPONS: COUPONS,
    getProducts: getProducts,
    saveProducts: saveProducts,
    resetProducts: resetProducts,
    findProduct: findProduct,
    categories: categories,
    getCart: getCart,
    setCart: setCart,
    cartCount: cartCount,
    addToCart: addToCart,
    setQty: setQty,
    removeFromCart: removeFromCart,
    clearCart: clearCart,
    cartDetails: cartDetails,
    saveOrder: saveOrder,
    getOrders: getOrders,
    newOrderNumber: newOrderNumber,
    money: money,
    money0: money0,
    round2: round2,
    escapeHtml: escapeHtml,
    stars: stars,
    paintCartBadge: paintCartBadge,
    toast: toast
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = STORE;
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    STORE.paintCartBadge();
  });
}
