/* ==========================================================================
   ФИАПИТ — логика витрины
   ========================================================================== */
(function () {
  'use strict';

  var data = window.FIAPIT;
  if (!data) return;

  var STAR =
    '<svg viewBox="0 0 20 20" aria-hidden="true">' +
    '<path d="M10 2.4l2.34 4.9 5.26.72-3.86 3.62.96 5.16L10 14.2l-4.7 2.6.96-5.16L2.4 8.02l5.26-.72L10 2.4Z" fill="currentColor"/>' +
    '</svg>';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function plural(n, forms) {
    var a = Math.abs(n) % 100;
    var b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b > 1 && b < 5) return forms[1];
    if (b === 1) return forms[0];
    return forms[2];
  }

  function money(n) {
    return n ? n.toLocaleString('ru-RU') + ' ₽' : 'по запросу';
  }

  function priceBlock(p) {
    if (p.status === 'soon') return 'по запросу';
    if (p.price) return money(p.price);
    if (p.priceFrom) return 'от ' + money(p.priceFrom);
    return 'по запросу';
  }

  function ratingHTML(p, cls) {
    if (!p.rating) return '';
    return (
      '<span class="' + cls + '">' + STAR +
        '<b>' + String(p.rating).replace('.', ',') + '</b>' +
        ' · ' + p.reviews.toLocaleString('ru-RU') + ' ' + plural(p.reviews, ['отзыв', 'отзыва', 'отзывов']) +
      '</span>'
    );
  }

  function trustHTML(items) {
    var check =
      '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
      '<circle cx="10" cy="10" r="8.2" stroke="currentColor" stroke-width="1.3"/>' +
      '<path d="M6.4 10.2l2.4 2.4 4.8-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>';
    return items.map(function (text) {
      return '<li>' + check + esc(text) + '</li>';
    }).join('');
  }

  /* ---------- Выбор канала заказа ---------- */
  var picker = document.getElementById('orderPicker');
  var pickerPanel = picker ? picker.querySelector('.order-picker__panel') : null;
  var pickerList = document.getElementById('orderPickerChannels');
  var pickerSub = document.getElementById('orderPickerSub');
  var pickerLastFocus = null;

  var CHANNEL_ICONS = {
    telegram:
      '<path d="M21.9 4.3 18.7 19.5c-.2 1-.8 1.3-1.7.8l-4.7-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.8 8.7-7.9c.4-.3-.1-.5-.6-.2L6.6 13.3 2 11.9c-1-.3-1-1 .2-1.5l18.4-7.1c.9-.3 1.6.2 1.3 1Z" fill="currentColor"/>',
    whatsapp:
      '<path d="M12 2a9.9 9.9 0 0 0-8.5 15L2 22l5.2-1.4A9.9 9.9 0 1 0 12 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.1Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.3-.6.8-.8 1-.1.2-.3.2-.5.1-.3-.1-1.1-.4-2-1.2-.7-.7-1.2-1.5-1.4-1.7-.1-.3 0-.4.1-.5l.4-.4c.1-.2.2-.3.3-.4.1-.2 0-.3 0-.4 0-.1-.6-1.4-.8-1.9-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.1 0 1.2.9 2.4 1 2.6.1.2 1.8 2.7 4.2 3.7.6.3 1.1.4 1.4.5.6.2 1.1.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.5-.3Z" fill="currentColor"/>',
    email:
      '<rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" stroke-width="1.7"/>' +
      '<path d="m3.8 6.8 8.2 6 8.2-6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>'
  };

  var CHANNELS = [
    { key: 'telegram', title: 'Telegram', note: 'Ответим быстрее всего', primary: true },
    { key: 'whatsapp', title: 'WhatsApp', note: 'Если так удобнее' },
    { key: 'email', title: 'Почта', note: (data.brand && data.brand.email) || 'Написать письмо' }
  ];

  if (pickerList && data.contacts) {
    pickerList.innerHTML = CHANNELS.map(function (c) {
      var href = data.contacts[c.key];
      if (!href) return '';
      var attrs = c.key === 'email' ? '' : ' target="_blank" rel="noopener"';
      return (
        '<li><a class="order-channel' + (c.primary ? ' order-channel--primary' : '') + '" href="' + esc(href) + '"' + attrs + '>' +
          '<span class="order-channel__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none">' + CHANNEL_ICONS[c.key] + '</svg></span>' +
          '<span class="order-channel__body">' +
            '<span class="order-channel__name">' + esc(c.title) + '</span>' +
            '<span class="order-channel__note">' + esc(c.note) + '</span>' +
          '</span>' +
          '<span class="order-channel__arrow" aria-hidden="true">→</span>' +
        '</a></li>'
      );
    }).join('');
  }

  function placePicker(trigger) {
    if (!pickerPanel) return;
    if (window.innerWidth <= 720) {
      pickerPanel.style.removeProperty('--picker-top');
      pickerPanel.style.removeProperty('--picker-left');
      return;
    }

    var rect = trigger ? trigger.getBoundingClientRect() : null;
    if (!rect || !rect.width) {
      pickerPanel.style.setProperty('--picker-top', '88px');
      pickerPanel.style.setProperty('--picker-left', (window.innerWidth - 380 - 16) + 'px');
      return;
    }

    var panelW = pickerPanel.offsetWidth || 380;
    var panelH = pickerPanel.offsetHeight || 360;
    var margin = 12;
    var left = Math.max(margin, Math.min(rect.right - panelW, window.innerWidth - panelW - margin));
    var top = rect.bottom + 10;

    if (top + panelH > window.innerHeight - margin) {
      top = rect.top - panelH - 10;
    }
    top = Math.max(margin, Math.min(top, window.innerHeight - panelH - margin));

    pickerPanel.style.setProperty('--picker-top', top + 'px');
    pickerPanel.style.setProperty('--picker-left', left + 'px');
  }

  function openPicker(trigger) {
    if (!picker || !pickerPanel || !pickerList || !pickerList.children.length) return;

    pickerLastFocus = trigger || document.activeElement;
    var product = trigger ? trigger.getAttribute('data-order-product') : '';
    if (pickerSub) {
      pickerSub.textContent = product
        ? 'Напишите в удобный канал и укажите товар: ' + product + '. Поможем с оформлением.'
        : 'Выберите удобный канал — ответим в рабочее время и поможем с заказом.';
    }

    picker.classList.add('is-open');
    picker.setAttribute('aria-hidden', 'false');

    var openNav = document.getElementById('nav');
    var navToggle = document.querySelector('.nav-toggle');
    if (openNav && openNav.classList.contains('is-open')) {
      openNav.classList.remove('is-open');
      if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }

    document.body.classList.add('is-locked');
    placePicker(trigger);

    var first = pickerList.querySelector('a[href]');
    if (first) first.focus();
  }

  function closePicker() {
    if (!picker) return;
    picker.classList.remove('is-open');
    picker.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    if (pickerLastFocus && pickerLastFocus.focus) pickerLastFocus.focus();
  }

  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;

    var trigger = e.target.closest('[data-order-open]');
    if (trigger) {
      e.preventDefault();
      openPicker(trigger);
      return;
    }

    if (e.target.closest('[data-picker-close]')) closePicker();
  });

  if (picker) {
    picker.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.order-channel')) closePicker();
    });

    document.addEventListener('keydown', function (e) {
      if (!picker.classList.contains('is-open')) return;

      if (e.key === 'Escape') {
        closePicker();
        return;
      }
      if (e.key !== 'Tab') return;

      var focusable = Array.prototype.filter.call(
        pickerPanel.querySelectorAll('a[href], button'),
        function (el) { return el.offsetParent !== null; }
      );
      if (!focusable.length) return;

      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (picker.classList.contains('is-open')) placePicker(pickerLastFocus);
    });
  }

  /* ---------- Шапка / меню ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('nav');

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('is-open', !open);
      document.body.style.overflow = !open ? 'hidden' : '';
    });

    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
        document.body.style.overflow = '';
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
        document.body.style.overflow = '';
        toggle.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && nav.classList.contains('is-open')) {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
        document.body.style.overflow = '';
      }
    });
  }

  /* ---------- Год ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Карточка ---------- */
  function cardHTML(p) {
    var isPhoto = /\.(jpe?g|webp)$/i.test(p.image);
    var href = 'product.html?id=' + encodeURIComponent(p.id);
    return (
      '<article class="card" data-category="' + esc(p.category) + '">' +
        '<a class="card__media' + (isPhoto ? ' card__media--photo' : '') + '" href="' + href + '" tabindex="-1" aria-hidden="true">' +
          (p.badge ? '<span class="badge ' + (p.badgeStyle || '') + '">' + esc(p.badge) + '</span>' : '') +
          '<img src="' + esc(p.image) + '" alt="" width="800" height="600" loading="lazy">' +
        '</a>' +
        '<div class="card__body">' +
          '<span class="card__cat">' + esc(p.categoryLabel) + (p.age ? ' · ' + esc(p.age) : '') + '</span>' +
          '<h3 class="card__title"><a href="' + href + '">' + esc(p.name) + '</a></h3>' +
          ratingHTML(p, 'card__rating') +
          '<div class="card__foot">' +
            '<span class="card__price">' + priceBlock(p) + '</span>' +
            '<button class="btn btn--leaf-solid btn--sm card__order" type="button" data-order-open' +
              ' data-order-product="' + esc(p.name) + '"' +
              ' aria-label="Заказать: ' + esc(p.name) + '">Заказать</button>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  /* ---------- Каталог ---------- */
  var grid = document.getElementById('catalogGrid');
  if (grid) {
    var filters = document.getElementById('filters');

    data.categories.forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'filter';
      b.textContent = c.label;
      b.setAttribute('aria-pressed', String(i === 0));
      b.dataset.filter = c.id;
      b.addEventListener('click', function () {
        filters.querySelectorAll('.filter').forEach(function (x) {
          x.setAttribute('aria-pressed', 'false');
        });
        b.setAttribute('aria-pressed', 'true');
        renderCatalog(c.id);
      });
      filters.appendChild(b);
    });

    function renderCatalog(cat) {
      var list = cat === 'all'
        ? data.products
        : data.products.filter(function (p) { return p.category === cat; });

      grid.innerHTML = list.map(cardHTML).join('');

      if (!list.length) {
        grid.innerHTML = '<p class="lead">В этой категории пока пусто — загляните позже.</p>';
      }

      var count = document.getElementById('catalogCount');
      if (count) {
        count.textContent = list.length + ' ' + plural(list.length, ['товар', 'товара', 'товаров']);
      }
    }

    renderCatalog('all');

    document.querySelectorAll('[data-cat-jump]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        var cat = link.getAttribute('data-cat-jump');
        var target = filters && filters.querySelector('.filter[data-filter="' + cat + '"]');
        if (!target) return;
        e.preventDefault();
        target.click();
        var wrap = document.querySelector('.filters-wrap');
        if (wrap) {
          var smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          wrap.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
        }
      });
    });
  }

  /* ---------- Карточка товара на первом экране ---------- */
  var heroCard = document.querySelector('[data-hero-product]');
  if (heroCard) {
    var heroProduct = data.products.filter(function (p) {
      return p.id === heroCard.getAttribute('data-hero-product');
    })[0];

    if (heroProduct) {
      heroCard.innerHTML =
        '<a class="hero-card__shot" href="product.html?id=' + encodeURIComponent(heroProduct.id) + '" tabindex="-1" aria-hidden="true">' +
          '<span class="hero-card__badge">' + esc(heroProduct.badge || 'Новинка') + '</span>' +
          '<img src="' + esc(heroProduct.image) + '" alt="" width="400" height="300" loading="lazy">' +
        '</a>' +
        '<div class="hero-card__body">' +
          '<h2 class="hero-card__name">' +
            '<a href="product.html?id=' + encodeURIComponent(heroProduct.id) + '">' + esc(heroProduct.name) + '</a>' +
          '</h2>' +
          '<p class="hero-card__meta">' + esc(heroProduct.volume) + ' · БАД</p>' +
          '<div class="hero-card__foot">' +
            '<span class="hero-card__price">' + esc(priceBlock(heroProduct)) + '</span>' +
            '<button class="btn btn--leaf-solid btn--sm" type="button" data-order-open' +
              ' data-order-product="' + esc(heroProduct.name) + '">Заказать</button>' +
          '</div>' +
        '</div>';

      heroCard.hidden = false;
    }
  }

  /* ---------- Страница товара ---------- */
  if (document.body.dataset.page === 'product') {
    var params = new URLSearchParams(window.location.search);
    var id = params.get('id');
    var p = data.products.filter(function (x) { return x.id === id; })[0] || data.products[0];

    document.title = p.name + ' — Фиапит';
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', p.short + ' Состав, применение и доставка.');

    var ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', p.name + ' — Фиапит');
    var ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', p.short + ' Состав, применение и доставка.');
    var ogImage = document.querySelector('meta[property="og:image"]');
    var shareImage = p.shareImage || p.image;
    if (ogImage && shareImage) ogImage.setAttribute('content', new URL(shareImage, window.location.href).href);
    var ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', window.location.href);

    var $ = function (sel) { return document.querySelector(sel); };

    $('#crumbName').textContent = p.name;
    $('#pCat').textContent = p.categoryLabel + (p.subtitle ? ' · ' + p.subtitle : '');
    $('#pName').textContent = p.name;

    var ageValue = p.age || '18+';
    var pAge = $('#pAge');
    if (pAge) pAge.textContent = ageValue;

    var trustList = document.querySelector('.trust-list');
    if (trustList) {
      trustList.innerHTML = trustHTML(p.trust || [
        'Ручная фасовка небольшими партиями',
        'Натуральная основа: какао, воск, травы',
        'Документы на продукт — по запросу',
        'Непрозрачная упаковка при отправке'
      ]);
    }
    $('#pShort').textContent = p.short;
    $('#pRating').innerHTML = ratingHTML(p, 'product__rating');
    $('#pPrice').textContent = p.status === 'soon' ? 'Скоро' : priceBlock(p);
    $('#pPriceNote').textContent = p.status === 'soon'
      ? 'Товар готовится к запуску — оставьте заявку, сообщим о поступлении.'
      : 'Цена за упаковку. Доставку рассчитаем при подтверждении заказа.';

    var headerOrder = document.querySelector('.header__actions [data-order-open]');
    if (headerOrder) headerOrder.setAttribute('data-order-product', p.name);

    /* галерея */
    var gallery = (p.gallery && p.gallery.length ? p.gallery : [p.image]).map(function (src, i) {
      return { src: src, alt: p.name + ', фото ' + (i + 1) };
    });

    var mainImg = $('#pMainImage');
    mainImg.src = gallery[0].src;
    mainImg.alt = gallery[0].alt;
    mainImg.classList.toggle('is-photo', /\.(jpe?g|webp)$/i.test(gallery[0].src));

    var thumbs = $('#pThumbs');
    gallery.forEach(function (g, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'product__thumb';
      btn.setAttribute('aria-label', 'Показать фото ' + (i + 1));
      btn.setAttribute('aria-current', String(i === 0));
      btn.innerHTML = '<img src="' + g.src + '" alt="" width="76" height="76" loading="lazy">';
      btn.addEventListener('click', function () {
        mainImg.src = g.src;
        mainImg.alt = g.alt;
        mainImg.classList.toggle('is-photo', /\.(jpe?g|webp)$/i.test(g.src));
        thumbs.querySelectorAll('.product__thumb').forEach(function (x) {
          x.setAttribute('aria-current', 'false');
        });
        btn.setAttribute('aria-current', 'true');
      });
      thumbs.appendChild(btn);
    });

    /* заказ */
    Array.prototype.forEach.call(
      document.querySelectorAll('#pOrder, #bbOrder, #mbOrder'),
      function (btn) { btn.setAttribute('data-order-product', p.name); }
    );

    /* мобильная панель заказа */
    var mbPrice = $('#mbPrice');
    var mbLabel = $('#mbLabel');
    if (mbPrice) mbPrice.textContent = p.status === 'soon' ? 'Скоро' : priceBlock(p);
    if (mbLabel) mbLabel.textContent = p.status === 'soon' ? 'готовится к запуску' : 'за упаковку';

    /* характеристики */
    $('#pSpecs').innerHTML =
      '<div><dt>В упаковке</dt><dd>' + esc(p.volume) + '</dd></div>' +
      '<div><dt>Срок годности</dt><dd>' + esc(p.shelf) + '</dd></div>' +
      '<div><dt>Хранение</dt><dd>' + esc(p.storage) + '</dd></div>' +
      (p.nutrition ? '<div><dt>Пищевая ценность</dt><dd>' + esc(p.nutrition) + '</dd></div>' : '') +
      '<div><dt>Возрастная маркировка</dt><dd>' + esc(ageValue) + '</dd></div>' +
      '<div><dt>Документы</dt><dd>' + esc(p.registration) + '</dd></div>';

    /* описание */
    $('#pDetails').innerHTML =
      '<h2>Описание</h2>' +
      p.description.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') +
      '<h2>Состав</h2><p>' + esc(p.composition) + '</p>' +
      (p.nutrition ? '<h2>Пищевая ценность</h2><p>' + esc(p.nutrition) + '</p>' : '') +
      '<h2>Показания</h2><p>' + esc(p.indications) + '</p>' +
      '<h2>Способ применения</h2><p>' + esc(p.usage) + '</p>' +
      '<h2>Противопоказания</h2><p>' + esc(p.contraindications) + '</p>' +
      '<h2>Хранение</h2><p>' + esc(p.storage) + ' Срок годности: ' + esc(p.shelf.toLowerCase()) + '.</p>';

    /* блок заказа */
    $('#bbPrice').textContent = p.status === 'soon' ? 'Скоро' : priceBlock(p);
    $('#bbLegal').textContent = 'Перед применением ознакомьтесь с инструкцией. Информация на сайте не является публичной офертой.';

    /* похожие */
    var related = data.products
      .filter(function (x) { return x.id !== p.id && x.category === p.category; })
      .concat(data.products.filter(function (x) { return x.id !== p.id && x.category !== p.category; }))
      .slice(0, 4);

    var relGrid = document.getElementById('relatedGrid');
    if (relGrid) relGrid.innerHTML = related.map(cardHTML).join('');

    /* JSON-LD */
    var ldData = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.name,
      description: p.short,
      image: (p.shareImage ? [p.shareImage] : (p.gallery && p.gallery.length ? p.gallery : [p.image])).map(function (src) {
        return new URL(src, window.location.href).href;
      }),
      brand: { '@type': 'Brand', name: 'Фиапит' }
    };
    var offerPrice = p.price || p.priceFrom;
    if (p.status !== 'soon' && offerPrice) {
      ldData.offers = {
        '@type': 'Offer',
        priceCurrency: 'RUB',
        price: offerPrice,
        availability: 'https://schema.org/InStock',
        url: window.location.href
      };
    }
    if (p.rating) {
      ldData.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: p.rating,
        reviewCount: p.reviews,
        bestRating: 5
      };
    }
    var ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify(ldData);
    document.head.appendChild(ld);
  }

  /* ---------- Первый экран: свет и лёгкий сдвиг фото ---------- */
  var hero = document.querySelector('.hero');
  if (
    hero &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    var heroFrame = 0;
    var heroX = 32;
    var heroY = 38;

    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      heroX = ((e.clientX - r.left) / r.width) * 100;
      heroY = ((e.clientY - r.top) / r.height) * 100;
      if (heroFrame) return;
      heroFrame = window.requestAnimationFrame(function () {
        heroFrame = 0;
        hero.style.setProperty('--hero-x', heroX.toFixed(1) + '%');
        hero.style.setProperty('--hero-y', heroY.toFixed(1) + '%');
        hero.style.setProperty('--hero-shift-x', ((heroX - 50) * -0.2).toFixed(1) + 'px');
        hero.style.setProperty('--hero-shift-y', ((heroY - 50) * -0.08).toFixed(1) + 'px');
      });
    });
  }
})();
