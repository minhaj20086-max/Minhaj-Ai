(() => {
  const auth = window.minhajFirebaseAuth;

  // Fail closed: never render or initialize the dashboard before Firebase
  // confirms a signed-in user.
  document.documentElement.classList.add('minhaj-auth-pending');
  const guardStyle = document.createElement('style');
  guardStyle.id = 'minhaj-auth-guard-style';
  guardStyle.textContent = `
    html.minhaj-auth-pending body { visibility: hidden !important; }
    #minhajAuthChecking {
      position: fixed; inset: 0; z-index: 2147483647; display: grid;
      place-items: center; background: #031329; color: #d8f3ff;
      font: 600 15px system-ui, sans-serif;
    }
  `;
  document.head.appendChild(guardStyle);
  const loading = document.createElement('div');
  loading.id = 'minhajAuthChecking';
  loading.textContent = 'নিরাপদ Login যাচাই হচ্ছে…';
  document.body.appendChild(loading);

  const goToLogin = () => {
    const target = new URL('login.html', window.location.href);
    if (window.location.pathname !== target.pathname) window.location.replace(target.href);
  };

  if (!auth) {
    goToLogin();
    return;
  }

  Promise.resolve(window.minhajAuthReady).then(() => {
  auth.onAuthStateChanged(user => {
    if (!user) {
      goToLogin();
      return;
    }

    document.documentElement.classList.remove('minhaj-auth-pending');
    loading.remove();

    const top = document.querySelector('.top-status');
    if (top && !document.getElementById('minhajLogout')) {
      const button = document.createElement('button');
      button.id = 'minhajLogout';
      button.type = 'button';
      button.textContent = 'LOG OUT';
      button.style.cssText = 'margin-left:10px;padding:7px 11px;border:1px solid #398bd0;border-radius:7px;background:#0a2440;color:#d8f3ff;font:inherit;font-size:11px;cursor:pointer';
      button.addEventListener('click', async () => {
        button.disabled = true;
        try {
          await auth.signOut();
          goToLogin();
        } catch (error) {
          button.disabled = false;
          window.alert('Logout করা যায়নি। আবার চেষ্টা করুন।');
        }
      });
      top.appendChild(button);
    }
  }, () => {
    goToLogin();
  });
  }).catch(() => goToLogin());
})();
