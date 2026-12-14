import './casino-motion.mjs';
import { shouldShowZeroBalanceChoices, ZERO_BALANCE_CHOICES } from './zero-balance-core.js';

(() => {
  'use strict';
  let alreadyShown = false;

  const style = document.createElement('style');
  style.textContent = [
    '.zero-choice-overlay[hidden]{display:none!important}',
    '.zero-choice-overlay{position:fixed;inset:0;z-index:12000;display:grid;place-items:center;padding:18px;background:rgba(10,12,25,.76);backdrop-filter:blur(8px)}',
    '.zero-choice-dialog{position:relative;width:min(100%,520px);box-sizing:border-box;padding:30px;border:1px solid rgba(173,151,255,.34);border-radius:24px;color:#f8f6ff;background:linear-gradient(150deg,#27223f,#171827 72%);box-shadow:0 25px 90px rgba(0,0,0,.5);font-family:ISOCPEUR,sans-serif}',
    '.zero-choice-kicker{margin:0 0 9px;color:#bca8ff;font-size:11px;letter-spacing:.16em;font-weight:800}',
    '.zero-choice-title{margin:0 36px 9px 0;font-size:clamp(28px,5vw,38px);line-height:1.1;color:#fff}',
    '.zero-choice-subtitle{margin:0 0 21px;color:#c4c0d6;font-size:14px;line-height:1.5}',
    '.zero-choice-list{display:grid;grid-template-columns:1fr 1fr;gap:11px}',
    '.zero-choice-option{min-height:62px;padding:13px 14px;border:1px solid rgba(190,177,255,.25);border-radius:13px;color:#f7f4ff;background:rgba(255,255,255,.055);font:700 16px ISOCPEUR,sans-serif;cursor:pointer;transition:transform .16s ease,border-color .16s ease,background .16s ease}',
    '.zero-choice-option:hover{transform:translateY(-2px);border-color:#aa91ff;background:rgba(154,123,255,.18)}',
    '.zero-choice-close{position:absolute;top:18px;right:18px;width:34px;height:34px;border:1px solid rgba(190,177,255,.2);border-radius:10px;color:#ded8f4;background:rgba(255,255,255,.06);font:20px ISOCPEUR,sans-serif;cursor:pointer}',
    '.zero-choice-note{margin:18px 0 0;color:#9995b1;font-size:11px;line-height:1.45}',
    '.zero-choice-response{margin:0 0 20px;padding:14px;border-radius:12px;color:#eee9ff;background:rgba(154,123,255,.12);font-size:16px;line-height:1.5}',
    '.zero-choice-done{width:100%;padding:13px 14px;border:0;border-radius:12px;color:#fff;background:linear-gradient(135deg,#7557d8,#9a7bff);font:800 15px ISOCPEUR,sans-serif;cursor:pointer}',
    '@media(max-width:480px){.zero-choice-dialog{padding:24px 18px}.zero-choice-list{grid-template-columns:1fr}.zero-choice-option{min-height:54px}}',
    '@media(prefers-reduced-motion:reduce){.zero-choice-option{transition:none}}'
  ].join('\n');
  document.head.append(style);

  const overlay = document.createElement('div');
  overlay.className = 'zero-choice-overlay';
  overlay.hidden = true;
  overlay.setAttribute('aria-hidden', 'true');

  const dialog = document.createElement('section');
  dialog.className = 'zero-choice-dialog';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'zero-choice-title');

  const close = document.createElement('button');
  close.className = 'zero-choice-close';
  close.type = 'button';
  close.setAttribute('aria-label', 'Закрыть');
  close.textContent = '×';

  const kicker = document.createElement('p');
  kicker.className = 'zero-choice-kicker';
  kicker.textContent = 'LUCKY CLUB · ДЕМО-КАЗИНО';

  const title = document.createElement('h2');
  title.className = 'zero-choice-title';
  title.id = 'zero-choice-title';
  title.textContent = 'Что выбираем?';

  const subtitle = document.createElement('p');
  subtitle.className = 'zero-choice-subtitle';
  subtitle.textContent = 'Баланс закончился или не покрывает выбранную ставку. Выберите свой вариант:';

  const list = document.createElement('div');
  list.className = 'zero-choice-list';

  const note = document.createElement('p');
  note.className = 'zero-choice-note';
  note.textContent = 'Это шуточное окно внутри игры. Кнопки не запускают реальные действия и не связаны с финансовыми, военными или личными услугами.';

  function closeModal() {
    overlay.hidden = true;
    overlay.setAttribute('aria-hidden', 'true');
  }

  function showResponse(choice) {
    list.replaceChildren();
    subtitle.textContent = 'Ваш выбор:';
    const response = document.createElement('p');
    response.className = 'zero-choice-response';
    response.textContent = choice + ' Это только игровая шутка — никаких реальных действий не выполняется.';
    const done = document.createElement('button');
    done.type = 'button';
    done.className = 'zero-choice-done';
    done.textContent = 'Понятно';
    done.addEventListener('click', closeModal, { once: true });
    list.append(response, done);
    done.focus();
  }

  function renderChoices() {
    list.replaceChildren();
    for (const choice of ZERO_BALANCE_CHOICES) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'zero-choice-option';
      button.textContent = choice;
      button.addEventListener('click', () => showResponse(choice));
      list.append(button);
    }
  }

  close.addEventListener('click', closeModal);
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) closeModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !overlay.hidden) closeModal();
  });

  dialog.append(close, kicker, title, subtitle, list, note);
  overlay.append(dialog);
  document.body.append(overlay);

  function check(state) {
    if (shouldShowZeroBalanceChoices(state)) {
      if (alreadyShown) return;
      alreadyShown = true;
      subtitle.textContent = 'Баланс закончился или не покрывает выбранную ставку. Выберите свой вариант:';
      renderChoices();
      overlay.hidden = false;
      overlay.setAttribute('aria-hidden', 'false');
      const firstButton = list.querySelector('button');
      if (firstButton) firstButton.focus();
      return;
    }
    if (state && Number(state.balance) >= (Number(state.selectedBet) || 10)) {
      alreadyShown = false;
    }
  }

  window.addEventListener('lucky-club-turn-complete', (event) => check(event.detail));
  window.addEventListener('lucky-club-state-loaded', (event) => check(event.detail));
  window.setTimeout(() => {
    if (window.LuckyClub) check(window.LuckyClub.getState());
  }, 0);
})();