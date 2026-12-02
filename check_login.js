(() => {
  const loginBtn = document.querySelector('.login-btn, .sign-in, [class*="login"]');
  const userAvatar = document.querySelector('.user-avatar, .avatar, img[src*="xhscdn"][class*="avatar"]');
  const cookies = document.cookie;
  return JSON.stringify({
    url: location.href,
    title: document.title,
    hasLoginBtn: !!loginBtn,
    avatarText: userAvatar ? userAvatar.src.slice(0, 60) : null,
    cookieKeys: cookies.split(';').map(s => s.trim().split('=')[0]).slice(0, 30),
    hasWebSession: cookies.includes('web_session'),
    bodySnippet: document.body.innerText.slice(0, 300)
  });
})()
