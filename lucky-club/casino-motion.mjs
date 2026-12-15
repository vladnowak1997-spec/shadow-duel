import { getWinTier, getWinCoinCount, getCellRevealDelay, getWinningPaths } from './casino-motion-core.mjs';

if (typeof window !== 'undefined') window.LuckyClubCasinoMotionCore = Object.freeze({ getWinningPaths });

function initializeCasinoMotion() {
  if (document.documentElement.dataset.luckyMotionReady === '1') return;
  document.documentElement.dataset.luckyMotionReady = '1';

  const reducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const machineCard = document.querySelector('.machine-card');
  const reelFrame = document.querySelector('#reel-frame');
  const stage = document.querySelector('#machine-stage');
  const balance = document.querySelector('#balance');
  let comboTimer = null;

  const style = document.createElement('style');
  style.textContent = [
    '.machine-card{position:relative;transition:border-color .32s ease,box-shadow .32s ease}',
    '.machine-tab{position:relative;isolation:isolate;overflow:hidden;transform:translateZ(0);transition:transform .22s cubic-bezier(.2,.7,.25,1),border-color .22s ease,background .22s ease,box-shadow .22s ease}',
    '.machine-tab>*{position:relative;z-index:1}',
    '.machine-tab::after{content:"";position:absolute;z-index:0;top:-70%;left:-75%;width:48%;height:240%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.11),transparent);transform:rotate(22deg);transition:left .58s ease;pointer-events:none}',
    '.machine-tab:hover:not(:disabled){transform:translateY(-3px);box-shadow:0 10px 24px rgba(8,6,20,.22),inset 0 0 18px rgba(154,123,255,.09)}',
    '.machine-tab:hover:not(:disabled)::after{left:135%}',
    '.machine-tab.active{box-shadow:inset 0 0 22px rgba(154,123,255,.1),0 5px 18px rgba(111,80,203,.12)}',
    '.machine-tab.active .machine-tab-icon{animation:casinoIconFloat 3.8s ease-in-out infinite}',
    '.machine-tab:hover .machine-tab-icon{transform:translateY(-2px) scale(1.08);filter:drop-shadow(0 0 7px rgba(190,160,255,.45))}',
    '.machine-tab-icon{transition:transform .22s ease,filter .22s ease}',
    '.machine-card.motion-spinning{border-color:rgba(174,145,255,.38);box-shadow:0 18px 55px rgba(0,0,0,.2),0 0 34px rgba(137,103,255,.1),inset 0 1px rgba(255,255,255,.03)}',
    '.machine-card.motion-spinning .machine-heading h2{ text-shadow:0 0 15px rgba(177,153,255,.25)}',
    '.reel-frame{position:relative}',
    '.machine-card.motion-spinning .reel-frame::after{content:"";position:absolute;z-index:4;top:-20%;bottom:-20%;left:-65%;width:28%;background:linear-gradient(90deg,transparent,rgba(203,183,255,.13),transparent);transform:skewX(-14deg);pointer-events:none;animation:casinoReelShine 1.05s ease-in-out infinite}',
    '.slot-board .slot-cell.motion-reveal{animation:casinoStopReveal .48s cubic-bezier(.16,.75,.25,1) both;animation-delay:var(--motion-reveal-delay,0ms)}',
    '.slot-board .slot-cell.is-winning.motion-reveal{animation:casinoWinReveal .72s cubic-bezier(.16,.75,.25,1) both;animation-delay:var(--motion-reveal-delay,0ms)}',
    '.slot-board .slot-cell.is-winning{border-color:rgba(255,218,139,.96);box-shadow:inset 0 0 0 2px rgba(255,214,125,.4),0 0 23px rgba(255,203,100,.3)}',
    '.result-message.win.motion-result-burst{animation:casinoResultBurst .62s cubic-bezier(.2,.75,.25,1) both;text-shadow:0 0 14px rgba(255,211,123,.3)}',
    '.balance-card.motion-credit-pulse{animation:casinoBalancePulse .85s ease-out}',
    '.balance-card.motion-credit-pulse strong{color:#111111!important;text-shadow:0 0 8px rgba(17,17,17,.12)}',
    '.spin-button{overflow:hidden}',
    '.spin-button::after{content:"";position:absolute;top:-40%;left:-80%;width:42%;height:180%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.24),transparent);transform:skewX(-18deg);pointer-events:none}',
    '.spin-button:hover:not(:disabled)::after{animation:casinoButtonShine .62s ease-out}',
    '.playing-card.motion-deal-card{animation:casinoCardDeal .42s cubic-bezier(.16,.8,.25,1) both;animation-delay:var(--motion-card-delay,0ms)}',
    '.roulette-wheel-wrap.is-spinning{filter:drop-shadow(0 0 15px rgba(230,186,103,.32))}',
    '.roulette-wheel-wrap.is-spinning::after{content:"";position:absolute;inset:-7px;border:1px dashed rgba(236,199,124,.65);border-radius:50%;pointer-events:none;animation:casinoWheelAura 2.2s linear infinite}',
    '.roulette-wheel-wrap.has-result .roulette-wheel-center strong{animation:casinoRouletteResult .58s cubic-bezier(.16,.8,.25,1) both}',
    '.motion-ambient-layer{position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none}',
    '.motion-ambient-layer span{position:absolute;width:3px;height:3px;border-radius:50%;background:#d2bdff;opacity:0;box-shadow:0 0 9px 2px rgba(174,143,255,.45);animation:casinoAmbientParticle var(--motion-duration,12s) ease-in-out var(--motion-delay,0s) infinite}',
    '.motion-flying-coin{position:fixed;z-index:13000;width:22px;height:22px;display:grid;place-items:center;border:1px solid #fff0be;border-radius:50%;color:#694513;background:radial-gradient(circle at 32% 28%,#fff5bd,#f1c66b 60%,#bf8436);box-shadow:0 2px 10px rgba(244,194,97,.4);font:900 9px Arial,sans-serif;pointer-events:none}',
    '.motion-win-spark{position:fixed;z-index:13001;width:7px;height:7px;border-radius:50%;background:#ffe3a2;box-shadow:0 0 12px 3px rgba(255,211,125,.6);pointer-events:none}',
    '.motion-win-banner{position:absolute;z-index:12;top:91px;left:50%;width:min(86%,440px);display:grid;justify-items:center;gap:5px;padding:15px 18px;border:1px solid rgba(255,221,157,.5);border-radius:14px;color:#fff5d8;background:linear-gradient(135deg,rgba(73,54,35,.96),rgba(35,29,47,.96));box-shadow:0 14px 36px rgba(0,0,0,.38),0 0 28px rgba(255,199,99,.19);text-align:center;transform:translateX(-50%);pointer-events:none;animation:casinoBannerEnter .46s cubic-bezier(.16,.8,.25,1) both}',
    '.motion-win-banner.tier-win{border-color:rgba(255,220,157,.4)}',
    '.motion-win-banner.tier-big{border-color:rgba(255,210,120,.72);box-shadow:0 14px 36px rgba(0,0,0,.38),0 0 34px rgba(255,196,87,.24)}',
    '.motion-win-banner.tier-mega{border-color:rgba(255,227,164,.92);background:linear-gradient(135deg,rgba(109,76,35,.98),rgba(48,34,65,.98));box-shadow:0 15px 44px rgba(0,0,0,.42),0 0 48px rgba(255,202,99,.34)}',
    '.motion-win-banner strong{color:#ffe3a6;font-size:clamp(17px,2.5vw,23px);font-weight:900;letter-spacing:.12em;text-shadow:0 0 17px rgba(255,213,132,.3)}',
    '.motion-win-banner span{color:#fff7e5;font:800 13px var(--mono);letter-spacing:.12em}',
    '.motion-win-banner small{color:#c9b996;font:8px var(--mono);letter-spacing:.16em}',
    '.win-line-overlay{position:absolute;inset:0;z-index:6;width:100%;height:100%;overflow:visible;pointer-events:none}',
    '.win-line-glow,.win-line-path{fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:var(--line-length);stroke-dashoffset:var(--line-length);animation:casinoWinLineDraw .78s cubic-bezier(.16,.8,.25,1) var(--win-line-delay,0ms) forwards}',
    '.win-line-glow{stroke:rgba(255,211,112,.94);stroke-width:14;filter:blur(5px);opacity:.85}',
    '.win-line-path{stroke:#ff263f;stroke-width:4.5;filter:drop-shadow(0 0 3px rgba(255,24,56,.95)) drop-shadow(0 0 8px rgba(255,193,72,.48));animation:casinoWinLineDraw .78s cubic-bezier(.16,.8,.25,1) var(--win-line-delay,0ms) forwards,casinoWinLinePulse 1s ease-in-out calc(var(--win-line-delay,0ms) + .78s) 3}',
    '.slot-board.has-winning-combo .slot-cell.is-winning.motion-reveal{animation:casinoWinReveal .72s cubic-bezier(.16,.75,.25,1) both,casinoCombinationFlash .88s ease-in-out calc(var(--motion-reveal-delay,0ms) + 650ms) 3}',
    '.motion-combo-particle{position:fixed;z-index:13002;width:10px;height:10px;border-radius:2px;background:var(--spark-color,#ffe19a);box-shadow:0 0 11px 3px var(--spark-glow,rgba(255,207,104,.55));clip-path:polygon(50% 0,63% 34%,100% 50%,63% 66%,50% 100%,37% 66%,0 50%,37% 34%);pointer-events:none;will-change:transform,opacity}',

    '@keyframes casinoIconFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}',
    '@keyframes casinoReelShine{0%{left:-65%;opacity:0}20%{opacity:1}100%{left:135%;opacity:0}}',
    '@keyframes casinoStopReveal{0%{opacity:.55;transform:translateY(-8px) scale(.96);filter:blur(1px)}70%{transform:translateY(2px) scale(1.025)}100%{opacity:1;transform:translateY(0) scale(1);filter:blur(0)}}',
    '@keyframes casinoWinReveal{0%{opacity:.55;transform:translateY(-9px) scale(.9);filter:brightness(1.3)}60%{transform:translateY(2px) scale(1.1);filter:brightness(1.18)}100%{opacity:1;transform:translateY(0) scale(1);filter:brightness(1)}}',
    '@keyframes casinoResultBurst{0%{opacity:.7;transform:scale(.97)}55%{opacity:1;transform:scale(1.025)}100%{opacity:1;transform:scale(1)}}',
    '@keyframes casinoBalancePulse{0%{transform:scale(1)}35%{transform:scale(1.055)}100%{transform:scale(1)}}',
    '@keyframes casinoButtonShine{0%{left:-80%;opacity:0}20%{opacity:1}100%{left:140%;opacity:0}}',
    '@keyframes casinoCardDeal{0%{opacity:0;transform:translateY(-22px) rotate(-7deg) scale(.92);filter:blur(1px)}70%{opacity:1;transform:translateY(3px) rotate(1deg) scale(1.02)}100%{opacity:1;transform:translateY(0) rotate(0) scale(1);filter:blur(0)}}',
    '@keyframes casinoWheelAura{to{transform:rotate(360deg)}}',
    '@keyframes casinoRouletteResult{0%{transform:scale(.55);opacity:.35}75%{transform:scale(1.18);opacity:1}100%{transform:scale(1)}}',
    '@keyframes casinoAmbientParticle{0%,100%{opacity:0;transform:translate3d(0,12px,0) scale(.6)}35%{opacity:.45}65%{opacity:.18;transform:translate3d(10px,-25px,0) scale(1)}}',
    '@keyframes casinoBannerEnter{0%{opacity:0;transform:translate(-50%,-12px) scale(.92)}70%{opacity:1;transform:translate(-50%,3px) scale(1.02)}100%{opacity:1;transform:translate(-50%,0) scale(1)}}',
    '@keyframes casinoWinLineDraw{to{stroke-dashoffset:0}}',
    '@keyframes casinoWinLinePulse{0%,100%{opacity:.86;stroke-width:4.5}50%{opacity:1;stroke-width:7}}',
    '@keyframes casinoCombinationFlash{0%,100%{filter:brightness(1);transform:scale(1)}45%{filter:brightness(1.85) saturate(1.35);transform:scale(1.1);box-shadow:inset 0 0 0 2px rgba(255,242,175,.85),0 0 26px rgba(255,192,70,.88),0 0 42px rgba(255,37,60,.38)}}',

    '@media(max-width:700px){.motion-win-banner{top:78px;width:90%;padding:12px 14px}.motion-win-banner strong{font-size:16px}}',
    '@media(prefers-reduced-motion:reduce){.machine-tab.active .machine-tab-icon,.motion-ambient-layer span,.roulette-wheel-wrap.is-spinning::after{animation:none!important}.machine-tab,.machine-tab-icon,.machine-card{transition:none!important}.motion-flying-coin,.motion-win-spark{display:none!important}.motion-win-banner{animation:none!important;opacity:1!important}}'
  ].join('\n');
  document.head.append(style);

  const ambient = document.createElement('div');
  ambient.className = 'motion-ambient-layer';
  ambient.setAttribute('aria-hidden', 'true');
  for (let index = 0; index < 16; index += 1) {
    const particle = document.createElement('span');
    particle.style.left = ((index * 37) % 97) + '%';
    particle.style.top = (12 + ((index * 53) % 82)) + '%';
    particle.style.setProperty('--motion-duration', (9 + (index % 5) * 2) + 's');
    particle.style.setProperty('--motion-delay', (-(index % 8) * 1.1) + 's');
    ambient.append(particle);
  }
  document.body.prepend(ambient);

  function formatCredits(value) {
    return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(Number(value) || 0);
  }

  function animatePayoutCounter(element, amount) {
    const target = Math.max(0, Number(amount) || 0);
    if (reducedMotion) {
      element.textContent = '+' + formatCredits(target) + ' CR';
      return;
    }
    const duration = 880;
    let startedAt = 0;
    function frame(timestamp) {
      if (!startedAt) startedAt = timestamp;
      const progress = Math.min(1, (timestamp - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = '+' + formatCredits(target * eased) + ' CR';
      if (progress < 1) window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  function findWinSource(machineId) {
    if (machineId === 'roulette') return document.querySelector('.roulette-wheel-center');
    if (machineId === 'blackjack') return document.querySelector('.player-hand .playing-card:last-child') || document.querySelector('.player-hand');
    return document.querySelector('.slot-cell.is-winning') || document.querySelector('.slot-board .slot-cell:last-child');
  }

  function animateCoins(source, count) {
    if (reducedMotion || !source || !balance) return;
    const from = source.getBoundingClientRect();
    const to = balance.getBoundingClientRect();
    const originX = from.left + from.width / 2;
    const originY = from.top + from.height / 2;
    const targetX = to.left + to.width / 2;
    const targetY = to.top + to.height / 2;

    for (let index = 0; index < count; index += 1) {
      const angle = (Math.PI * 2 * index) / count;
      const startX = originX + Math.cos(angle) * (8 + (index % 3) * 4);
      const startY = originY + Math.sin(angle) * (8 + (index % 3) * 4);
      const dx = targetX - startX;
      const dy = targetY - startY;
      const coin = document.createElement('span');
      coin.className = 'motion-flying-coin';
      coin.textContent = 'C';
      coin.setAttribute('aria-hidden', 'true');
      coin.style.left = (startX - 11) + 'px';
      coin.style.top = (startY - 11) + 'px';
      document.body.append(coin);

      const bendX = dx * .52 + Math.sin(angle) * 24;
      const bendY = dy * .52 - 44;
      try {
        const animation = coin.animate([
          { transform: 'translate3d(0,0,0) scale(.45) rotate(0deg)', opacity: 0 },
          { transform: 'translate3d(' + bendX + 'px,' + bendY + 'px,0) scale(1.08) rotate(180deg)', opacity: 1, offset: .44 },
          { transform: 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(.35) rotate(390deg)', opacity: .08 }
        ], { duration: 820 + index * 35, delay: index * 32, easing: 'cubic-bezier(.18,.72,.2,1)', fill: 'forwards' });
        animation.onfinish = () => coin.remove();
        animation.oncancel = () => coin.remove();
      } catch (error) {
        coin.remove();
      }
    }
  }

  function animateSparks(source, count) {
    if (reducedMotion || !source) return;
    const rect = source.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;
    const sparkCount = Math.min(14, 5 + count);
    for (let index = 0; index < sparkCount; index += 1) {
      const angle = (Math.PI * 2 * index) / sparkCount;
      const distance = 38 + (index % 4) * 17;
      const spark = document.createElement('span');
      spark.className = 'motion-win-spark';
      spark.style.left = originX + 'px';
      spark.style.top = originY + 'px';
      document.body.append(spark);
      try {
        const animation = spark.animate([
          { transform: 'translate(-50%,-50%) scale(.5)', opacity: .95 },
          { transform: 'translate(' + (Math.cos(angle) * distance) + 'px,' + (Math.sin(angle) * distance) + 'px) scale(0)', opacity: 0 }
        ], { duration: 520 + (index % 3) * 90, delay: index * 18, easing: 'ease-out', fill: 'forwards' });
        animation.onfinish = () => spark.remove();
        animation.oncancel = () => spark.remove();
      } catch (error) {
        spark.remove();
      }
    }
  }

  function animateCombinationBurst(cells, record) {
    if (!stage || !cells.length) return;
    stage.classList.add('has-winning-combo');
    if (comboTimer) window.clearTimeout(comboTimer);
    comboTimer = window.setTimeout(() => stage.classList.remove('has-winning-combo'), 2900);

    if (reducedMotion) return;
    const tier = record ? getWinTier(record.payout, record.bet, record.net) : 'none';
    const particleCount = tier === 'mega' ? 34 : (tier === 'big' ? 30 : Math.min(28, 16 + cells.length * 2));
    const palette = [
      ['#ffe6a1', 'rgba(255,211,112,.72)'],
      ['#ff4855', 'rgba(255,48,67,.68)'],
      ['#ffffff', 'rgba(255,255,255,.7)'],
      ['#4fe4f0', 'rgba(64,223,240,.65)'],
      ['#f7a43d', 'rgba(255,163,57,.7)']
    ];

    for (let index = 0; index < particleCount; index += 1) {
      const cell = cells[index % cells.length];
      const rect = cell.getBoundingClientRect();
      const originX = rect.left + rect.width / 2;
      const originY = rect.top + rect.height / 2;
      const angle = (index * 137.508) * Math.PI / 180;
      const distance = 42 + (index % 5) * 17 + Math.min(18, cells.length);
      const color = palette[index % palette.length];
      const particle = document.createElement('span');
      particle.className = 'motion-combo-particle';
      particle.style.left = originX + 'px';
      particle.style.top = originY + 'px';
      particle.style.setProperty('--spark-color', color[0]);
      particle.style.setProperty('--spark-glow', color[1]);
      particle.style.width = (7 + (index % 3) * 2) + 'px';
      particle.style.height = particle.style.width;
      document.body.append(particle);

      try {
        const animation = particle.animate([
          { transform: 'translate(-50%,-50%) scale(.35) rotate(0deg)', opacity: 0 },
          { transform: 'translate(' + (Math.cos(angle) * distance * .48) + 'px,' + (Math.sin(angle) * distance * .48) + 'px) scale(1.25) rotate(100deg)', opacity: 1, offset: .3 },
          { transform: 'translate(' + (Math.cos(angle) * distance) + 'px,' + (Math.sin(angle) * distance) + 'px) scale(.1) rotate(240deg)', opacity: 0 }
        ], {
          duration: 620 + (index % 5) * 65,
          delay: (index % 7) * 24,
          easing: 'cubic-bezier(.16,.72,.22,1)',
          fill: 'forwards'
        });
        animation.onfinish = () => particle.remove();
        animation.oncancel = () => particle.remove();
      } catch (error) {
        particle.remove();
      }
    }
  }

  function showWinBanner(record, tier) {
    if (!machineCard) return;
    machineCard.querySelectorAll('.motion-win-banner').forEach((item) => item.remove());
    const labels = {
      small: 'ВЫИГРЫШ',
      win: 'ХОРОШИЙ ВЫИГРЫШ',
      big: 'КРУПНЫЙ ВЫИГРЫШ',
      mega: 'МЕГА-ВЫИГРЫШ'
    };
    const banner = document.createElement('div');
    banner.className = 'motion-win-banner tier-' + tier;
    banner.setAttribute('aria-live', 'polite');

    const heading = document.createElement('strong');
    heading.textContent = labels[tier] || labels.small;
    const amount = document.createElement('span');
    amount.textContent = '+0 CR';
    const caption = document.createElement('small');
    caption.textContent = 'ЧИСТЫЙ ПРИРОСТ БАЛАНСА';

    banner.append(heading, amount, caption);
    machineCard.append(banner);
    animatePayoutCounter(amount, record.net);

    if (reducedMotion) {
      window.setTimeout(() => banner.remove(), 1500);
    } else {
      window.setTimeout(() => {
        banner.classList.add('is-leaving');
        banner.animate([{ opacity: 1, transform: 'translate(-50%,0) scale(1)' }, { opacity: 0, transform: 'translate(-50%,-8px) scale(.97)' }], {
          duration: 260, easing: 'ease-in', fill: 'forwards'
        }).onfinish = () => banner.remove();
      }, tier === 'mega' ? 3100 : (tier === 'big' ? 2600 : 2100));
    }
  }

  function playWinEffects(record, machineId) {
    const tier = getWinTier(record.payout, record.bet, record.net);
    if (tier === 'none') return;
    const source = findWinSource(machineId);
    showWinBanner(record, tier);
    if (balance && balance.parentElement) {
      balance.parentElement.classList.remove('motion-credit-pulse');
      void balance.parentElement.offsetWidth;
      balance.parentElement.classList.add('motion-credit-pulse');
      window.setTimeout(() => balance.parentElement.classList.remove('motion-credit-pulse'), 900);
    }
    const coinCount = getWinCoinCount(tier);
    animateCoins(source, coinCount);
    animateSparks(source, coinCount);
  }

  function revealStoppedSlots() {
    if (!stage) return;
    const cells = Array.from(stage.querySelectorAll('.slot-cell'));
    const columns = Math.max(1, Number(stage.style.getPropertyValue('--cols')) || 3);
    cells.forEach((cell, index) => {
      cell.classList.remove('motion-reveal');
      cell.style.setProperty('--motion-reveal-delay', getCellRevealDelay(index, columns) + 'ms');
      void cell.offsetWidth;
      cell.classList.add('motion-reveal');
    });
    const result = document.querySelector('#result-message');
    if (result && result.classList.contains('win')) {
      result.classList.remove('motion-result-burst');
      void result.offsetWidth;
      result.classList.add('motion-result-burst');
    }
  }

  if (reelFrame && machineCard) {
    const observer = new MutationObserver(() => {
      const spinning = Boolean(reelFrame.querySelector('.slot-board.is-spinning, .roulette-wheel-wrap.is-spinning'));
      machineCard.classList.toggle('motion-spinning', spinning);

      const newCards = reelFrame.querySelectorAll('.playing-card:not([data-motion-card])');
      newCards.forEach((card, index) => {
        card.dataset.motionCard = '1';
        card.style.setProperty('--motion-card-delay', Math.min(index, 6) * 85 + 'ms');
        card.classList.add('motion-deal-card');
      });
    });
    observer.observe(reelFrame, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  window.addEventListener('lucky-club-turn-complete', (event) => {
    if (machineCard) machineCard.classList.remove('motion-spinning');
    const detail = event.detail || {};
    window.requestAnimationFrame(() => {
      if (detail.machineId !== 'blackjack' && detail.machineId !== 'roulette') revealStoppedSlots();
      const record = Array.isArray(detail.history) ? detail.history[0] : null;
      const winningCells = detail.machineId !== 'blackjack' && detail.machineId !== 'roulette' && stage
        ? Array.from(stage.querySelectorAll('.slot-cell.is-winning'))
        : [];
      if (winningCells.length) animateCombinationBurst(winningCells, record);
      if (record && record.machineId === detail.machineId && Number(record.net) > 0) {
        playWinEffects(record, detail.machineId);
      }
    });
  });
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeCasinoMotion, { once: true });
  } else {
    initializeCasinoMotion();
  }
}
