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

  let mode = 'soldes'; // 'soldes' | 'nouvel-an'
  let soldesTier = 'all'; // 'all' | 'B1' | 'B2' | 'A2C'
  let expanded = false;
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

  function render() {
    const root = document.getElementById('ambiance');
    if (!root || !window.CATALOG || !window.JANVIER_STATE) return;

    const api = window.JANVIER_STATE;
    const isSoldes = mode === 'soldes';
    const bannerKey = isSoldes ? 'soldes' : 'nouvel-an';
    const info = api.getActiveBanner(bannerKey);
    const banners = api.getBanners(bannerKey);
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
  }

  window.renderAmbiance = render;
})();
