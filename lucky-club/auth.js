(() => {
  'use strict';

  const API = 'https://lucky-club-api.onrender.com';
  let currentUser = null;
  let currentMode = 'login';
  let saveTimer = null;

  const style = document.createElement('style');
  style.textContent = [
    '.lc-account-button{border:1px solid rgba(190,188,255,.24);border-radius:12px;padding:10px 14px;color:#f4f2ff;background:#25253a;font:700 13px ISOCPEUR,sans-serif;cursor:pointer;white-space:nowrap}',
    '.lc-account-button:hover{border-color:#9a7bff;background:#30294d}',
    '.lc-auth-overlay[hidden]{display:none!important}',
    '.lc-auth-overlay{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:18px;background:rgba(5,7,18,.82);backdrop-filter:blur(9px)}',
    '.lc-auth-panel{width:min(100%,440px);box-sizing:border-box;padding:28px;border:1px solid rgba(190,188,255,.25);border-radius:22px;background:#19192b;color:#f4f2ff;box-shadow:0 24px 90px rgba(0,0,0,.5);font-family:ISOCPEUR,sans-serif}',
    '.lc-auth-panel h2{margin:0 0 8px;font-size:29px}.lc-auth-kicker{margin:0 0 8px;color:#b49bff;font-size:11px;letter-spacing:.15em;font-weight:800}',
    '.lc-auth-subtitle{margin:0 0 22px;color:#b8b6ce;font-size:14px;line-height:1.5}',
    '.lc-auth-form{display:grid;gap:13px}.lc-auth-form label{display:grid;gap:7px;color:#d8d5e9;font-size:13px;font-weight:700}',
    '.lc-auth-form input[type=text],.lc-auth-form input[type=password]{width:100%;box-sizing:border-box;border:1px solid rgba(190,188,255,.25);border-radius:11px;padding:13px 14px;color:#fff;background:#10101d;font:16px ISOCPEUR,sans-serif;outline:none}',
    '.lc-auth-form input:focus{border-color:#a88cff;box-shadow:0 0 0 3px rgba(154,123,255,.15)}',
    '.lc-auth-consent{display:flex!important;align-items:flex-start;gap:9px!important;font-size:12px!important;font-weight:500!important;line-height:1.45}',
    '.lc-auth-consent input{margin-top:2px;accent-color:#9a7bff}.lc-auth-consent-wrap[hidden]{display:none!important}',
    '.lc-auth-submit{border:0;border-radius:12px;padding:14px 16px;color:#fff;background:linear-gradient(135deg,#7557d8,#9a7bff);font:800 15px ISOCPEUR,sans-serif;cursor:pointer}',
    '.lc-auth-submit:disabled{opacity:.55;cursor:wait}.lc-auth-switch{border:0;padding:8px 0;color:#c3b2ff;background:transparent;font:700 13px ISOCPEUR,sans-serif;cursor:pointer}',
    '.lc-auth-error{min-height:18px;margin:0;color:#ff9a9a;font-size:13px;line-height:1.4}',
    '.lc-auth-privacy{margin:15px 0 0;color:#9b99b4;font-size:11px;line-height:1.55}',
    '@media(max-width:760px){.lc-account-button{padding:9px 10px;font-size:11px}.lc-auth-panel{padding:22px 18px}}'
  ].join('\n');
  document.head.append(style);

  const accountButton = document.createElement('button');
  accountButton.type = 'button';
  accountButton.className = 'lc-account-button';
  accountButton.textContent = 'Войти / Регистрация';
  const topbar = document.querySelector('.topbar-right');
  const balanceCard = document.querySelector('.balance-card');
  if (topbar && balanceCard) topbar.insertBefore(accountButton, balanceCard);

  const overlay = document.createElement('div');
  overlay.className = 'lc-auth-overlay';
  overlay.hidden = true;
  overlay.innerHTML =
    '<section class="lc-auth-panel" role="dialog" aria-modal="true" aria-labelledby="lc-auth-title">' +
      '<p class="lc-auth-kicker">LUCKY CLUB · ЛИЧНЫЙ КАБИНЕТ</p>' +
      '<h2 id="lc-auth-title">Войти в игру</h2>' +
      '<p class="lc-auth-subtitle" id="lc-auth-subtitle">Войдите, чтобы открыть сохранённый баланс и продолжить игру.</p>' +
      '<form class="lc-auth-form" id="lc-auth-form">' +
        '<label>Имя пользователя<input id="lc-auth-username" type="text" minlength="3" maxlength="24" autocomplete="username" required placeholder="Например, Player_7"></label>' +
        '<label>Пароль<input id="lc-auth-password" type="password" minlength="10" maxlength="128" autocomplete="current-password" required placeholder="Не менее 10 символов"></label>' +
        '<div class="lc-auth-consent-wrap" id="lc-auth-consent-wrap" hidden><label class="lc-auth-consent"><input id="lc-auth-consent" type="checkbox"><span>Согласен с привязкой аккаунта к IP-адресу в виде криптографического хеша.</span></label></div>' +
        '<p class="lc-auth-error" id="lc-auth-error" role="alert"></p>' +
        '<button class="lc-auth-submit" id="lc-auth-submit" type="submit">Войти</button>' +
      '</form>' +
      '<button class="lc-auth-switch" id="lc-auth-switch" type="button">Нет аккаунта? Зарегистрироваться</button>' +
      '<p class="lc-auth-privacy">Сырой IP-адрес не сохраняется: база получает только HMAC-SHA-256 хеш. При смене сети IP может измениться, вход по паролю останется доступен. Пароль хранится в виде стойкого хеша. Не используйте пароль от других сервисов. Восстановление пароля пока не предусмотрено.</p>' +
    '</section>';
  document.body.append(overlay);

  const form = document.getElementById('lc-auth-form');
  const usernameInput = document.getElementById('lc-auth-username');
  const passwordInput = document.getElementById('lc-auth-password');
  const consentWrap = document.getElementById('lc-auth-consent-wrap');
  const consent = document.getElementById('lc-auth-consent');
  const errorNode = document.getElementById('lc-auth-error');
  const submitButton = document.getElementById('lc-auth-submit');
  const modeSwitch = document.getElementById('lc-auth-switch');
  const title = document.getElementById('lc-auth-title');
  const subtitle = document.getElementById('lc-auth-subtitle');

  function showError(message) { errorNode.textContent = message || ''; }
  function openModal(message) {
    overlay.hidden = false;
    showError(message || '');
    setTimeout(() => usernameInput.focus(), 30);
  }
  function closeModal() { overlay.hidden = true; showError(''); }

  function setMode(mode) {
    currentMode = mode === 'register' ? 'register' : 'login';
    const registering = currentMode === 'register';
    title.textContent = registering ? 'Создать аккаунт' : 'Войти в игру';
    subtitle.textContent = registering
      ? 'Аккаунт сохранит баланс и игровой прогресс. При регистрации запишется хеш IP-адреса.'
      : 'Войдите, чтобы открыть сохранённый баланс и продолжить игру.';
    passwordInput.autocomplete = registering ? 'new-password' : 'current-password';
    passwordInput.minLength = registering ? 10 : 1;
    consentWrap.hidden = !registering;
    consent.required = registering;
    consent.checked = false;
    submitButton.textContent = registering ? 'Зарегистрироваться' : 'Войти';
    modeSwitch.textContent = registering ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться';
    showError('');
  }

  async function api(path, options) {
    const response = await fetch(API + path, {
      method: (options && options.method) || 'GET',
      credentials: 'include',
      headers: options && options.body ? { 'Content-Type': 'application/json' } : {},
      body: options && options.body ? JSON.stringify(options.body) : undefined
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data && data.error && data.error.message ? data.error.message : 'Ошибка сервера.');
    return data;
  }

  async function acceptLogin(data) {
    currentUser = data.user;
    if (window.LuckyClub && data.gameState) window.LuckyClub.applyState(data.gameState);
    accountButton.textContent = 'Аккаунт: ' + currentUser.username;
    closeModal();
    if (currentUser.ipMatch === false) {
      window.alert('Вход выполнен с другого IP-адреса. Привязка регистрации сохранена; вход подтверждён паролем.');
    }
  }

  modeSwitch.addEventListener('click', () => setMode(currentMode === 'login' ? 'register' : 'login'));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    submitButton.disabled = true;
    showError('');
    try {
      if (currentMode === 'register' && !consent.checked) throw new Error('Подтвердите привязку IP-хеша.');
      if (!window.LuckyClub) throw new Error('Игровой интерфейс ещё не загрузился. Обновите страницу.');
      const payload = { username: usernameInput.value.trim(), password: passwordInput.value };
      const path = currentMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      if (currentMode === 'register') payload.gameState = window.LuckyClub.getState();
      const result = await api(path, { method: 'POST', body: payload });
      await acceptLogin(result);
    } catch (error) {
      showError(error.message);
    } finally {
      submitButton.disabled = false;
    }
  });

  accountButton.addEventListener('click', async () => {
    if (!currentUser) {
      openModal('');
      return;
    }
    if (!window.confirm('Выйти из аккаунта ' + currentUser.username + '?')) return;
    try { await api('/api/auth/logout', { method: 'POST', body: {} }); } catch { /* Local logout still clears access UI. */ }
    currentUser = null;
    accountButton.textContent = 'Войти / Регистрация';
    openModal('Вы вышли из аккаунта. Войдите снова или создайте новый аккаунт.');
  });

  const topUpButton = document.getElementById('top-up-button');
  if (topUpButton) {
    topUpButton.addEventListener('click', async (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!currentUser) return openModal('Для пополнения войдите в аккаунт.');
      topUpButton.disabled = true;
      try {
        const result = await api('/api/wallet/top-up', { method: 'POST', body: {} });
        const newState = window.LuckyClub.getState();
        newState.balance = Number(result.balance);
        window.LuckyClub.applyState(newState);
        const toast = document.getElementById('toast');
        if (toast) {
          toast.textContent = 'Баланс пополнен на 1 000 кредитов.';
          toast.classList.add('visible');
        }
      } catch (error) {
        showError(error.message);
        openModal('Не удалось пополнить баланс: ' + error.message);
      } finally {
        topUpButton.disabled = false;
      }
    }, true);
  }

  window.addEventListener('lucky-club-state-saved', (event) => {
    if (!currentUser || !event.detail) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try { await api('/api/game/state', { method: 'POST', body: { gameState: event.detail } }); }
      catch (error) { console.warn('LUCKY CLUB cloud save failed:', error.message); }
    }, 500);
  });

  setMode('login');
  api('/api/auth/me')
    .then(acceptLogin)
    .catch((error) => {
      openModal(error.message === 'Войдите в аккаунт.' || error.message === 'Сессия завершена. Войдите снова.' ? '' : error.message);
    });
})();