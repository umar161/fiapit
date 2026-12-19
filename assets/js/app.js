/* ==========================================================================
   ФИАПИТ — логика витрины
   ========================================================================== */
(function () {
  'use strict';

  var data = window.FIAPIT;
  if (!data) return;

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
        ? 'Запрос о товаре — ' + product + '. Сообщение можно изменить до отправки.'
        : 'Выберите удобный канал — ответим в рабочее время и поможем с заказом.';
    }

    pickerList.querySelectorAll('a').forEach(function(a) {
      var base = a.dataset.base || a.getAttribute('href');
      a.dataset.base = base;
      var text = 'Здравствуйте! Подскажите, пожалуйста, есть ли в наличии ' + product + ' и сколько стоит доставка?';
      a.href = product ? base + (base.startsWith('mailto:') ? '?body=' : '?text=') + encodeURIComponent(text) : base;
    });
    picker.classList.add('is-open');
    picker.setAttribute('aria-hidden', 'false');

    closeMenu();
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

  function closeMenu() {
    if (!nav || !toggle || !nav.classList.contains('is-open')) return;
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded','false');
    toggle.setAttribute('aria-label','Открыть меню');
    document.documentElement.classList.remove('menu-open');
    document.querySelectorAll('[data-menu-inert]').forEach(el=>{
      el.inert=false;
      el.removeAttribute('data-menu-inert');
    });
  }
  if (toggle && nav) {
    toggle.onclick=()=>{
      if(nav.classList.contains('is-open')) return closeMenu();
      nav.classList.add('is-open');
      nav.scrollTop=0;
      toggle.setAttribute('aria-expanded','true');
      toggle.setAttribute('aria-label','Закрыть меню');
      document.documentElement.classList.add('menu-open');
      document.querySelectorAll('main,footer,.mobile-bar,#buy').forEach(el=>{
        if(!el.inert){el.inert=true;el.dataset.menuInert='';}
      });
      nav.querySelector('a').focus({preventScroll:true});
    };
    document.querySelector('.site-header').addEventListener('click',e=>{
      if(e.target.closest('a, .search-open, [data-order-open]')) closeMenu();
    },true);
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape' && nav.classList.contains('is-open')){
        closeMenu();
        toggle.focus();
      }
    });
    window.addEventListener('resize',()=>{if(!matchMedia('(max-width: 900px)').matches)closeMenu()});
    window.addEventListener('pageshow',closeMenu);
  }

  /* ---------- Год ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Карточка ---------- */
  function cardHTML(p) {
    var isPhoto = /\.(jpe?g|webp)$/i.test(p.image);
    var href = encodeURIComponent(p.id) + '.html';
    return (
      '<article class="card" data-category="' + esc(p.category) + '">' +
        '<a class="card__media' + (isPhoto ? ' card__media--photo' : '') + '" href="' + href + '" tabindex="-1" aria-hidden="true">' +
          (p.badge === 'Новинка' ? '<span class="badge ' + (p.badgeStyle || '') + '">' + esc(p.badge) + '</span>' : '') +
          '<img src="' + esc(p.image) + '" alt="" width="800" height="600" loading="lazy">' +
        '</a>' +
        (document.getElementById('quick') ? '<button type="button" class="peek" aria-haspopup="dialog" aria-label="Состав — '+esc(p.name)+'" data-peek="'+esc(p.id)+'"></button>' : '') +
        '<div class="card__body">' +
          '<span class="card__cat">' + esc(p.categoryLabel) + ' · ' + esc(p.volume) + '</span>' +
          '<h3 class="card__title"><a href="' + href + '">' + esc(p.name) + '</a></h3>' +
          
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
    var filters = document.getElementById('filters'); filters.replaceChildren();

    const signs = {
      all:'<rect x="4" y="4" width="9" height="9" rx="3"/><rect x="19" y="4" width="9" height="9" rx="3"/><rect x="4" y="19" width="9" height="9" rx="3"/><rect x="19" y="19" width="9" height="9" rx="3"/>',
      svechi:'<g transform="rotate(32 16 16)"><path d="M11 27V14Q11 7 16 3Q21 7 21 14V27Q21 29 19 29H13Q11 29 11 27ZM11 23H21M14 14Q14 11 15 10"/></g>',
      mazi:'<rect x="4" y="9" width="24" height="5" rx="2"/><rect x="5" y="14" width="22" height="13" rx="3"/><path d="M10 9C10 6 16 8 18 3Q23 6 22 9M12 20H20"/>',
      pchely:'<path d="M16 16Q3 16 3 10T16 16Q29 16 29 10T16 16M12 16Q9 23 16 29Q23 23 20 16M11.5 20H20.5M13 24H19M14 10L11 5M18 10L21 5"/><circle cx="16" cy="12.5" r="3"/>',
      elixirs:'<path d="M12 3H20V7H12ZM13 7V12Q8 14 8 18V28H24V18Q24 14 19 12V7M8 17H24M8 24H24M15 20.5H17"/>',
      nabory:'<path d="M3 11H29V16H3ZM5 16V28H27V16M16 11V28M16 11C3 12 6 0 12 5Q15 7 16 11C29 12 26 0 20 5Q17 7 16 11Z"/>'
    };

    data.categories.forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'filter';
      b.innerHTML = '<svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">'+(signs[c.id] || signs.all)+'</svg><span>'+esc(c.short || c.label)+'</span>';
      b.setAttribute('aria-pressed', String(i === 0));
      b.dataset.filter = c.id;
      b.addEventListener('click', function () {
        filters.querySelectorAll('.filter').forEach(function (x) {
          x.setAttribute('aria-pressed', 'false');
        });
        b.setAttribute('aria-pressed', 'true');
        renderCatalog(c.id);
        if(filters.scrollWidth>filters.clientWidth) {
          filters.scrollTo({left:b.offsetLeft - (filters.clientWidth-b.offsetWidth)/2,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
        }
      });
      filters.appendChild(b);
    });

    function renderCatalog(cat) {
      var list = cat === 'all'
        ? data.products
        : data.products.filter(function (p) { return p.category === cat; });

      list=list.slice().sort((a,b)=>Number(!a.mockup)-Number(!b.mockup));
      grid.innerHTML = list.map(cardHTML).join('');
      if(cat==='all' && list.length%6===1){
        grid.insertAdjacentHTML('beforeend','<a class="by-composition" href="#composition"><img src="assets/img/ingredients-field.webp" alt="" loading="lazy" width="1728" height="720"><span>Подобрать<br>по составу</span><small>К ингредиентам ↗</small></a>');
      }
      if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches && document.readyState==='complete'){
        Array.from(grid.children).forEach((el,i)=>el.animate([{opacity:.3,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:270,delay:35*i,fill:'backwards',easing:'ease-out'}));
      }

      if (!list.length) {
        grid.innerHTML = '<p class="lead">В этой категории пока пусто — загляните позже.</p>';
      }

      var count = document.getElementById('catalogCount');
      if (count) {
        count.textContent = list.length + ' ' + plural(list.length, ['товар', 'товара', 'товаров']);
      }
    }

    var selected = new URLSearchParams(location.search).get('category');
    var initial = Array.from(filters.children).find(function (x) {return x.dataset.filter === selected;});
    if (initial) initial.click(); else renderCatalog('all');

    document.querySelectorAll('[data-cat-jump]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        var cat = link.getAttribute('data-cat-jump');
        var target = filters && filters.querySelector('.filter[data-filter="' + cat + '"]');
        if (!target) return;
        e.preventDefault();
        target.click();
        var wrap = document.querySelector('#catalog');
        if (wrap) {
          var smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          wrap.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
        }
      });
    });
  }

  if (document.body.dataset.page === 'product') {
    var params = new URLSearchParams(window.location.search);
    var id = document.body.dataset.id || params.get('id');
    var p = data.products.filter(function (x) { return x.id === id; })[0];
    if (!p) {location.replace('404.html');return;}
    if (!document.body.dataset.id) {location.replace(encodeURIComponent(id)+'.html'+location.hash);return;}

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
    if (ogUrl) ogUrl.setAttribute('content', document.querySelector('link[rel=canonical]').href);

    var $ = function (sel) { return document.querySelector(sel); };

    $('#crumbName').textContent = p.name;
    $('#pCat').textContent = p.categoryLabel + (p.subtitle ? ' · ' + p.subtitle : '');
    $('#pName').textContent = p.name;

    var ageValue = p.age;
    var pAge = $('#pAge');
    if (pAge) {pAge.hidden = !ageValue; pAge.textContent = ageValue || '';}

    var trustList = document.querySelector('.trust-list');
    if (trustList) {
      trustList.innerHTML = trustHTML(p.trust || [
        'Ручная фасовка небольшими партиями',
        'Доставка СДЭК или Почтой России',
        'Документы на продукт — по запросу',
        'Непрозрачная упаковка при отправке'
      ]);
    }
    $('#pShort').textContent = p.short;
    $('#pRating').textContent = p.volume;
    $('#mock').hidden=!p.mockup;
    $('#pPrice').textContent = p.status === 'soon' ? 'Скоро' : priceBlock(p);
    $('#pPriceNote').textContent = p.status === 'soon'
      ? 'Товар готовится к запуску — оставьте заявку, сообщим о поступлении.'
      : 'Цена за упаковку. Доставку рассчитаем при подтверждении заказа.';

    var headerOrder = document.querySelector('.header__actions [data-order-open]');
    if (headerOrder) headerOrder.setAttribute('data-order-product', p.name);

    /* галерея */
    var gallery = (p.gallery && p.gallery.length ? p.gallery : [p.image]).map(function (src, i) {
      return { src: src, alt: p.name + (p.mockup ? ', визуализация' : ', фото ' + (i + 1)) };
    });

    var mainImg = $('#pMainImage');
    mainImg.src = gallery[0].src;
    mainImg.alt = gallery[0].alt;
    mainImg.classList.toggle('is-photo', /\.(jpe?g|webp)$/i.test(gallery[0].src));

    var thumbs = $('#pThumbs'); thumbs.replaceChildren(); thumbs.hidden = gallery.length < 2;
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
      (ageValue ? '<div><dt>Возраст по инструкции</dt><dd>' + esc(ageValue) + '</dd></div>' : '') +
      '<div><dt>Документы</dt><dd>' + esc(p.registration) + '</dd></div>';

    /* описание */
    $('#pDetails').innerHTML =
      '<h2>Описание</h2>' +
      p.description.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') +
      '<h2 id="ingredients">Состав</h2><p>' + esc(p.composition) + '</p>' +
      (p.nutrition ? '<h2>Пищевая ценность</h2><p>' + esc(p.nutrition) + '</p>' : '') +
      '<h2>Показания</h2><p>' + esc(p.indications) + '</p>' +
      '<h2 id="usage">Способ применения</h2><p>' + esc(p.usage) + '</p>' +
      '<h2 id="limits">Противопоказания</h2><p>' + esc(p.contraindications) + '</p>' +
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
    var offerPrice = p.price;
    if (p.status !== 'soon' && offerPrice) {
      ldData.offers = {
        '@type': 'Offer',
        priceCurrency: 'RUB',
        price: offerPrice,
        
        url: document.querySelector('link[rel=canonical]').href
      };
    }
    var ld = document.querySelector('#productData') || document.createElement('script'); ld.id='productData';
    ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify(ldData);
    document.head.appendChild(ld);
  }

  const choices = [...document.querySelectorAll('.formula-options button')];
  if (choices.length) {
    const results = document.querySelector('.formula-results');
    function listProducts(selected, animate = true) {
      choices.forEach(button => button.setAttribute('aria-pressed',String(button===selected)));
      document.querySelector('.formula-output h3').textContent = selected.dataset.title;
      results.replaceChildren();
      const items = data.products.filter(p => p.composition.toLowerCase().includes(selected.dataset.stem));
      for (const product of items.reverse()) {
        const link = document.createElement('a');
        link.href = product.id + '.html#ingredients';
        const img = new Image(68,68);
        img.loading = 'lazy';
        img.alt = '';
        img.src = product.image;
        const name = document.createElement('span');
        name.textContent = product.name;
        link.append(img,name);
        results.append(link);
      }
      if (!items.length) results.textContent = 'Сейчас нет товаров с этим ингредиентом.';
      if(animate && !matchMedia('(prefers-reduced-motion: reduce)').matches){
        results.animate([{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'});
      }
    }
    choices.forEach(b=>b.onclick=()=>listProducts(b));
    document.querySelectorAll('[data-find]').forEach(el => el.addEventListener('click',()=>{
      const option = choices.find(o => o.textContent === el.dataset.find);
      if (option) listProducts(option,false);
    }));
    listProducts(choices.find(b=>b.getAttribute('aria-pressed')==='true'),false);
  }
  const home=document.getElementById('home');
  if (home) {
    const links=Array.from(nav.querySelectorAll('a'));
    const destinations=links.map(a=>document.querySelector(a.hash));
    let current=null;
    function follow(){
      const pos=innerHeight*.32;
      let active=0;
      destinations.forEach((section,i)=>{if(section && section.getBoundingClientRect().top<=pos)active=i;});
      if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) active=links.length-1;
      if(active===current)return;
      current=active;
      links.forEach((a,i)=>i===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
    }
    follow();
    addEventListener('scroll',follow,{passive:true});
    addEventListener('resize',follow);
  }
  const header = document.querySelector('.site-header');
  const bar = document.querySelector('.mobile-bar');
  function onScroll(){
    header.classList.toggle('scrolled', scrollY > 24);
    if(bar){
      const inView = selector => {
        const button = document.querySelector(selector);
        if (!button || !button.getClientRects().length) return false;
        const rect = button.getBoundingClientRect();
        return rect.top >= Math.max(0, header.getBoundingClientRect().bottom)
          && rect.bottom <= innerHeight;
      };
      bar.classList.toggle('needed', !inView('#pOrder') && !inView('#bbOrder'));
    }
  }
  onScroll();
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',onScroll);
  const showcase=document.querySelector('.showcase');
  if(showcase){
    const products=['elixir-vostochny','maz-propilis','med-raznotravye']
      .map(id=>data.products.find(item=>item.id===id)).filter(Boolean);
    const photo=showcase.querySelector('.shop-photo');
    const caption=showcase.querySelector('.caption');
    const point=showcase.querySelector('.point');
    const hint=showcase.querySelector('#hint');
    function showHint(visible){
      hint.hidden=!visible;
      point.setAttribute('aria-expanded',String(visible));
      point.setAttribute('aria-label',visible?'Закрыть состав':'Показать состав');
    }
    point.onclick=()=>showHint(hint.hidden);
    document.addEventListener('keydown',e=>{if(e.key==='Escape')showHint(false)});
    document.addEventListener('click',e=>{if(!point.contains(e.target)&&!hint.contains(e.target))showHint(false)});
    let n=0;
    function turn(delta){
      if(!products.length){showcase.hidden=true;return;}
      showHint(false);
      n=(n+delta+products.length)%products.length;
      const item=products[n];
      const img=photo.querySelector('img');
      img.src=item.image;
      if(delta && !matchMedia('(prefers-reduced-motion: reduce)').matches){
        img.animate([{opacity:.42,transform:'scale(1.055)'},{opacity:1,transform:'scale(1)'}],{duration:420,easing:'ease-out'});
      }
      caption.href=photo.href=item.id+'.html';
      caption.firstElementChild.textContent=item.name+' ↗';
      caption.lastElementChild.textContent=item.volume+' · '+priceBlock(item);
      hint.textContent=item.composition;
    }
    turn(0);
    showcase.querySelectorAll('.turns button').forEach((btn,i)=>btn.onclick=()=>turn(i?1:-1));
    let start;
    showcase.addEventListener('touchstart',e=>start=e.touches[0],{passive:true});
    showcase.addEventListener('touchend',e=>{
      if(!start || !hint.hidden)return;
      const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
      if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.6)turn(dx<0?1:-1);
      start=null;
    });
  }

  const quick=document.getElementById('quick');
  if(quick && grid){
    grid.addEventListener('click',e=>{
      const btn=e.target.closest('[data-peek]');
      if(!btn)return;
      const item=data.products.find(x=>x.id===btn.dataset.peek);
      quick.querySelector('img').src=item.image;
      quick.querySelector('h2').textContent=item.name;
      quick.querySelector('p').textContent=item.composition;
      quick.querySelector('a').href=item.id+'.html';
      quick.showModal();
      quick.scrollTop=0;
    });
    quick.onclick=e=>{if(e.target===quick || e.target.closest('button'))quick.close()};
  }
  const search=document.querySelector('#search');
  if(search){
    const field=search.querySelector('input');
    const results=search.querySelector('ul');
    function updateResults(){
      const normal=s=>s.toLowerCase().replaceAll('ё','е');
      const words=normal(field.value.trim()).split(/\s+/);
      results.replaceChildren();
      for(const p of data.products){
        const haystack=normal([p.name,p.categoryLabel,p.composition,p.short].join(' '));
        if(!words.every(w=>haystack.includes(w)))continue;
        const row=document.createElement('li');
        row.innerHTML='<a href="'+encodeURIComponent(p.id)+'.html"><img width="54" height="54" src="'+esc(p.image)+'" alt=""><span>'+esc(p.name)+'</span><small>'+priceBlock(p)+'</small></a>';
        results.append(row);
      }
      search.querySelector('p').hidden=!!results.childElementCount;
    }
    document.querySelector('.search-open').onclick=()=>{
      field.value='';
      updateResults();
      search.showModal();
      field.focus();
    };
    field.oninput=updateResults;
    field.onkeydown=e=>{
      if (e.key==='Escape') { e.preventDefault(); search.close(); return; }
      if(e.key==='Enter' && results.childElementCount===1)results.querySelector('a').click();
    };
    search.querySelector('button').onclick=()=>search.close();
    search.addEventListener('click',e=>{if(e.target===search)search.close()});
  }
  const mainPhoto=document.querySelector('#pMainImage');
  if(mainPhoto){
    mainPhoto.tabIndex=0;
    mainPhoto.setAttribute('role','button');
    mainPhoto.setAttribute('aria-label','Увеличить изображение товара');
    mainPhoto.onclick=()=>{
      const dialog=document.createElement('dialog');
      dialog.setAttribute('aria-label','Изображение товара');
      const photo=new Image(); photo.src=mainPhoto.src;photo.alt=mainPhoto.alt;
      const close=document.createElement('button');close.textContent='×';close.setAttribute('aria-label','Закрыть');
      dialog.append(photo,close);document.body.append(dialog);
      dialog.onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();dialog.showModal();
    };
    mainPhoto.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();mainPhoto.click();}};
  }
})();

(() => {
  const block = document.querySelector('.making');
  if (!block) return;
  const art = block.querySelector('.making-art');
  const photos = art.querySelectorAll('img');
  const controls = art.querySelectorAll('button');
  const items = [...block.querySelectorAll('.making-row button')];
  let step = 0;
  function show(index) {
    step = (index + items.length) % items.length;
    items.forEach((button, i) => {
      const current = i === step;
      button.setAttribute('aria-expanded', String(current));
      button.setAttribute('aria-disabled', String(current));
      document.getElementById(button.getAttribute('aria-controls')).setAttribute('aria-hidden', String(!current));
      photos[i].classList.toggle('chosen', current);
    });
    art.querySelector('span').textContent = '0' + (step + 1) + ' / 04';
    block.style.setProperty('--progress', (step + 1) / items.length);
  }
  items.forEach((button,i) => {
    button.onclick = () => show(i);
    button.onkeydown = event => {
      const move = {ArrowDown:1,ArrowRight:1,ArrowLeft:-1,ArrowUp:-1}[event.key];
      if (!move) return;
      event.preventDefault();
      show(i + move);
      items[step].focus();
    };
  });
  controls.forEach((button,i) => button.onclick = () => show(step + (i ? 1 : -1)));
  let start;
  art.addEventListener('touchstart', e => {
    start = e.touches.length === 1 && !e.target.closest('button') ? e.touches[0] : null;
  }, {passive:true});
  art.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(42,Math.abs(dy)*1.5)) show(step + (dx < 0 ? 1 : -1));
    start = null;
  }, {passive:true});
  show(0);
  block.classList.add('interactive');
})();

(() => {
  const section = document.querySelector('.voices');
  if (!section) return;
  const rail = section.querySelector('#quotes');
  const viewport = rail.parentElement;
  const controls = section.querySelector('.voices-controls');
  const cards = [...rail.children];
  if (cards.length < 2) return;
  controls.hidden = false;
  section.classList.add('ready');
  const number = n => String(n).padStart(2,'0');
  function update() {
    controls.querySelector('span').textContent = number(cards.indexOf(rail.firstElementChild)+1)+' / '+number(cards.length);
  }
  update();
  let animation;
  function move(direction) {
    if(animation)animation.finish();
    const distance = rail.children[1].offsetLeft - rail.children[0].offsetLeft;
    // Keep a third card visible at the trailing edge throughout the slide.
    const extra = rail.firstElementChild.cloneNode(true);
    extra.inert = true;
    extra.setAttribute('aria-hidden','true');
    if(direction>0) rail.append(extra);
    else rail.prepend(rail.lastElementChild);
    function done(){
      if(direction>0) {extra.remove();rail.append(rail.firstElementChild);}
      animation=null;
      update();
    }
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){done();return;}
    const frames=[{transform:'translateX(0)'},{transform:'translateX(-'+distance+'px)'}];
    const current=rail.animate(direction>0?frames:frames.reverse(),{duration:420,easing:'cubic-bezier(.22,.74,.23,1)'});
    animation={finish(){current.onfinish=null;current.cancel();done()}};
    current.onfinish=done;
  }
  controls.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>move(i?1:-1));
  section.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      move(e.key==='ArrowRight'?1:-1);
    }
  });
  let origin;
  viewport.addEventListener('touchstart',e=>origin=e.touches.length===1?e.touches[0]:null,{passive:true});
  viewport.addEventListener('touchend',e=>{
    if(!origin)return;
    const dx=e.changedTouches[0].clientX-origin.clientX;
    if(Math.abs(dx)>Math.max(36,Math.abs(e.changedTouches[0].clientY-origin.clientY)*1.4))move(dx<0?1:-1);
    origin=null;
  },{passive:true});
})();
