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

  function priceText(n) {
    return n ? 'от ' + n.toLocaleString('ru-RU') + ' ₽' : 'по запросу';
  }

  function priceBlock(p) {
    if (p.status === 'soon') return 'по запросу';
    if (p.priceFrom) return priceText(p.priceFrom);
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

  /* ---------- Модальное окно заказа ---------- */
  var modal = document.getElementById('orderModal');
  var orderForm = document.getElementById('orderForm');
  var orderDone = document.getElementById('orderDone');
  var orderText = document.getElementById('orderText');
  var orderSend = document.getElementById('orderSend');
  var orderCopy = document.getElementById('orderCopy');
  var orderTitle = document.getElementById('orderTitle');
  var orderSub = document.getElementById('orderSub');
  var lastFocus = null;
  var currentProduct = '';
  var currentSoon = false;

  function openOrder(productName, soon) {
    if (!modal) return;
    currentProduct = productName || '';
    currentSoon = !!soon;
    if (orderTitle) {
      orderTitle.textContent = currentSoon
        ? 'Сообщить о запуске'
        : (currentProduct ? 'Заказать товар' : 'Оформить заказ');
    }
    if (orderSub) {
      orderSub.textContent = currentSoon
        ? currentProduct + ' — товар готовится к запуску. Оставьте контакт, и мы сообщим, когда он появится.'
        : (currentProduct || 'Оставьте контакт — поможем выбрать и подтвердим наличие.');
    }
    if (orderForm) {
      orderForm.reset();
      orderForm.hidden = false;
    }
    if (orderDone) orderDone.hidden = true;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    var openNav = document.getElementById('nav');
    var navToggle = document.querySelector('.nav-toggle');
    if (openNav && openNav.classList.contains('is-open')) {
      openNav.classList.remove('is-open');
      if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
    }
    document.body.style.overflow = 'hidden';
    lastFocus = document.activeElement;
    var first = orderForm && orderForm.querySelector('input');
    if (first) first.focus();
  }

  function closeOrder() {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-order-open]') : null;
    if (!btn) return;
    openOrder(
      btn.getAttribute('data-order-product') || '',
      btn.getAttribute('data-order-soon') === 'true'
    );
  });

  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-close') || e.target === modal) closeOrder();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) closeOrder();
      if (e.key !== 'Tab' || !modal.classList.contains('is-open')) return;

      var focusable = Array.prototype.filter.call(
        modal.querySelectorAll('button, a[href], input, textarea'),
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
  }

  if (orderForm) {
    orderForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(orderForm);
      var lines = [currentSoon ? 'Запрос о запуске товара с сайта fiapit.ru' : 'Заказ с сайта fiapit.ru'];
      if (currentProduct) lines.push('Товар: ' + currentProduct);
      lines.push('Имя: ' + String(fd.get('name') || '').trim());
      lines.push('Контакт: ' + String(fd.get('contact') || '').trim());
      var comment = String(fd.get('comment') || '').trim();
      if (comment) lines.push('Комментарий: ' + comment);

      var text = lines.join('\n');
      if (orderText) orderText.value = text;
      if (orderSend) orderSend.href = 'https://t.me/fiapit?text=' + encodeURIComponent(text);

      orderForm.hidden = true;
      if (orderDone) orderDone.hidden = false;
      if (orderSub) orderSub.textContent = 'Проверьте текст заявки и отправьте его в Telegram — ответим в рабочее время и подтвердим детали.';
      if (orderSend) orderSend.focus();
    });
  }

  if (orderCopy) {
    orderCopy.addEventListener('click', function () {
      if (!orderText) return;
      orderText.select();
      var flashCopied = function () {
        orderCopy.textContent = 'Скопировано';
        setTimeout(function () { orderCopy.textContent = 'Скопировать текст'; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(orderText.value).then(flashCopied).catch(function () {
          var ok = false;
          try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
          orderCopy.textContent = ok ? 'Скопировано' : 'Выделите текст вручную';
        });
      } else {
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
        orderCopy.textContent = ok ? 'Скопировано' : 'Выделите текст вручную';
      }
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
    var soon = p.status === 'soon';
    var cls = 'card' + (soon ? ' card--soon' : '');
    var href = 'product.html?id=' + encodeURIComponent(p.id);
    return (
      '<article class="' + cls + '" data-category="' + esc(p.category) + '">' +
        '<a class="card__media' + (isPhoto ? ' card__media--photo' : '') + '" href="' + href + '" tabindex="-1" aria-hidden="true">' +
          (p.badge ? '<span class="badge ' + (p.badgeStyle || '') + '">' + esc(p.badge) + '</span>' : '') +
          '<img src="' + esc(p.image) + '" alt="" width="800" height="600" loading="lazy">' +
        '</a>' +
        '<div class="card__body">' +
          '<span class="card__cat">' + esc(p.categoryLabel) + '</span>' +
          '<h3 class="card__title"><a href="' + href + '">' + esc(p.name) + '</a></h3>' +
          ratingHTML(p, 'card__rating') +
          '<div class="card__foot">' +
            '<span class="card__price">' + priceBlock(p) + '</span>' +
            '<button class="btn ' + (soon ? 'btn--leaf' : 'btn--brand') + ' btn--sm card__order" type="button" data-order-open' +
              ' data-order-product="' + esc(p.name) + '"' +
              ' data-order-soon="' + String(soon) + '"' +
              ' aria-label="' + (soon ? 'Сообщить о запуске: ' : 'Заказать: ') + esc(p.name) + '">' +
              (soon ? 'Сообщить' : 'Заказать') + '</button>' +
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
    if (ogImage && p.image) ogImage.setAttribute('content', new URL(p.image, window.location.href).href);
    var ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', window.location.href);

    var $ = function (sel) { return document.querySelector(sel); };

    $('#crumbName').textContent = p.name;
    $('#pCat').textContent = p.categoryLabel + (p.subtitle ? ' · ' + p.subtitle : '');
    $('#pName').textContent = p.name;
    $('#pShort').textContent = p.short;
    $('#pRating').innerHTML = ratingHTML(p, 'product__rating');
    $('#pPrice').textContent = p.status === 'soon' ? 'Скоро' : priceText(p.priceFrom);
    $('#pPriceNote').textContent = p.status === 'soon'
      ? 'Товар готовится к запуску — оставьте заявку, сообщим о поступлении.'
      : 'Цена за упаковку. Доставку рассчитаем при подтверждении заказа.';

    var headerOrder = document.querySelector('.header__actions [data-order-open]');
    if (headerOrder) {
      headerOrder.setAttribute('data-order-product', p.name);
      headerOrder.setAttribute('data-order-soon', String(p.status === 'soon'));
    }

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
    var orderBtn = $('#pOrder');
    if (orderBtn) {
      if (p.status === 'soon') orderBtn.textContent = 'Сообщить о запуске';
      orderBtn.addEventListener('click', function () { openOrder(p.name, p.status === 'soon'); });
    }

    /* мобильная панель заказа */
    var mbPrice = $('#mbPrice');
    var mbLabel = $('#mbLabel');
    if (mbPrice) mbPrice.textContent = p.status === 'soon' ? 'Скоро' : priceText(p.priceFrom);
    if (mbLabel) mbLabel.textContent = p.status === 'soon' ? 'готовится к запуску' : 'за упаковку';
    var mbOrder = $('#mbOrder');
    if (mbOrder) {
      if (p.status === 'soon') mbOrder.textContent = 'Сообщить';
      mbOrder.addEventListener('click', function () { openOrder(p.name, p.status === 'soon'); });
    }

    /* характеристики */
    $('#pSpecs').innerHTML =
      '<div><dt>В упаковке</dt><dd>' + esc(p.volume) + '</dd></div>' +
      '<div><dt>Срок годности</dt><dd>' + esc(p.shelf) + '</dd></div>' +
      '<div><dt>Хранение</dt><dd>' + esc(p.storage) + '</dd></div>' +
      '<div><dt>Документы</dt><dd>' + esc(p.registration) + '</dd></div>';

    /* описание */
    $('#pDetails').innerHTML =
      '<h2>Описание</h2>' +
      p.description.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') +
      '<h2>Состав</h2><p>' + esc(p.composition) + '</p>' +
      '<h2>Показания</h2><p>' + esc(p.indications) + '</p>' +
      '<h2>Способ применения</h2><p>' + esc(p.usage) + '</p>' +
      '<h2>Противопоказания</h2><p>' + esc(p.contraindications) + '</p>' +
      '<h2>Хранение</h2><p>' + esc(p.storage) + ' Срок годности: ' + esc(p.shelf.toLowerCase()) + '.</p>';

    /* блок заказа */
    $('#bbPrice').textContent = p.status === 'soon' ? 'Скоро' : priceText(p.priceFrom);
    var bbOrder = $('#bbOrder');
    if (bbOrder) {
      if (p.status === 'soon') bbOrder.textContent = 'Сообщить о запуске';
      bbOrder.addEventListener('click', function () { openOrder(p.name, p.status === 'soon'); });
    }
    $('#bbLegal').textContent = p.status === 'soon'
      ? 'Товар ещё не поступил в продажу. Оставьте заявку — сообщим о запуске.'
      : 'Перед применением ознакомьтесь с инструкцией. Информация на сайте не является публичной офертой.';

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
      image: (p.gallery && p.gallery.length ? p.gallery : [p.image]).map(function (src) {
        return new URL(src, window.location.href).href;
      }),
      brand: { '@type': 'Brand', name: 'Фиапит' }
    };
    if (p.status !== 'soon' && p.priceFrom) {
      ldData.offers = {
        '@type': 'Offer',
        priceCurrency: 'RUB',
        price: p.priceFrom,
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
