(() => {
  'use strict';

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = (v) => Number(v).toFixed(2).replace('.', ',') + ' €';

  const B1_B2_FEATURED = ['B12', 'N16', 'B14', 'N11', 'B13', 'E36', 'N15', 'E41'];
  const A1_ICONS = ['N9+N14', 'R15', 'R12', 'E16'];
  const A2C_SOFT = ['R20', 'R4', 'E17', 'R11'];
  const NY_BESTSELLERS = ['N9+N14', 'R15', 'R25+R26', 'E16', 'R12', 'R6-SV+R6-GD', 'R7-SV+R7-GD', 'R9-SV+R9-GD'];

  let mode = 'soldes'; // 'soldes' | 'nouvel-an'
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

  function cardHtml(sku, showSoldes) {
    const p = getProd(sku);
    const meta = window.SOLDES_META?.[sku] || {};
    if (!p) return '';
    const img = p.images?.[0] || '';
    const isB = meta.pool === 'B1' || meta.pool === 'B2';
    const ref30 = showSoldes && isB && meta.origPrice
      ? `<div class="amb-card-ref30">Prix réf. 30 j : ${eur(meta.origPrice * 0.85)}</div>`
      : '';
    const pill = showSoldes && meta.badgeFr
      ? `<span class="amb-pill ${isB ? 'amb-pill--soldes' : 'amb-pill--doux'}">${esc(meta.badgeFr)}</span>`
      : '';
    const tag = showSoldes && isB
      ? `<span class="amb-card-tag">Archives</span>`
      : meta.soldOut
      ? `<span class="amb-card-tag amb-card-tag--warn">Épuisé</span>`
      : '';
    return `
      <article class="amb-card">
        <div class="amb-card-media">
          <img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy" width="600" height="750">
          ${tag}
        </div>
        <div class="amb-card-info">
          <div class="amb-card-title">${esc(p.name)}</div>
          <div class="amb-card-mat">${esc(p.material)}</div>
          <div class="amb-card-price">${eur(p.price)}</div>
          ${ref30}
          ${pill}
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
    const imgPath = `assets/${info.photoId}${device === 'm' ? '-m' : '-pc'}.webp`;

    const deliveryText = isSoldes
      ? 'Soldes d’hiver · Sélection d’archives à prix doux · Remise automatique au panier'
      : 'Bonne année 2027 · Expédié depuis Paris (24–48h) · Livraison offerte dès 89 €';

    const n16 = getProd('N16');
    const n16Meta = window.SOLDES_META?.['N16'] || { soldesPrice: 51.6 };

    const noteLine = isSoldes
      ? `当前套用：<strong>冬促 ${esc(info.label)}</strong>（${esc(info.sku)}）· 显式标注近 30 天最低参考价（圣诞 85 折），无划掉 100% 吊牌价；精选款配墨绿实付一口价角标，经典正价款零促销标。`
      : `当前套用：<strong>元旦 ${esc(info.label)}</strong>（${esc(info.sku)}）· 12 月 31 日—1 月 5 日纯正价新年祝福态，全站零 Soldes 字样，平稳承接元旦及节后浏览。`;

    const bodyHtml = isSoldes
      ? `
        <section class="amb-intro-banner" lang="fr">
          <div>
            <div class="amb-eyebrow">Soldes d’hiver · Du 6 janv. au 9 fév.</div>
            <h2>Sélection d’archives à prix doux</h2>
            <p>Des pièces de nos collections permanentes et d’archives, avec une remise appliquée automatiquement au panier — sans code à saisir. <em>Prix de référence des 30 derniers jours : −15 % sur le prix initial (offre de Noël terminée le 25 déc.).</em></p>
          </div>
          <div class="amb-trust-pills">
            <span>Expédié de Paris · 24–48h</span>
            <span>Livraison offerte dès 89 €</span>
            <span>Retours 14 jours</span>
          </div>
        </section>

        <section class="amb-band amb-band--white" lang="fr">
          <div class="amb-section-head">
            <div>
              <div class="amb-eyebrow">Pièces d’archives · 47,40 € – 65,40 € au panier</div>
              <h2>Nos pièces phares des Soldes</h2>
            </div>
            <span>精选 47,40 € – 65,40 € 核心款置顶展示</span>
          </div>
          <div class="amb-grid-4">
            ${B1_B2_FEATURED.map((s) => cardHtml(s, true)).join('')}
          </div>
        </section>

        <section class="amb-band amb-band--ivory amb-band--bordered" lang="fr">
          <div class="amb-section-head">
            <div>
              <div class="amb-eyebrow">Plein tarif · Nos signatures</div>
              <h2>Nos incontournables</h2>
            </div>
            <span>9 款经典核心款保持正价 · 不挂促销角标</span>
          </div>
          <div class="amb-grid-4">
            ${A1_ICONS.map((s) => cardHtml(s, false)).join('')}
          </div>
        </section>

        <section class="amb-band amb-band--white amb-band--bordered" lang="fr">
          <div class="amb-section-head">
            <div>
              <div class="amb-eyebrow">Offre d’hiver · Prix doux</div>
              <h2>Sélection du quotidien (−20 % au panier)</h2>
            </div>
            <span>日常配饰轻礼遇 · 无划线克制呈现</span>
          </div>
          <div class="amb-grid-4">
            ${A2C_SOFT.map((s) => cardHtml(s, true)).join('')}
          </div>
        </section>

        <section class="amb-band amb-band--ivory amb-band--bordered" lang="zh-CN">
          <div class="amb-section-head">
            <div>
              <div class="amb-eyebrow">PDP & Email · 转化闭环配套</div>
              <h2>商详页实付提示与弃购挽回邮件实景</h2>
            </div>
            <span>补齐自动商品折在商品页不变价的转化短板</span>
          </div>
          <div class="amb-split-2">
            <div class="amb-mockup" lang="fr">
              <div class="amb-mockup-label" lang="zh-CN">商详页购买区示意（以 B1 款 N16 为例）</div>
              <div class="amb-pdp">
                <img src="${esc(n16?.images?.[0] || 'products/10.webp')}" alt="${esc(n16?.name || 'Reflet Doré')}">
                <div>
                  <h3>${esc(n16?.name || 'Reflet Doré')}</h3>
                  <div class="amb-pdp-mat">${esc(n16?.material || 'Argent 925 doré, Perles de culture')}</div>
                  <div class="amb-pdp-price">${eur(n16?.price || 129)} <span class="amb-card-ref30">· Prix réf. 30 j : ${eur((n16?.price || 129) * 0.85)}</span></div>
                  <div class="amb-pdp-box">
                    <strong>Prix Soldes : ${eur(n16Meta.soldesPrice)} au panier</strong><br>
                    Remise appliquée automatiquement · Livraison offerte dès 89 € en France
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
                  <div><strong>Aperçu :</strong> Vos créations LIÁN vous attendent · Remise d’hiver automatique au panier.</div>
                </div>
                <div class="amb-email-body">
                  <img src="lian.svg" alt="LIÁN Bijoux Paris">
                  <h4>Votre panier est prêt…</h4>
                  <p>Pendant les Soldes d’hiver (jusqu’au 9 février), votre remise s’applique automatiquement sur les pièces concernées — aucun code à saisir.</p>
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
          <button type="button" data-amb-mode="soldes" aria-pressed="${isSoldes}">冬促克制四件套（1月6日 08:00 起）</button>
          <button type="button" data-amb-mode="nouvel-an" aria-pressed="${!isSoldes}">元旦纯正价版（12/31–01/05）</button>
        </div>
        <div class="amb-seg" role="group" aria-label="切换预览设备">
          <button type="button" data-amb-dev="pc" aria-pressed="${device === 'pc'}">电脑</button>
          <button type="button" data-amb-dev="m" aria-pressed="${device === 'm'}">手机</button>
        </div>
        <div class="amb-meta">
          <span>Banner：${esc(info.label)}</span>
          <button type="button" data-jump-banner="${bannerKey}">去更换</button>
        </div>
      </div>

      <div class="amb-stage">
        <div class="amb-note">
          <span>${noteLine}</span>
          <span>本地演示预览 · 未改动线上店铺</span>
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
    const jumpBtn = root.querySelector('[data-jump-banner]');
    if (jumpBtn) {
      jumpBtn.onclick = () => api.navigate(jumpBtn.dataset.jumpBanner);
    }
  }

  window.renderAmbiance = render;
})();
