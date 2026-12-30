(() => {
  'use strict';

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = (v) => Number(v).toFixed(2).replace('.', ',') + ' €';

  const tierPct = (pool) => ({ B1: 60, B2: 40, A2C: 20 }[pool] || 0);
  const tierDiscountLabel = (pool) => {
    const pct = tierPct(pool);
    return pct ? `−${pct} %` : '';
  };

  const POOL_RANK = { B1: 0, B2: 1, A2C: 2 };
  const FEATURED_ORDER = ['B12', 'N16', 'B14', 'N11', 'B13', 'E36', 'N15', 'E41', 'R20', 'R4', 'E17', 'R11'];
  const A1_ICONS = ['N9+N14', 'R15', 'R12', 'E16'];
  const NY_BESTSELLERS = ['N9+N14', 'R15', 'R25+R26', 'E16', 'R12', 'R6-SV+R6-GD', 'R7-SV+R7-GD', 'R9-SV+R9-GD'];
  const COLLAPSE_LIMIT = 12;

  const POSITIONS = [
    ['left-top', '左上'], ['center-top', '中上'], ['right-top', '右上'],
    ['left-center', '左中'], ['center-center', '正中'], ['right-center', '右中'],
    ['left-bottom', '左下'], ['center-bottom', '中下'], ['right-bottom', '右下']
  ];
  const POS_LABEL = Object.fromEntries(POSITIONS);
  const TEXT_SWATCHES = [
    ['auto', '自动', 'linear-gradient(135deg,#fff 50%,#173d43 50%)'],
    ['#ffffff', '纯白'],
    ['#f9f5f2', '暖米白'],
    ['#e5c98b', '香槟金'],
    ['#1d4c50', '深墨绿'],
    ['#182020', '炭黑'],
    ['#8b2635', '酒红']
  ];
  const BG_SWATCHES = [
    ['default', '默认', 'linear-gradient(135deg,#fff 50%,#f9f5f2 50%)'],
    ['#f9f5f2', '暖米白'],
    ['#f3ede4', '亚麻米'],
    ['#f4f5f6', '雾淡灰'],
    ['#eef4f3', '淡玉青'],
    ['#faf2f1', '浅香槟']
  ];
  const PROMO_SWATCHES = [
    ['#8b2635', '法式酒红'],
    ['#b81d24', '正红大促'],
    ['#a63a2b', '赤陶砖红'],
    ['#1d4c50', '品牌墨绿'],
    ['#9e7432', '香槟鎏金'],
    ['#182020', '黑金极简']
  ];

  function isLightHex(hex) {
    const m = /^#([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return true;
    const n = parseInt(m[1], 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) > 165;
  }

  function resolveHeroEffectiveColor(photoId, textColor) {
    if (textColor && textColor !== 'auto') return textColor;
    return String(photoId) === '3' || String(photoId) === '6' ? '#173d43' : '#ffffff';
  }

  let mode = 'soldes'; // 'soldes' | 'nouvel-an'
  let soldesTier = 'all'; // 'all' | 'B1' | 'B2' | 'A2C'
  let expanded = false;
  let stylePanelOpen = true;
  let manualDev = false;
  const smallMq = matchMedia('(max-width: 600px)');
  let device = smallMq.matches ? 'm' : 'pc';   // 'pc' | 'm'
  smallMq.addEventListener('change', (e) => {
    if (!manualDev) {
      device = e.matches ? 'm' : 'pc';
      if (document.getElementById('ambiance') && !document.getElementById('ambiance').hidden) render();
    }
  });

  function getProd(sku) {
    return window.CATALOG.find((p) => p.sku === sku);
  }

  function getSoldesItems(tierFilter) {
    return window.CATALOG
      .map((p) => ({ p, meta: window.SOLDES_META?.[p.sku] }))
      .filter(({ meta }) => {
        if (!meta || meta.soldOut || !tierPct(meta.pool)) return false;
        if (tierFilter !== 'all' && meta.pool !== tierFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const ra = POOL_RANK[a.meta.pool] ?? 9;
        const rb = POOL_RANK[b.meta.pool] ?? 9;
        if (ra !== rb) return ra - rb;
        const fa = FEATURED_ORDER.indexOf(a.p.sku);
        const fb = FEATURED_ORDER.indexOf(b.p.sku);
        const ia = fa === -1 ? 999 : fa;
        const ib = fb === -1 ? 999 : fb;
        if (ia !== ib) return ia - ib;
        if ((b.meta.liveStock || 0) !== (a.meta.liveStock || 0)) {
          return (b.meta.liveStock || 0) - (a.meta.liveStock || 0);
        }
        return Number(a.meta.soldesPrice || a.p.price) - Number(b.meta.soldesPrice || b.p.price);
      });
  }

  function formatPriceRange(items) {
    if (!items.length) return '';
    const prices = items.map(({ p, meta }) => Number(meta.soldesPrice ?? p.price));
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);
    return minP === maxP ? eur(minP) : `${eur(minP)} – ${eur(maxP)}`;
  }

  function cardHtml(sku, showSoldes) {
    const p = getProd(sku);
    const meta = window.SOLDES_META?.[sku] || {};
    if (!p) return '';
    const img = p.images?.[0] || '';
    const pct = tierPct(meta.pool);
    const isPromo = showSoldes && pct > 0 && !meta.soldOut;
    const orig = Number(meta.origPrice ?? p.price);
    const sale = Number(meta.soldesPrice ?? p.price);

    const badge = isPromo
      ? `<span class="amb-card-sale-badge">SOLDES</span>`
      : meta.soldOut
      ? `<span class="amb-card-tag amb-card-tag--warn">Épuisé</span>`
      : '';

    const priceHtml = isPromo
      ? `<div class="amb-price-line">
          <s class="amb-price-orig">${eur(orig)}</s>
          <strong class="amb-price-sale">${eur(sale)}</strong>
          <span class="amb-discount-chip${meta.pool === 'B1' ? ' amb-discount-chip--max' : ''}">${tierDiscountLabel(meta.pool)}</span>
        </div>`
      : `<div class="amb-card-price">${eur(p.price)}</div>`;

    return `
      <article class="amb-card${isPromo ? ' amb-card--soldes' : ''}">
        <div class="amb-card-media">
          <img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy" width="600" height="750">
          ${badge}
        </div>
        <div class="amb-card-info">
          <div class="amb-card-title">${esc(p.name)}</div>
          <div class="amb-card-mat">${esc(p.material)}</div>
          ${priceHtml}
        </div>
      </article>
    `;
  }

  function collectionCard(sku, title, sub) {
    const p = getProd(sku);
    const img = p?.images?.[1] || p?.images?.[0] || 'assets/2-pc.webp';
    return `
      <article class="amb-col-card">
        <img src="${esc(img)}" alt="${esc(title)}" loading="lazy">
        <div class="amb-col-caption">
          <h3>${esc(title)}</h3>
          <p>${esc(sub)}</p>
        </div>
      </article>
    `;
  }

  function applyLiveStyles(root, info, bannerKey) {
    const api = window.JANVIER_STATE;
    const frameEl = root.querySelector('.amb-frame');
    const heroEl = root.querySelector('.amb-hero');
    if (!api || !frameEl || !heroEl) return;

    const design = api.getDesign();
    const hs = api.getHeroStyle(bannerKey, info.idx);
    const promo = /^#[0-9a-f]{6}$/i.test(design.promoColor || '') ? design.promoColor : '#8b2635';

    frameEl.style.setProperty('--amb-promo', promo);
    frameEl.style.setProperty('--amb-promo-soft', `color-mix(in srgb, ${promo} 10%, #ffffff)`);
    frameEl.style.setProperty('--amb-promo-border', `color-mix(in srgb, ${promo} 30%, #ffffff)`);
    frameEl.style.setProperty('--amb-promo-deep', `color-mix(in srgb, ${promo} 82%, #000000)`);

    if (design.bgColor === 'default' || !/^#[0-9a-f]{6}$/i.test(design.bgColor || '')) {
      frameEl.style.removeProperty('--amb-bg');
      frameEl.style.removeProperty('--amb-bg-alt');
      frameEl.style.removeProperty('--amb-frame-bg');
    } else {
      frameEl.style.setProperty('--amb-bg', design.bgColor);
      frameEl.style.setProperty('--amb-bg-alt', `color-mix(in srgb, ${design.bgColor} 78%, #f3ece4)`);
      frameEl.style.setProperty('--amb-frame-bg', design.bgColor);
    }

    const effColor = resolveHeroEffectiveColor(info.photoId, hs.textColor);
    const lightText = isLightHex(effColor);
    heroEl.dataset.pos = hs.pos;
    heroEl.dataset.scrim = hs.scrim ? 'on' : 'off';
    heroEl.dataset.textTone = lightText ? 'light' : 'dark';
    heroEl.style.setProperty('--amb-hero-color', effColor);
    heroEl.style.setProperty('--amb-hero-btn-bg', lightText ? '#ffffff' : effColor);
    heroEl.style.setProperty('--amb-hero-btn-fg', lightText ? '#1d4c50' : '#ffffff');

    const posReadout = root.querySelector('[data-pos-readout]');
    if (posReadout) posReadout.textContent = POS_LABEL[hs.pos] || hs.pos;
    root.querySelectorAll('[data-hero-pos]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.heroPos === hs.pos));
    });
    const scrimBtn = root.querySelector('[data-hero-scrim]');
    if (scrimBtn) scrimBtn.setAttribute('aria-pressed', String(!!hs.scrim));

    root.querySelectorAll('[data-hero-color]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.heroColor.toLowerCase() === String(hs.textColor).toLowerCase()));
    });
    root.querySelectorAll('[data-bg-color]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.bgColor.toLowerCase() === String(design.bgColor).toLowerCase()));
    });
    root.querySelectorAll('[data-promo-color]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.promoColor.toLowerCase() === promo.toLowerCase()));
    });

    const textRead = root.querySelector('[data-color-readout="text"]');
    if (textRead) textRead.textContent = hs.textColor === 'auto' ? '自动' : hs.textColor.toUpperCase();
    const bgRead = root.querySelector('[data-color-readout="bg"]');
    if (bgRead) bgRead.textContent = design.bgColor === 'default' ? '默认' : design.bgColor.toUpperCase();
    const promoRead = root.querySelector('[data-color-readout="promo"]');
    if (promoRead) promoRead.textContent = promo.toUpperCase();

    const textInput = root.querySelector('[data-color-input="text"]');
    if (textInput && /^#[0-9a-f]{6}$/i.test(effColor)) textInput.value = effColor;
    const bgInput = root.querySelector('[data-color-input="bg"]');
    if (bgInput) bgInput.value = design.bgColor === 'default' ? '#f9f5f2' : design.bgColor;
    const promoInput = root.querySelector('[data-color-input="promo"]');
    if (promoInput) promoInput.value = promo;
  }

  function render() {
    const root = document.getElementById('ambiance');
    if (!root || !window.CATALOG || !window.JANVIER_STATE) return;

    const api = window.JANVIER_STATE;
    const isSoldes = mode === 'soldes';
    const bannerKey = isSoldes ? 'soldes' : 'nouvel-an';
    const info = api.getActiveBanner(bannerKey);
    const banners = api.getBanners(bannerKey);
    const design = api.getDesign();
    const hs = api.getHeroStyle(bannerKey, info.idx);
    const effColor = resolveHeroEffectiveColor(info.photoId, hs.textColor);
    const imgPath = `assets/${info.photoId}${device === 'm' ? '-m' : '-pc'}.webp`;

    const deliveryText = isSoldes
      ? 'Soldes d’hiver · Jusqu’à −60 % sur une sélection · Remise automatique au panier · Livraison offerte dès 89 €'
      : 'Bonne année 2027 · Expédié depuis Paris (24–48h) · Livraison offerte dès 89 €';

    const n16 = getProd('N16');
    const n16Meta = window.SOLDES_META?.['N16'] || { origPrice: 129, soldesPrice: 51.6 };

    const allItems = getSoldesItems('all');
    const b1Items = getSoldesItems('B1');
    const b2Items = getSoldesItems('B2');
    const a2cItems = getSoldesItems('A2C');
    const activeItems =
      soldesTier === 'B1' ? b1Items :
      soldesTier === 'B2' ? b2Items :
      soldesTier === 'A2C' ? a2cItems :
      allItems;
    const showMoreBtn = activeItems.length > COLLAPSE_LIMIT;
    const visibleItems = showMoreBtn && !expanded ? activeItems.slice(0, COLLAPSE_LIMIT) : activeItems;

    const tierMetaText =
      soldesTier === 'all'
        ? `${allItems.length} pièces · ${formatPriceRange(allItems)} · Classé par remise décroissante`
        : `${activeItems.length} pièces · ${formatPriceRange(activeItems)}`;

    const tierTabs = [
      ['all', 'Tout voir', allItems.length, '全部在库参促款'],
      ['B1', '−60 %', b1Items.length, 'B1 · 4折'],
      ['B2', '−40 %', b2Items.length, 'B2 · 6折'],
      ['A2C', '−20 %', a2cItems.length, 'A2+C · 8折']
    ];

    const pickerFoot = isSoldes
      ? `${info.stockNote ? `库存提醒：${esc(info.stockNote)} · ` : ''}当前按 100% 吊牌价直划演示 · 本地预览未改动线上店铺`
      : `${info.stockNote ? `库存提醒：${esc(info.stockNote)} · ` : ''}12月31日—1月5日纯正价态 · 零 Soldes 字样`;

    const bodyHtml = isSoldes
      ? `
        <section class="amb-intro-banner amb-intro-banner--soldes" lang="fr">
          <div>
            <div class="amb-eyebrow amb-eyebrow--soldes">Soldes d’hiver · Du 6 janv. au 9 fév.</div>
            <h2>Jusqu’à −60 % sur nos créations</h2>
            <p>Profitez de nos offres d’hiver sur une sélection de pièces en argent 925, jade naturel et perles de culture — remise appliquée automatiquement au panier.</p>
          </div>
          <div class="amb-trust-pills">
            <span>Remise automatique</span>
            <span>Expédié de Paris · 24–48h</span>
            <span>Livraison offerte dès 89 €</span>
          </div>
        </section>

        <section class="amb-band amb-band--white" id="amb-soldes-shop" lang="fr">
          <div class="amb-section-head">
            <div>
              <div class="amb-eyebrow amb-eyebrow--soldes">Sélection Soldes d’hiver</div>
              <h2>Nos offres par remise</h2>
            </div>
            <span>点选折扣档位即时切换 · 按折扣力度降序排布</span>
          </div>
          <div class="amb-tier-bar">
            <div class="amb-tier-tabs" role="group" aria-label="Filtrer par remise">
              ${tierTabs
                .map(
                  ([key, label, cnt, title]) =>
                    `<button type="button" data-soldes-tier="${key}" aria-pressed="${soldesTier === key}" title="${esc(title)}">${esc(label)} <span class="cnt">(${cnt})</span></button>`
                )
                .join('')}
            </div>
            <span class="amb-tier-meta">${esc(tierMetaText)}</span>
          </div>
          <div class="amb-grid-4">
            ${visibleItems.map(({ p }) => cardHtml(p.sku, true)).join('')}
          </div>
          ${
            showMoreBtn
              ? `<div class="amb-more-wrap">
                  <button type="button" class="amb-more-btn" data-amb-toggle-more>
                    ${expanded ? 'Réduire la sélection' : `Voir les ${activeItems.length} pièces`}
                  </button>
                </div>`
              : ''
          }
        </section>

        <section class="amb-band amb-band--ivory amb-band--bordered" lang="fr">
          <div class="amb-section-head">
            <div>
              <div class="amb-eyebrow">Plein tarif · Nos signatures</div>
              <h2>Nos incontournables</h2>
            </div>
            <span>9 款经典核心款保持正价 · 零促销角标</span>
          </div>
          <div class="amb-grid-4">
            ${A1_ICONS.map((s) => cardHtml(s, false)).join('')}
          </div>
        </section>

        <section class="amb-band amb-band--white amb-band--bordered" lang="zh-CN">
          <div class="amb-section-head">
            <div>
              <div class="amb-eyebrow">PDP & Email · 转化闭环配套</div>
              <h2>商详页实付提示与弃购挽回邮件实景</h2>
            </div>
            <span>商详页与商品卡片统一划线原价、酒红现价与折扣标</span>
          </div>
          <div class="amb-split-2">
            <div class="amb-mockup" lang="fr">
              <div class="amb-mockup-label" lang="zh-CN">商详页购买区示意（以 B1 款 N16 为例）</div>
              <div class="amb-pdp">
                <div class="amb-pdp-media">
                  <img src="${esc(n16?.images?.[0] || 'products/10.webp')}" alt="${esc(n16?.name || 'Reflet Doré')}">
                  <span class="amb-card-sale-badge">SOLDES</span>
                </div>
                <div>
                  <h3>${esc(n16?.name || 'Reflet Doré')}</h3>
                  <div class="amb-pdp-mat">${esc(n16?.material || 'Argent 925 doré, Perles de culture')}</div>
                  <div class="amb-price-line amb-price-line--pdp">
                    <s class="amb-price-orig">${eur(n16Meta.origPrice ?? n16?.price ?? 129)}</s>
                    <strong class="amb-price-sale">${eur(n16Meta.soldesPrice)}</strong>
                    <span class="amb-discount-chip amb-discount-chip--max">−60 %</span>
                  </div>
                  <div class="amb-pdp-box amb-pdp-box--soldes">
                    <strong>Remise de −60 % appliquée automatiquement au panier</strong><br>
                    Livraison offerte dès 89 € en France
                  </div>
                  <div class="amb-pdp-cta">Ajouter au panier</div>
                  <div class="amb-pdp-meta">Expédition sous 24–48h depuis Paris · Retours faciles sous 14 jours · Si vous ajoutez une création plein tarif avec un code créateur (−15 %), la meilleure remise s’applique par pièce.</div>
                </div>
              </div>
            </div>
            <div class="amb-mockup">
              <div class="amb-mockup-label">弃购挽回邮件示意（1月6日开闸同步切词）</div>
              <div class="amb-email-shell" lang="fr">
                <div class="amb-email-head">
                  <div><strong>Objet :</strong> Presque là ! Terminez votre commande chez Lian Bijoux Paris</div>
                  <div><strong>Aperçu :</strong> Jusqu’à −60 % sur notre sélection d’hiver · Remise automatique au panier.</div>
                </div>
                <div class="amb-email-body">
                  <img src="lian.svg" alt="LIÁN Bijoux Paris">
                  <h4>Votre panier est prêt…</h4>
                  <p>Pendant les Soldes d’hiver (jusqu’au 9 février), profitez de remises allant jusqu’à −60 % appliquées automatiquement au panier — aucun code à saisir.</p>
                  <p>Expédition depuis Paris sous 24 à 48h ouvrées · Livraison offerte dès 89 € en France.</p>
                  <span class="amb-email-btn">Continuer le paiement</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      `
      : `
        <section class="amb-intro-banner" lang="fr">
          <div>
            <div class="amb-eyebrow">Bonne année 2027 · Paris</div>
            <h2>Une nouvelle année en lumière</h2>
            <p>L’âme de la Chine, le souffle de Paris. Argent 925, jade naturel et perles de culture d’eau douce — une sélection intemporelle pour commencer l’année avec douceur.</p>
          </div>
          <div class="amb-trust-pills">
            <span>Argent 925 & jade naturel</span>
            <span>Expédié de Paris · 24–48h</span>
            <span>Livraison offerte dès 89 €</span>
          </div>
        </section>

        <section class="amb-band amb-band--white" lang="fr">
          <div class="amb-section-head">
            <div>
              <div class="amb-eyebrow">Sélection permanente · Plein tarif</div>
              <h2>Nos incontournables</h2>
            </div>
            <span>纯正价质感橱窗 · 无任何促销字样或角标</span>
          </div>
          <div class="amb-grid-4">
            ${NY_BESTSELLERS.map((s) => cardHtml(s, false)).join('')}
          </div>
        </section>

        <section class="amb-band amb-band--ivory amb-band--bordered" lang="fr">
          <div class="amb-section-head">
            <div>
              <div class="amb-eyebrow">Lookbook & collections</div>
              <h2>Trois univers signatures</h2>
            </div>
            <span>三大系列视觉承接 1 月 2 日起新一批达人挑款</span>
          </div>
          <div class="amb-grid-3">
            ${collectionCard('R15', 'Nouvelle Élégance Chinoise', 'Lignes orientales épurées, jade naturel & argent 925.')}
            ${collectionCard('R12', 'Floraison Éternelle', 'Motifs floraux sculptés, pensés pour la lumière d’hiver.')}
            ${collectionCard('N9+N14', 'Éclat de Perle', 'Perles lumineuses et finitions dorées au quotidien.')}
          </div>
        </section>
      `;

    root.innerHTML = `
      <div class="amb-bar">
        <div class="amb-seg" role="group" aria-label="切换时期氛围">
          <button type="button" data-amb-mode="soldes" aria-pressed="${isSoldes}">冬促氛围（1月6日起）</button>
          <button type="button" data-amb-mode="nouvel-an" aria-pressed="${!isSoldes}">元旦正价（12月31—1月5日）</button>
        </div>
        <div class="amb-seg" role="group" aria-label="切换预览设备">
          <button type="button" data-amb-dev="pc" aria-pressed="${device === 'pc'}">电脑</button>
          <button type="button" data-amb-dev="m" aria-pressed="${device === 'm'}">手机</button>
        </div>
      </div>

      <div class="amb-stage">
        <div class="amb-banner-picker" aria-label="切换首页 Banner">
          <div class="amb-picker-head">
            <div class="amb-picker-title">
              <strong>切换首页 Banner（共 ${banners.length} 套）</strong>
              ${info.stockBadge ? `<span class="stock-chip ${esc(info.stockLevel || 'ok')}">${esc(info.stockBadge)}</span>` : ''}
            </div>
            <div class="amb-picker-acts">
              <button type="button" class="amb-pick-choose${info.isSelected ? ' is-selected' : ''}" data-amb-choose aria-pressed="${info.isSelected}">
                <svg aria-hidden="true"><use href="#tick"/></svg><span>${info.isSelected ? '已选定此 Banner' : '选定此 Banner'}</span>
              </button>
              <button type="button" class="amb-pick-edit" data-amb-edit>微调文案</button>
              <button type="button" class="amb-pick-toggle" data-toggle-style aria-expanded="${stylePanelOpen}">排版与配色 ${stylePanelOpen ? '▾' : '▸'}</button>
            </div>
          </div>
          <div class="amb-picker-list" data-count="${banners.length}" role="group" aria-label="${isSoldes ? '冬促' : '元旦'} Banner 列表">
            ${banners
              .map(
                (b) => `
              <button type="button" class="amb-banner-opt" data-amb-banner="${b.idx}" aria-current="${b.isActive}">
                <span class="amb-banner-thumb">
                  <img src="${esc(b.thumb)}" alt="${esc(b.label)}">
                  ${b.isSelected ? '<span class="amb-banner-marked" aria-label="已选定"><svg aria-hidden="true"><use href="#tick"/></svg></span>' : ''}
                </span>
                <span class="amb-banner-meta">
                  <b>${esc(b.letter)} · ${esc(b.title)}</b>
                  <small>${esc(b.sku)}${b.stockBadge ? ' · ' + esc(b.stockBadge) : ''}</small>
                </span>
              </button>`
              )
              .join('')}
          </div>
          <div class="amb-customizer"${stylePanelOpen ? '' : ' hidden'}>
            <div class="amb-ctrl-group amb-ctrl-pos">
              <div class="amb-ctrl-label"><span>文案排版</span><b data-pos-readout>${esc(POS_LABEL[hs.pos] || '左中')}</b></div>
              <div class="amb-pos-row">
                <div class="amb-pos-grid" role="group" aria-label="Banner 文案九宫格位置">
                  ${POSITIONS.map(
                    ([k, lbl]) =>
                      `<button type="button" data-hero-pos="${k}" aria-label="${esc(lbl)}" title="${esc(lbl)}" aria-pressed="${hs.pos === k}"></button>`
                  ).join('')}
                </div>
                <button type="button" class="amb-scrim-btn" data-hero-scrim aria-pressed="${!!hs.scrim}">柔和衬底</button>
              </div>
            </div>
            <div class="amb-ctrl-group">
              <div class="amb-ctrl-label"><span>Banner 字色</span><code data-color-readout="text">${hs.textColor === 'auto' ? '自动' : esc(hs.textColor.toUpperCase())}</code></div>
              <div class="amb-swatches">
                ${TEXT_SWATCHES.map(
                  ([val, lbl, bg]) =>
                    `<button type="button" class="amb-swatch" data-hero-color="${val}" title="${esc(lbl)}" aria-label="字色：${esc(lbl)}" style="background:${bg || val}" aria-pressed="${String(hs.textColor).toLowerCase() === val.toLowerCase()}"></button>`
                ).join('')}
                <label class="amb-color-pick" title="自定义字体颜色"><input type="color" data-color-input="text" aria-label="自定义 Banner 字体颜色" value="${/^#[0-9a-f]{6}$/i.test(effColor) ? effColor : '#ffffff'}"></label>
              </div>
            </div>
            <div class="amb-ctrl-group">
              <div class="amb-ctrl-label"><span>整站背景色</span><code data-color-readout="bg">${design.bgColor === 'default' ? '默认' : esc(design.bgColor.toUpperCase())}</code></div>
              <div class="amb-swatches">
                ${BG_SWATCHES.map(
                  ([val, lbl, bg]) =>
                    `<button type="button" class="amb-swatch" data-bg-color="${val}" title="${esc(lbl)}" aria-label="背景色：${esc(lbl)}" style="background:${bg || val}" aria-pressed="${String(design.bgColor).toLowerCase() === val.toLowerCase()}"></button>`
                ).join('')}
                <label class="amb-color-pick" title="自定义整站背景色"><input type="color" data-color-input="bg" aria-label="自定义整站背景色" value="${design.bgColor === 'default' ? '#f9f5f2' : esc(design.bgColor)}"></label>
              </div>
            </div>
            <div class="amb-ctrl-group${isSoldes ? '' : ' is-muted'}">
              <div class="amb-ctrl-label"><span>促销氛围色${isSoldes ? '' : '（切冬促可见）'}</span><code data-color-readout="promo">${esc((design.promoColor || '#8b2635').toUpperCase())}</code></div>
              <div class="amb-swatches">
                ${PROMO_SWATCHES.map(
                  ([val, lbl]) =>
                    `<button type="button" class="amb-swatch" data-promo-color="${val}" title="${esc(lbl)}" aria-label="促销色：${esc(lbl)}" style="background:${val}" aria-pressed="${String(design.promoColor).toLowerCase() === val.toLowerCase()}"></button>`
                ).join('')}
                <label class="amb-color-pick" title="自定义促销氛围色"><input type="color" data-color-input="promo" aria-label="自定义促销氛围色" value="${esc(design.promoColor || '#8b2635')}"></label>
                <button type="button" class="amb-reset-btn" data-reset-design>恢复默认</button>
              </div>
            </div>
          </div>
          <div class="amb-picker-foot">${pickerFoot}</div>
        </div>

        <div class="amb-frame ${device === 'm' ? 'mobile' : ''}">
          <div class="amb-delivery" lang="fr"><span><span class="star">✦</span>${esc(deliveryText)}</span></div>
          <header class="amb-header" lang="fr">
            <div class="amb-mobile-left">
              <svg aria-hidden="true"><use href="#menu"/></svg>
              <svg aria-hidden="true"><use href="#search"/></svg>
            </div>
            <div class="amb-logo"><img src="lian.svg" alt="LIÁN Bijoux Paris"></div>
            <nav class="amb-nav" aria-label="Boutique">
              <span>Nouveautés</span>
              <span>Best-sellers</span>
              <span>Bijoux</span>
              <span>Collections</span>
              ${isSoldes ? '<span class="amb-nav-soldes">Soldes d’hiver</span>' : '<span>La Maison</span>'}
            </nav>
            <div class="amb-icons">
              <span class="amb-icons-search"><svg aria-hidden="true"><use href="#search"/></svg></span>
              <svg aria-hidden="true"><use href="#account"/></svg>
              <svg aria-hidden="true"><use href="#bag"/></svg>
            </div>
          </header>

          <section class="amb-hero" data-photo="${info.photoId}" lang="fr">
            <img class="amb-hero-img" src="${esc(imgPath)}" alt="${esc(info.headline)}">
            <button type="button" class="amb-hero-nav amb-hero-prev" data-amb-step="-1" aria-label="上一套 Banner"><svg aria-hidden="true"><use href="#prev"/></svg></button>
            <button type="button" class="amb-hero-nav amb-hero-next" data-amb-step="1" aria-label="下一套 Banner"><svg aria-hidden="true"><use href="#next"/></svg></button>
            <div class="amb-hero-copy">
              ${info.tag ? `<div class="amb-hero-tag">${esc(info.tag)}</div>` : ''}
              <h1 class="amb-hero-h">${esc(info.headline)}</h1>
              ${info.sub ? `<p class="amb-hero-sub">${esc(info.sub)}</p>` : ''}
              ${isSoldes && info.deal ? `<p class="amb-hero-deal">${esc(info.deal)}</p>` : ''}
              <div class="amb-hero-ctas">
                <span class="amb-btn-primary">Découvrir les best-sellers</span>
                <span class="amb-btn-secondary">${isSoldes ? 'Voir les Soldes d’hiver' : 'Découvrir la maison'}</span>
              </div>
            </div>
            <div class="amb-hero-dots" role="group" aria-label="Banner 页码">
              ${banners
                .map(
                  (b) =>
                    `<button type="button" data-amb-banner="${b.idx}" aria-label="切换到 ${esc(b.label)}" aria-current="${b.isActive}"></button>`
                )
                .join('')}
            </div>
          </section>

          ${bodyHtml}

          <footer class="amb-footer" lang="fr">
            <img src="lian.svg" alt="LIÁN Bijoux Paris">
            <div>LIÁN Bijoux Paris · 18 Rue Raymond Aron, 75013 Paris · Expédié sous 24–48h · Retours 14 jours</div>
          </footer>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-amb-mode]').forEach((b) => {
      b.onclick = () => {
        mode = b.dataset.ambMode;
        render();
      };
    });
    root.querySelectorAll('[data-amb-dev]').forEach((b) => {
      b.onclick = () => {
        manualDev = true;
        device = b.dataset.ambDev;
        render();
      };
    });
    root.querySelectorAll('[data-soldes-tier]').forEach((b) => {
      b.onclick = () => {
        soldesTier = b.dataset.soldesTier;
        expanded = false;
        render();
      };
    });
    const moreBtn = root.querySelector('[data-amb-toggle-more]');
    if (moreBtn) {
      moreBtn.onclick = () => {
        const wasExpanded = expanded;
        expanded = !expanded;
        render();
        if (wasExpanded) {
          root.querySelector('#amb-soldes-shop')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      };
    }
    root.querySelectorAll('[data-amb-banner]').forEach((b) => {
      b.onclick = () => {
        api.setBannerPos(bannerKey, Number(b.dataset.ambBanner));
        render();
      };
    });
    root.querySelectorAll('[data-amb-step]').forEach((b) => {
      b.onclick = () => {
        api.setBannerPos(bannerKey, info.idx + Number(b.dataset.ambStep));
        render();
      };
    });
    const chooseBtn = root.querySelector('[data-amb-choose]');
    if (chooseBtn) {
      chooseBtn.onclick = () => {
        api.toggleSelectBanner(bannerKey, info.idx);
        render();
      };
    }
    const editBtn = root.querySelector('[data-amb-edit]');
    if (editBtn) {
      editBtn.onclick = () => api.openEditorFor(bannerKey, info.idx);
    }
    const toggleStyleBtn = root.querySelector('[data-toggle-style]');
    if (toggleStyleBtn) {
      toggleStyleBtn.onclick = () => {
        stylePanelOpen = !stylePanelOpen;
        const panel = root.querySelector('.amb-customizer');
        if (panel) panel.hidden = !stylePanelOpen;
        toggleStyleBtn.setAttribute('aria-expanded', String(stylePanelOpen));
        toggleStyleBtn.textContent = `排版与配色 ${stylePanelOpen ? '▾' : '▸'}`;
      };
    }
    root.querySelectorAll('[data-hero-pos]').forEach((btn) => {
      btn.onclick = () => {
        api.setHeroStyle(bannerKey, info.idx, { pos: btn.dataset.heroPos });
        applyLiveStyles(root, info, bannerKey);
      };
    });
    const scrimBtn = root.querySelector('[data-hero-scrim]');
    if (scrimBtn) {
      scrimBtn.onclick = () => {
        const cur = api.getHeroStyle(bannerKey, info.idx);
        api.setHeroStyle(bannerKey, info.idx, { scrim: !cur.scrim });
        applyLiveStyles(root, info, bannerKey);
      };
    }
    root.querySelectorAll('[data-hero-color]').forEach((btn) => {
      btn.onclick = () => {
        api.setHeroStyle(bannerKey, info.idx, { textColor: btn.dataset.heroColor });
        applyLiveStyles(root, info, bannerKey);
      };
    });
    root.querySelectorAll('[data-bg-color]').forEach((btn) => {
      btn.onclick = () => {
        api.setDesign({ bgColor: btn.dataset.bgColor });
        applyLiveStyles(root, info, bannerKey);
      };
    });
    root.querySelectorAll('[data-promo-color]').forEach((btn) => {
      btn.onclick = () => {
        api.setDesign({ promoColor: btn.dataset.promoColor });
        applyLiveStyles(root, info, bannerKey);
      };
    });
    const textInput = root.querySelector('[data-color-input="text"]');
    if (textInput) {
      textInput.oninput = () => {
        api.setHeroStyle(bannerKey, info.idx, { textColor: textInput.value });
        applyLiveStyles(root, info, bannerKey);
      };
    }
    const bgInput = root.querySelector('[data-color-input="bg"]');
    if (bgInput) {
      bgInput.oninput = () => {
        api.setDesign({ bgColor: bgInput.value });
        applyLiveStyles(root, info, bannerKey);
      };
    }
    const promoInput = root.querySelector('[data-color-input="promo"]');
    if (promoInput) {
      promoInput.oninput = () => {
        api.setDesign({ promoColor: promoInput.value });
        applyLiveStyles(root, info, bannerKey);
      };
    }
    const resetDesignBtn = root.querySelector('[data-reset-design]');
    if (resetDesignBtn) {
      resetDesignBtn.onclick = () => {
        api.resetDesign(bannerKey, info.idx);
        render();
      };
    }

    applyLiveStyles(root, info, bannerKey);
  }

  window.renderAmbiance = render;
})();
