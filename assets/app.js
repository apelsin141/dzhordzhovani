(function () {
  'use strict';

  var CART_KEY = 'dzh-cart-v1';
  var THEME_KEY = 'dzh-theme';
  var PHONE_DISPLAY = '+7 918 131-55-00';

  var root = document.documentElement;
  var header = document.getElementById('site-header');
  var hero = document.querySelector('.hero');
  var heroBgImg = document.getElementById('hero-bg-img');
  var progressBar = document.getElementById('scroll-progress');
  var toggle = document.getElementById('menu-toggle');
  var mobileNav = document.getElementById('nav-mobile');
  var themeBtn = document.getElementById('theme-toggle');
  var metaTheme = document.getElementById('meta-theme-color');
  var toastEl = document.getElementById('toast');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var toastTimer = null;

  /* ----------------------------------------
   * Theme (auto system + manual override)
   * ---------------------------------------- */
  function getEffectiveTheme() {
    var explicit = root.getAttribute('data-theme');
    if (explicit === 'dark' || explicit === 'light') return explicit;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function syncThemeMeta() {
    var effective = getEffectiveTheme();
    if (metaTheme) {
      metaTheme.setAttribute('content', effective === 'dark' ? '#0d0c0c' : '#f7f6f3');
    }
    if (themeBtn) {
      var label = effective === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему';
      themeBtn.setAttribute('aria-label', label);
      themeBtn.setAttribute('title', label);
    }
  }

  syncThemeMeta();

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      syncThemeMeta();
    });
  }

  var colorSchemeMq = window.matchMedia('(prefers-color-scheme: dark)');
  if (colorSchemeMq.addEventListener) {
    colorSchemeMq.addEventListener('change', syncThemeMeta);
  }

  /* ----------------------------------------
   * Scroll progress, header tint, parallax
   * ---------------------------------------- */
  var ticking = false;

  function onScrollFrame() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset || 0;

    if (header && hero) {
      var threshold = Math.max(80, hero.offsetHeight - 80);
      header.classList.toggle('is-scrolled', y >= threshold);
    } else if (header) {
      header.classList.add('is-scrolled');
    }

    if (progressBar) {
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0;
      progressBar.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
    }

    if (heroBgImg && hero && !reduceMotion && y <= hero.offsetHeight + 120) {
      var shift = Math.min(84, y * 0.16);
      heroBgImg.style.transform = 'translate3d(0, ' + shift.toFixed(1) + 'px, 0) scale(1.04)';
    }
  }

  function requestScrollUpdate() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScrollFrame);
    }
  }

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate, { passive: true });
  onScrollFrame();

  /* ----------------------------------------
   * Mobile navigation
   * ---------------------------------------- */
  if (toggle && mobileNav) {
    toggle.addEventListener('click', function () {
      var expanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!expanded));
      mobileNav.classList.toggle('is-open', !expanded);
    });

    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        toggle.setAttribute('aria-expanded', 'false');
        mobileNav.classList.remove('is-open');
      });
    });
  }

  /* ----------------------------------------
   * Toast notification
   * ---------------------------------------- */
  function showToast(text, withLink) {
    if (!toastEl) return;
    toastEl.textContent = '';
    var msg = document.createElement('span');
    msg.textContent = text;
    toastEl.appendChild(msg);

    if (withLink) {
      var link = document.createElement('a');
      link.href = 'order.html';
      link.textContent = 'Оформить';
      toastEl.appendChild(link);
    }

    toastEl.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2800);
  }

  function copyText(text, okMessage) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(okMessage, false);
      }).catch(function () {
        fallbackCopy(text, okMessage);
      });
    } else {
      fallbackCopy(text, okMessage);
    }
  }

  function fallbackCopy(text, okMessage) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(okMessage, false);
    } catch (e) {
      showToast('Не удалось скопировать текст', false);
    }
    document.body.removeChild(ta);
  }

  function formatRub(num) {
    return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' \u20bd';
  }

  /* ----------------------------------------
   * Cart state (localStorage)
   * ---------------------------------------- */
  function loadCart() {
    try {
      var raw = localStorage.getItem(CART_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveCart(cart) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (e) {}
  }

  function cartTotalCount(cart) {
    return cart.reduce(function (sum, item) { return sum + (item.qty || 0); }, 0);
  }

  function cartTotalSum(cart) {
    return cart.reduce(function (sum, item) { return sum + (item.price * item.qty); }, 0);
  }

  function updateHeaderBadges(bump) {
    var count = cartTotalCount(loadCart());
    document.querySelectorAll('.cart-badge').forEach(function (badge) {
      badge.textContent = String(count);
      badge.hidden = count === 0;
      if (bump && count > 0 && !reduceMotion) {
        badge.classList.remove('is-bump');
        void badge.offsetWidth;
        badge.classList.add('is-bump');
        setTimeout(function () { badge.classList.remove('is-bump'); }, 260);
      }
    });
  }

  function getItemQty(cart, id) {
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].id === id) return cart[i].qty;
    }
    return 0;
  }

  function addItem(meta) {
    var cart = loadCart();
    var found = false;
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].id === meta.id) {
        cart[i].qty += 1;
        found = true;
        break;
      }
    }
    if (!found) {
      cart.push({
        id: meta.id,
        name: meta.name,
        price: meta.price,
        weight: meta.weight || '',
        qty: 1
      });
    }
    saveCart(cart);
    updateHeaderBadges(true);
    syncDishControls();
    renderOrderPage();
    showToast('В корзине: ' + meta.name, !document.getElementById('cart-view'));
  }

  function changeItemQty(id, delta) {
    var cart = loadCart();
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].id === id) {
        cart[i].qty += delta;
        if (cart[i].qty <= 0) cart.splice(i, 1);
        break;
      }
    }
    saveCart(cart);
    updateHeaderBadges(false);
    syncDishControls();
    renderOrderPage();
  }

  function removeItem(id) {
    var cart = loadCart().filter(function (item) { return item.id !== id; });
    saveCart(cart);
    updateHeaderBadges(false);
    syncDishControls();
    renderOrderPage();
  }

  function syncDishControls() {
    var cart = loadCart();
    document.querySelectorAll('[data-dish-control]').forEach(function (slot) {
      var id = slot.getAttribute('data-id');
      var name = slot.getAttribute('data-name');
      var price = parseInt(slot.getAttribute('data-price'), 10);
      var weight = slot.getAttribute('data-weight') || '';
      var qty = getItemQty(cart, id);

      slot.textContent = '';

      if (qty <= 0) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-add';
        btn.textContent = 'В корзину';
        btn.addEventListener('click', function () {
          addItem({ id: id, name: name, price: price, weight: weight });
        });
        slot.appendChild(btn);
      } else {
        var stepper = document.createElement('div');
        stepper.className = 'qty-stepper';
        var minus = document.createElement('button');
        minus.type = 'button';
        minus.setAttribute('aria-label', 'Уменьшить количество ' + name);
        minus.textContent = '\u2212';
        minus.addEventListener('click', function () { changeItemQty(id, -1); });

        var val = document.createElement('span');
        val.textContent = String(qty);

        var plus = document.createElement('button');
        plus.type = 'button';
        plus.setAttribute('aria-label', 'Увеличить количество ' + name);
        plus.textContent = '+';
        plus.addEventListener('click', function () { changeItemQty(id, 1); });

        stepper.appendChild(minus);
        stepper.appendChild(val);
        stepper.appendChild(plus);
        slot.appendChild(stepper);
      }
    });
  }

  /* ----------------------------------------
   * Tabs with sliding indicator
   * ---------------------------------------- */
  function initTabs(groupEl) {
    var tabs = groupEl.querySelectorAll('.tab-btn');
    var indicator = groupEl.querySelector('.tab-indicator');
    var scope = groupEl.closest('[data-tabs-scope]') || document;
    var panels = scope.querySelectorAll('.tab-panel');

    function moveIndicator(tab) {
      if (!indicator || !tab) return;
      indicator.style.width = tab.offsetWidth + 'px';
      indicator.style.transform = 'translateX(' + tab.offsetLeft + 'px)';
    }

    function animateItems(panel) {
      if (reduceMotion) return;
      var items = panel.querySelectorAll('.menu-item');
      items.forEach(function (item, idx) {
        item.style.animationDelay = Math.min(idx * 30, 300) + 'ms';
      });
      panel.classList.remove('is-animating');
      void panel.offsetWidth;
      panel.classList.add('is-animating');
    }

    function activateTab(tab) {
      var targetId = tab.getAttribute('aria-controls');
      tabs.forEach(function (t) {
        t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
      });
      panels.forEach(function (panel) {
        var active = panel.id === targetId;
        panel.hidden = !active;
        panel.classList.toggle('is-active', active);
        if (active) {
          animateItems(panel);
        } else {
          panel.classList.remove('is-animating');
        }
      });
      moveIndicator(tab);
    }

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        activateTab(tab);
        var hash = tab.getAttribute('data-hash');
        if (hash && window.history && window.history.replaceState) {
          window.history.replaceState(null, '', '#' + hash);
        }
      });
    });

    // Initial hash support (e.g., order.html#booking)
    var initial = groupEl.querySelector('.tab-btn[aria-selected="true"]');
    if (window.location.hash) {
      var h = window.location.hash.slice(1);
      var match = groupEl.querySelector('.tab-btn[data-hash="' + h + '"]');
      if (match) initial = match;
    }
    if (initial) {
      activateTab(initial);
      window.addEventListener('resize', function () {
        var current = groupEl.querySelector('.tab-btn[aria-selected="true"]');
        if (current) moveIndicator(current);
      }, { passive: true });
    }
  }

  document.querySelectorAll('[data-tab-list]').forEach(initTabs);

  /* ----------------------------------------
   * Order page cart & summary
   * ---------------------------------------- */
  function buildOrderSummary() {
    var cart = loadCart();
    if (!cart.length) return 'Корзина пуста. Добавьте блюда из раздела «Меню».';

    var modeEl = document.querySelector('input[name="order-mode"]:checked');
    var mode = modeEl ? modeEl.value : 'Самовывоз';
    var name = (document.getElementById('order-name') || {}).value || '';
    var phone = (document.getElementById('order-phone') || {}).value || '';
    var address = (document.getElementById('order-address') || {}).value || '';
    var comment = (document.getElementById('order-comment') || {}).value || '';

    var lines = ['Заказ в ресторан «Джорджовани» (' + mode + ')'];
    lines.push('—');
    cart.forEach(function (item) {
      lines.push(item.name + ' × ' + item.qty + ' — ' + formatRub(item.price * item.qty));
    });
    lines.push('—');
    lines.push('Итого ориентировочно: ' + formatRub(cartTotalSum(cart)));
    if (name.trim()) lines.push('Имя: ' + name.trim());
    if (phone.trim()) lines.push('Телефон: ' + phone.trim());
    if (mode === 'Доставка' && address.trim()) lines.push('Адрес: ' + address.trim());
    if (comment.trim()) lines.push('Комментарий: ' + comment.trim());
    lines.push('Подтверждение заказа по телефону: ' + PHONE_DISPLAY);
    return lines.join('\n');
  }

  function renderOrderPage() {
    var view = document.getElementById('cart-view');
    if (!view) return;
    var cart = loadCart();
    var emptyEl = document.getElementById('cart-empty');
    var filledEl = document.getElementById('cart-filled');
    var listEl = document.getElementById('cart-items');
    var totalEl = document.getElementById('cart-total');
    var summaryEl = document.getElementById('order-summary-text');

    if (!cart.length) {
      if (emptyEl) emptyEl.hidden = false;
      if (filledEl) filledEl.hidden = true;
      if (summaryEl) summaryEl.textContent = buildOrderSummary();
      return;
    }

    if (emptyEl) emptyEl.hidden = true;
    if (filledEl) filledEl.hidden = false;

    if (listEl) {
      listEl.textContent = '';
      cart.forEach(function (item) {
        var li = document.createElement('li');
        li.className = 'cart-row';

        var info = document.createElement('div');
        var nameDiv = document.createElement('div');
        nameDiv.className = 'cart-row-name';
        nameDiv.textContent = item.name;
        var metaDiv = document.createElement('div');
        metaDiv.className = 'cart-row-meta';
        metaDiv.textContent = formatRub(item.price) + (item.weight ? ' · ' + item.weight : '');
        info.appendChild(nameDiv);
        info.appendChild(metaDiv);

        var actions = document.createElement('div');
        actions.className = 'cart-row-actions';

        var stepper = document.createElement('div');
        stepper.className = 'qty-stepper';
        var minus = document.createElement('button');
        minus.type = 'button';
        minus.setAttribute('aria-label', 'Уменьшить количество ' + item.name);
        minus.textContent = '\u2212';
        minus.addEventListener('click', function () { changeItemQty(item.id, -1); });
        var qtySpan = document.createElement('span');
        qtySpan.textContent = String(item.qty);
        var plus = document.createElement('button');
        plus.type = 'button';
        plus.setAttribute('aria-label', 'Увеличить количество ' + item.name);
        plus.textContent = '+';
        plus.addEventListener('click', function () { changeItemQty(item.id, 1); });
        stepper.appendChild(minus);
        stepper.appendChild(qtySpan);
        stepper.appendChild(plus);

        var rowSum = document.createElement('span');
        rowSum.className = 'cart-row-total';
        rowSum.textContent = formatRub(item.price * item.qty);

        var rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'cart-remove';
        rm.setAttribute('aria-label', 'Удалить ' + item.name);
        rm.innerHTML = '<svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
        rm.addEventListener('click', function () { removeItem(item.id); });

        actions.appendChild(stepper);
        actions.appendChild(rowSum);
        actions.appendChild(rm);

        li.appendChild(info);
        li.appendChild(actions);
        listEl.appendChild(li);
      });
    }

    if (totalEl) totalEl.textContent = formatRub(cartTotalSum(cart));
    if (summaryEl) summaryEl.textContent = buildOrderSummary();
  }

  var clearBtn = document.getElementById('cart-clear');
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      saveCart([]);
      updateHeaderBadges(false);
      syncDishControls();
      renderOrderPage();
      showToast('Корзина очищена', false);
    });
  }

  var copyOrderBtn = document.getElementById('copy-order');
  if (copyOrderBtn) {
    copyOrderBtn.addEventListener('click', function () {
      if (!loadCart().length) {
        showToast('Сначала добавьте блюда из меню', false);
        return;
      }
      copyText(buildOrderSummary(), 'Заказ скопирован в буфер обмена');
    });
  }

  var deliveryField = document.getElementById('delivery-address-field');
  document.querySelectorAll('input[name="order-mode"]').forEach(function (radio) {
    radio.addEventListener('change', function () {
      if (deliveryField) deliveryField.hidden = radio.value !== 'Доставка' || !radio.checked;
      var summaryEl = document.getElementById('order-summary-text');
      if (summaryEl) summaryEl.textContent = buildOrderSummary();
    });
  });

  ['order-name', 'order-phone', 'order-address', 'order-comment'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', function () {
        var summaryEl = document.getElementById('order-summary-text');
        if (summaryEl) summaryEl.textContent = buildOrderSummary();
      });
    }
  });

  /* ----------------------------------------
   * Booking form summary
   * ---------------------------------------- */
  function buildBookingSummary() {
    var date = (document.getElementById('book-date') || {}).value || 'не указана';
    var time = (document.getElementById('book-time') || {}).value || 'не указано';
    var guests = (document.getElementById('book-guests') || {}).value || '2';
    var hall = (document.getElementById('book-hall') || {}).value || 'Любой зал';
    var name = (document.getElementById('book-name') || {}).value || '';
    var phone = (document.getElementById('book-phone') || {}).value || '';
    var note = (document.getElementById('book-note') || {}).value || '';

    var lines = ['Заявка на бронь столика — «Джорджовани»'];
    lines.push('—');
    lines.push('Дата: ' + date);
    lines.push('Время: ' + time);
    lines.push('Гостей: ' + guests);
    lines.push('Зал: ' + hall);
    if (name.trim()) lines.push('Имя: ' + name.trim());
    if (phone.trim()) lines.push('Телефон: ' + phone.trim());
    if (note.trim()) lines.push('Пожелания: ' + note.trim());
    lines.push('Подтверждение по телефону: ' + PHONE_DISPLAY);
    return lines.join('\n');
  }

  var bookingSummaryEl = document.getElementById('booking-summary-text');
  var bookDateEl = document.getElementById('book-date');
  if (bookDateEl && !bookDateEl.value) {
    var tmr = new Date(Date.now() + 86400000);
    bookDateEl.value = tmr.toISOString().slice(0, 10);
  }

  ['book-date', 'book-time', 'book-guests', 'book-hall', 'book-name', 'book-phone', 'book-note'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el && bookingSummaryEl) {
      el.addEventListener('input', function () {
        bookingSummaryEl.textContent = buildBookingSummary();
      });
      el.addEventListener('change', function () {
        bookingSummaryEl.textContent = buildBookingSummary();
      });
    }
  });

  if (bookingSummaryEl) {
    bookingSummaryEl.textContent = buildBookingSummary();
  }

  var copyBookingBtn = document.getElementById('copy-booking');
  if (copyBookingBtn) {
    copyBookingBtn.addEventListener('click', function () {
      copyText(buildBookingSummary(), 'Заявка на бронь скопирована');
    });
  }

  /* ----------------------------------------
   * Live Krasnodar open/closed indicator
   * ---------------------------------------- */
  var statusEl = document.getElementById('open-status');
  if (statusEl) {
    try {
      var now = new Date();
      var parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Moscow',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(now);

      var weekday = '';
      var hour = 0;
      var minute = 0;

      parts.forEach(function (p) {
        if (p.type === 'weekday') weekday = p.value;
        if (p.type === 'hour') hour = parseInt(p.value, 10);
        if (p.type === 'minute') minute = parseInt(p.value, 10);
      });

      var mins = hour * 60 + minute;
      var isEarlyAfterFriSat = (weekday === 'Sat' || weekday === 'Sun') && mins < 60;
      var isOpen = (mins >= 12 * 60) || isEarlyAfterFriSat;
      statusEl.textContent = isOpen ? 'Сейчас открыто' : 'Откроется в 12:00';
    } catch (err) {
      statusEl.textContent = '';
    }
  }

  /* ----------------------------------------
   * Scroll reveal
   * ---------------------------------------- */
  var revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    revealItems.forEach(function (el) { observer.observe(el); });
  } else {
    revealItems.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* Initial sync */
  updateHeaderBadges(false);
  syncDishControls();
  renderOrderPage();
})();
