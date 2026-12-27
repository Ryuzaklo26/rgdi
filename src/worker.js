// Software: GDI-JS
// Version: 2.6.0
// Website: https://gdi.js.org

// add multiple serviceaccounts as {}, {}, {}, random account will be selected by each time app is opened.

const environment = 'production'; // 'production', or 'local' to load app.js and assets from http://127.0.0.1:5500

// Bindings and secrets of this Worker, filled in on every request (see the export at the end)
let ENV, DB, ADMIN_USERNAME, ADMIN_PASSWORD, CF_API_TOKEN, GDI_SECRETS, GDI_SERVICE_ACCOUNT, GDI_ADMIN;

// Settings written here by the Process button at /admin (no secrets). Leave this line as it is.
const EMBEDDED_CONFIG = null; // GDI:CONFIG

const serviceaccounts = [];
const randomserviceaccount = serviceaccounts[Math.floor(Math.random() * serviceaccounts.length)]; // DO NOT TOUCH THIS
const domains_for_dl = ['']; // add multiple cloudflare addresses to balance the load on download/stream servers, eg. ['https://testing.fetchgoogleapi.workers.dev', 'https://testing2.fetchgoogleapi2.workers.dev']
const domain_for_dl = domains_for_dl[Math.floor(Math.random() * domains_for_dl.length)]; // DO NOT TOUCH THIS
const blocked_region = []; // add regional codes seperated by comma, eg. ['IN', 'US', 'PK']
const blocked_asn = []; // add ASN numbers from http://www.bgplookingglass.com/list-of-autonomous-system-numbers, eg. [16509, 12345]
const CDN_VERSION = '2.6.9'; // auto-updated by npm run build
const authConfig = {
  "siteName": "gdi.js.org", // Website name
  "client_id": "", // Client id from Google Cloud Console
  "client_secret": "", // Client Secret from Google Cloud Console
  "refresh_token": "", // Authorize token
  "service_account": false, // true if you're using Service Account instead of user account
  "service_account_json": randomserviceaccount, // don't touch this one
  "files_list_page_size": 100,
  "search_result_list_page_size": 100,
  "enable_cors_file_down": false, // CORS on/off for file downloads and streams: true lets players and scripts on other sites (cors_domain) read your files
  "enable_password_file_verify": false, // true: a folder holding a .password file asks for that password before listing
  "direct_link_protection": false, // protects direct links with Display UI
  "disable_anonymous_download": false, // disables direct links without session
  "file_link_expiry": 7, // expire file link in set number of days
  "search_all_drives": true, // search all of your drives instead of current drive if set to true
  "enable_login": true, // set to true if you want to add login system
  "enable_social_login": false, // set to true if you want to add social login system
  "google_client_id_for_login": "", // Google Client ID for Login
  "google_client_secret_for_login": "", // Google Client Secret for Login
  "redirect_domain": "", // Domain for login redirect; empty = the address the site is opened on
  "login_database": "Local", // "Local" (users_list below) | "D1" (users table) | "KV"
  "login_days": 7, // days to keep logged in
  "enable_ip_lock": false, // set to true if you want to lock user downloads to user IP
  "single_session": false, // set to true if you want to allow only one session per user
  "ip_changed_action": false, // set to true if you want to logout user if IP changed
  "cors_domain": "*", // CORS domain for API requests, use * for all domains or specify your domain
  "users_list": [], // { "username": "name", "password": "secret" }
  "roots": [
    {
      "id": "root",
      "type": "root", // "root" | "folder" | "shared_drive"
      "name": "My Drive",
      "protect_file_link": false
    }
  ]
};
const crypto_base_key = ""; // leave empty: a key is made when the site is set up
const hmac_base_key = ""; // leave empty: a key is made when the site is set up

// Google Workspace mimeType → export format table
const GDOC_EXPORT_FORMATS = {
  'application/vnd.google-apps.document':     { name: 'Google Doc',    formats: [{ label: 'PDF',  mime: 'application/pdf', ext: 'pdf' }, { label: 'DOCX', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', ext: 'docx' }, { label: 'TXT', mime: 'text/plain', ext: 'txt' }] },
  'application/vnd.google-apps.spreadsheet':  { name: 'Google Sheet',  formats: [{ label: 'PDF',  mime: 'application/pdf', ext: 'pdf' }, { label: 'XLSX', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',           ext: 'xlsx' }, { label: 'CSV', mime: 'text/csv', ext: 'csv' }] },
  'application/vnd.google-apps.presentation': { name: 'Google Slides', formats: [{ label: 'PDF',  mime: 'application/pdf', ext: 'pdf' }, { label: 'PPTX', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',   ext: 'pptx' }] },
};
const uiConfig = {
  "version": CDN_VERSION, // auto-updated by build script
  "debug_mode": false, // set to true to show a debug panel in the footer with API requests, errors, and page info
  // If you're using Image then set to true, If you want text then set it to false
  "logo_image": false, // true if you're using image link in next option.
  "favicon": 'https://cdn.jsdelivr.net/npm/@googledrive/index@' + CDN_VERSION + '/images/favicon.ico',
  // if logo is true then link otherwise just text for name
  "logo_link_name": 'gdi.js.org', // Text shown as the logo, or an image link when logo_image is true
  "fixed_footer": false, // If you want the footer to be flexible or fixed.
  "hide_footer": true, // hides the footer from site entirely.
  "contact_link": "", // Link to Contact Button on Menu
  "copyright_year": new Date().getFullYear(), // auto-detected current year
  "company_name": "gdi.js.org", // Name next to copyright
  "company_link": "https://gdi.js.org", // link of copyright name
  "display_size": true, // Set this to false to hide display file size
  "display_time": false, // Set this to false to hide display modified time for folder and files
  "display_download": true, // Set this to false to hide download icon for folder and files on main index
  "file_details": true, // Set this to false to remove the Details panel (dates, checksums, camera) on file pages
  "short_links": false, // Set this to true to offer short /s/ links (needs D1; not offered with IP lock)
  "disable_player": false, // Set this to true to hide audio and video players
  "disable_video_download": false, // Remove Download, Copy Button on Videos
  "allow_selecting_files": true, // Disable Selecting Files to Download in Bulk
  "second_domain_for_dl": false, // If you want to display other URL for Downloading to protect your main domain.
  "poster": 'https://cdn.jsdelivr.net/npm/@googledrive/index@' + CDN_VERSION + '/images/poster.jpg', // Video poster URL or see Readme to how to load from Drive
  "audioposter": 'https://cdn.jsdelivr.net/npm/@googledrive/index@' + CDN_VERSION + '/images/music.jpg', // Video poster URL or see Readme to how to load from Drive
  "disable_audio_download": false, // Set this to true to hide download button on audio player
  "render_head_md": true, // Render Head.md
  "render_readme_md": true, // Render Readme.md
  "downloaddomain": domain_for_dl, // Ignore this and set domains at top of this page after service accounts.
  "show_logout_button": authConfig.enable_login ? true : false, // set to true if you want to add logout button
  "show_quota": false, // Set to true to display storage quota usage bar (requires Drive API about.get scope)
};

const player_config = {
  "player": "gdi", // gdi || videojs || plyr || dplayer
  "videojs_version": "8.24.2", // Change videojs version in future when needed.
  "plyr_io_version": "3.8.5"
};

// DON'T TOUCH BELOW THIS UNLESS YOU KNOW WHAT YOU'RE DOING
const gds = [];
let drive_list = authConfig.roots.map(it => it.id);
// managed installs replace these with their own random keys
let crypto_key = crypto_base_key;
let hmac_key = hmac_base_key;
const cdn_base = 'https://cdn.jsdelivr.net/npm/@googledrive/index@' + CDN_VERSION;
let app_js_file;
if (environment === 'local') {
  app_js_file = 'http://127.0.0.1:5500/src/app.js';
} else {
  app_js_file = cdn_base + '/src/app.min.js';
}
const css_file = environment === 'local' ? 'http://127.0.0.1:5500/assets/gdi.css' : cdn_base + '/assets/gdi.min.css';

const motion_js_file = environment === 'local' ? 'http://127.0.0.1:5500/assets/motion.js' : cdn_base + '/assets/motion.js';
const player_html_file = environment === 'local' ? 'http://127.0.0.1:5500/assets/player.html' : cdn_base + '/assets/player.html';

const escapeHtml = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Safely embed any object as JSON inside a <script> tag.
// JSON.stringify alone does not escape "</script>", which allows an attacker
// to break out of the script block by including it in a user-controlled value.
function htmlSafeJSON(obj) {
  // the result sits inside a single-quoted string: JSON.parse('…')
  return JSON.stringify(JSON.stringify(obj)).slice(1, -1).replace(/'/g, "\\'").replace(/</g, '\\u003c');
}

function html(current_drive_order = 0, model = {}) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0"/>
  <title>${authConfig.siteName}</title>
  <meta name="robots" content="noindex" />
  <link rel="icon" href="${uiConfig.favicon}" sizes="32x32">
  <script>try{document.documentElement.setAttribute('data-bs-theme',localStorage.getItem('gdi-theme')||'dark')}catch(_){}</script>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css" rel="stylesheet" crossorigin="anonymous">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.13.2/font/bootstrap-icons.css">
  <link rel="stylesheet" href="${css_file}">
  <script src="${motion_js_file}"></script>
  <script>
  window.drive_names = JSON.parse('${htmlSafeJSON(authConfig.roots.map(it => it.name))}');
  window.MODEL = JSON.parse('${htmlSafeJSON(model)}');
  window.current_drive_order = ${current_drive_order};
  window.UI = JSON.parse('${htmlSafeJSON(uiConfig)}');
  window.player_config = JSON.parse('${htmlSafeJSON(player_config)}');
  </script>
  <script src="https://cdn.jsdelivr.net/npm/jquery@3.8.0/dist/jquery.min.js"></script>
  <script src="${app_js_file}"></script>
  <script src="https://cdn.jsdelivr.net/npm/marked@13.0.3/marked.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/dompurify@3.5.2/dist/purify.min.js"></script>
</head>
<body>
</body>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js" crossorigin="anonymous"></script>
  <script>
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(function(){});
  }
  </script>
  </html>`;
}

// busy('Saving…') covers the page with a spinner and blocks all input; busy() removes it
const busy_script = `<script>
function busy(text) {
  let box = document.getElementById('gdi-busy');
  const rest = [...document.body.children].filter(el => el !== box);
  if (!text) {
    if (!box) return;
    rest.forEach(el => { el.inert = false; });
    box.remove();
    if (busy.focus && busy.focus.focus) busy.focus.focus();
    return;
  }
  if (!box) {
    busy.focus = document.activeElement;
    if (busy.focus && busy.focus.blur) busy.focus.blur(); // inert alone lets a quick second Enter through
    box = document.createElement('div');
    box.id = 'gdi-busy';
    box.className = 'gdi-busy';
    box.innerHTML = '<div class="gdi-spinner" aria-hidden="true"></div><p role="status"></p>';
    document.body.append(box);
    rest.forEach(el => { el.inert = true; });
  }
  box.querySelector('p').textContent = text;
}
// coming back with the Back button must not leave the page covered
addEventListener('pageshow', e => { if (e.persisted) busy(); });
</script>`;

const homepage = () => `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0">
  <title>${authConfig.siteName}</title>
  <meta name="robots" content="noindex">
  <link rel="icon" href="${uiConfig.favicon}" sizes="32x32">
  <script>try{document.documentElement.setAttribute('data-bs-theme',localStorage.getItem('gdi-theme')||'dark')}catch(_){}</script>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css" rel="stylesheet" crossorigin="anonymous">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.13.2/font/bootstrap-icons.css">
  <link rel="stylesheet" href="${css_file}">
  <script>
    window.drive_names = JSON.parse('${htmlSafeJSON(authConfig.roots.map(it => it.name))}');
    window.UI = JSON.parse('${htmlSafeJSON(uiConfig)}');
  </script>
  <script src="https://cdn.jsdelivr.net/npm/jquery@3.8.0/dist/jquery.min.js"></script>
  <script src="${motion_js_file}"></script>
</head>
<body>
  <nav class="gdi-nav">
    <div class="gdi-nav-inner">
      <a class="gdi-logo" href="/" aria-label="Home">
        ${uiConfig.logo_image ? `<img src="${uiConfig.logo_link_name}" alt="${uiConfig.company_name}" height="30">` : `<span class="gdi-brand gdi-brand-sm" aria-hidden="true"></span> <span class="gdi-logo-text">${uiConfig.logo_link_name}</span>`}
      </a>
      <div class="gdi-nav-sep"></div>
      <div class="gdi-nav-search">
        <form class="gdi-search-form" method="get" action="/0:search">
          <input class="gdi-search-input" name="q" type="search" placeholder="Search…" aria-label="Search files" required>
          <button class="gdi-search-btn" type="submit" aria-label="Search"><i class="bi bi-search"></i></button>
        </form>
      </div>
      <div class="gdi-nav-actions">
        <button id="theme-toggle" class="gdi-nav-btn" onclick="toggleThemeHP()" title="Toggle theme" aria-label="Toggle theme">
          <i class="bi bi-moon-stars" id="theme-icon"></i>
        </button>
        ${uiConfig.contact_link ? `<a class="gdi-nav-btn" href="${escapeHtml(uiConfig.contact_link)}" target="_blank" rel="noopener" title="Contact" aria-label="Contact"><i class="bi bi-envelope"></i></a>` : ''}
        ${uiConfig.settings_link ? '<a class="gdi-nav-btn" href="/admin" title="Settings" aria-label="Settings"><i class="bi bi-gear"></i></a>' : ''}
        ${uiConfig.show_logout_button ? `<a class="gdi-nav-btn" href="/logout" title="Logout" aria-label="Logout"><i class="bi bi-box-arrow-right"></i></a>` : ''}
      </div>
    </div>
  </nav>

  <div id="content">
    <div class="gdi-wrap">
      <div class="gdi-drives-header">${authConfig.siteName}</div>
      <div class="gdi-drives-tools">
        ${authConfig.roots.length > 8 ? '<input class="gdi-field-input gdi-drives-search" id="drive-search" type="search" placeholder="Search drives" aria-label="Search drives" autocomplete="off">' : ''}
        <a class="gdi-btn gdi-btn-ghost gdi-home-recent" href="/0:recent"><i class="bi bi-clock-history" aria-hidden="true"></i> Recently added</a>
        <div class="gdi-view-switch" role="group" aria-label="How to show the drives">
          <button type="button" data-view="rows" title="List" aria-label="List"><i class="bi bi-list-ul" aria-hidden="true"></i></button>
          <button type="button" data-view="grid" title="Tiles" aria-label="Tiles"><i class="bi bi-grid" aria-hidden="true"></i></button>
        </div>
      </div>
      <div id="list" class="gdi-drives-grid gdi-drives-rows">${authConfig.roots.map((it, i) => `
        <a href="/${i}:/" class="gdi-drive-card">
          <span class="gdi-drive-card-icon"><i class="bi bi-folder-fill" aria-hidden="true"></i></span>
          <span class="gdi-drive-card-name">${escapeHtml(it.name)}</span>
        </a>`).join('')}</div>
      <script>
        // rows unless this visitor chose tiles; applied before the list is painted
        (function () {
          const list = document.getElementById('list');
          const buttons = document.querySelectorAll('.gdi-view-switch button');
          const show = view => {
            list.classList.toggle('gdi-drives-rows', view === 'rows');
            buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
          };
          let saved;
          try { saved = localStorage.getItem('gdi-drives-view'); } catch (_) {}
          show(saved === 'grid' ? 'grid' : 'rows');
          buttons.forEach(b => {
            b.onclick = () => {
              show(b.dataset.view);
              try { localStorage.setItem('gdi-drives-view', b.dataset.view); } catch (_) {}
            };
          });
        })();
      </script>
      <div id="count" style="display:none;"></div>
    </div>
  </div>

  <footer class="gdi-footer"${uiConfig.hide_footer ? ' style="display:none;"' : ''}>
    <span>&copy; ${uiConfig.copyright_year} <a href="${uiConfig.company_link}" target="_blank">${uiConfig.company_name}</a></span>
  </footer>

  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js" crossorigin="anonymous"></script>
  <script>
    function toggleThemeHP() {
      const cur = document.documentElement.getAttribute('data-bs-theme') || 'dark';
      const next = cur === 'dark' ? 'light' : 'dark';
      localStorage.setItem('gdi-theme', next);
      document.documentElement.setAttribute('data-bs-theme', next);
      const icon = document.getElementById('theme-icon');
      if (icon) icon.className = next === 'dark' ? 'bi bi-moon-stars' : 'bi bi-sun';
    }
    // Apply icon on load
    (function(){ const t=localStorage.getItem('gdi-theme')||'dark'; const i=document.getElementById('theme-icon'); if(i) i.className = t==='dark'?'bi bi-moon-stars':'bi bi-sun'; })();
    const driveSearch = document.getElementById('drive-search');
    if (driveSearch) driveSearch.oninput = () => {
      const wanted = driveSearch.value.trim().toLowerCase();
      document.querySelectorAll('.gdi-drive-card').forEach(card => { card.hidden = !card.textContent.toLowerCase().includes(wanted); });
    };
  </script>
</body>
</html>`;

const login_html = () => `<!DOCTYPE html>
<html><head>
  <meta charset="UTF-8">
  <title>Sign in \u2014 ${authConfig.siteName}</title>
  <meta name="robots" content="noindex, nofollow">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0">
  <link rel="icon" href="${uiConfig.favicon}" sizes="32x32">
  <script>try{document.documentElement.setAttribute('data-bs-theme',localStorage.getItem('gdi-theme')||'dark')}catch(_){}</script>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css" rel="stylesheet" crossorigin="anonymous">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.13.2/font/bootstrap-icons.css">
  <link rel="stylesheet" href="${css_file}">
  <script src="${motion_js_file}"></script>
  ${busy_script}
</head>
<body>
  <div class="gdi-auth-wrap">
    <div class="gdi-login-card">
      <div class="gdi-login-art" aria-hidden="true">
        <strong>Your Drive,<br>beautifully indexed.</strong>
        <div class="gdi-intro-list"><div class="gdi-intro-row"><span class="gdi-kind gdi-kind-folder"></span><span>Every drive</span><b></b></div><div class="gdi-intro-row"><span class="gdi-kind gdi-kind-video"></span><span>Videos that play</span><b></b></div><div class="gdi-intro-row"><span class="gdi-kind gdi-kind-music"></span><span>Music to stream</span><b></b></div><div class="gdi-intro-row"><span class="gdi-kind gdi-kind-doc"></span><span>Files to share</span><b></b></div></div>
      </div>
      <div class="gdi-login-main">
      <div class="gdi-login-header">
        ${uiConfig.logo_image ? `<img src="${uiConfig.logo_link_name}" alt="${uiConfig.company_name}" class="gdi-login-logo">` : `<span class="gdi-brand" aria-hidden="true"></span>`}
        <h1 class="gdi-login-title">${authConfig.siteName}</h1>
        <p class="gdi-login-subtitle">Sign in to continue</p>
      </div>
      <div id="error-msg" class="gdi-alert gdi-alert-error" role="alert" style="display:none;"></div>
      <form id="login-form" autocomplete="on">
        <div class="gdi-field">
          <label class="gdi-field-label" for="username">Username</label>
          <input id="username" name="username" type="text" class="gdi-field-input"
            placeholder="Enter username" autocomplete="username" autofocus required>
        </div>
        <div class="gdi-field">
          <label class="gdi-field-label" for="password">Password</label>
          <div class="gdi-field-row">
            <input id="password" name="password" type="password" class="gdi-field-input"
              placeholder="Enter password" autocomplete="current-password" required>
            <button type="button" class="gdi-field-eye" id="toggle-pw" aria-label="Show password" aria-pressed="false">
              <i class="bi bi-eye" id="eye-icon"></i>
            </button>
          </div>
        </div>
        <!--turnstile-->
        <button id="btn-login" type="submit" class="gdi-btn gdi-btn-primary gdi-btn-full">
          <i class="bi bi-box-arrow-in-right"></i> Sign in
        </button>
      </form>
      ${authConfig.enable_social_login && authConfig.google_client_id_for_login ? `
      <div class="gdi-login-divider"><span>or</span></div>
      <a href="/google/login"
         class="gdi-btn gdi-btn-google">
        <svg viewBox="0 0 24 24" width="18" height="18" style="flex-shrink:0">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
        Sign in with Google
      </a>` : ''}
      <p class="gdi-login-footer">&copy; ${uiConfig.copyright_year} ${authConfig.siteName}</p>
      </div>
    </div>
  </div>
  <script>
    document.getElementById('login-form').addEventListener('submit', function(e) {
      e.preventDefault();
      const btn = document.getElementById('btn-login');
      btn.disabled = true;
      busy('Signing in…');
      const body = new URLSearchParams({
        username: document.getElementById('username').value.trim(),
        password: document.getElementById('password').value
      });
      const check = document.querySelector('[name="cf-turnstile-response"]');
      if (check) body.set('turnstile', check.value);
      fetch('/login', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() })
        .then(function(r) { return r.json(); })
        .then(function(data) {
          if (!data.ok) {
            if (window.turnstile) turnstile.reset(); // a token works once
            const el = document.getElementById('error-msg');
            el.style.display = '';
            el.textContent = data.message || 'Invalid username or password.';
            btn.disabled = false;
            busy();
          } else {
            busy('Signed in. Opening your files…');
            window.location.href = data.redirect || '/';
          }
        })
        .catch(function() {
          const el = document.getElementById('error-msg');
          el.style.display = '';
          el.textContent = 'Network error. Please try again.';
          btn.disabled = false;
          busy();
        });
    });
    document.getElementById('toggle-pw').addEventListener('click', function() {
      const pw = document.getElementById('password');
      const icon = document.getElementById('eye-icon');
      this.setAttribute('aria-pressed', String(pw.type === 'password'));
      if (pw.type === 'password') { pw.type = 'text'; icon.className = 'bi bi-eye-slash'; }
      else { pw.type = 'password'; icon.className = 'bi bi-eye'; }
    });
    const qp = new URLSearchParams(window.location.search);
    if (qp.get('error')) {
      const el = document.getElementById('error-msg');
      el.style.display = '';
      el.textContent = qp.get('error');
    }
  </script>
</body></html>`;


const not_found = `<!DOCTYPE html>
<html lang=en>
  <meta charset=utf-8>
  <meta name=viewport content="initial-scale=1, minimum-scale=1, width=device-width">
  <title>Error 404 (Not Found)!!1</title>
  <style>
  *{margin:0;padding:0}html,code{font:15px/22px arial,sans-serif}html{background:#fff;color:#222;padding:15px}body{margin:7% auto 0;max-width:390px;min-height:180px;padding:30px 0 15px}* > body{background:url(//www.google.com/images/errors/robot.png) 100% 5px no-repeat;padding-right:205px}p{margin:11px 0 22px;overflow:hidden}ins{color:#777;text-decoration:none}a img{border:0}@media screen and (max-width:772px){body{background:none;margin-top:0;max-width:none;padding-right:0}}#logo{background:url(//www.google.com/images/branding/googlelogo/1x/googlelogo_color_150x54dp.png) no-repeat;margin-left:-5px}@media only screen and (min-resolution:192dpi){#logo{background:url(//www.google.com/images/branding/googlelogo/2x/googlelogo_color_150x54dp.png) no-repeat 0% 0%/100% 100%;-moz-border-image:url(//www.google.com/images/branding/googlelogo/2x/googlelogo_color_150x54dp.png) 0}}@media only screen and (-webkit-min-device-pixel-ratio:2){#logo{background:url(//www.google.com/images/branding/googlelogo/2x/googlelogo_color_150x54dp.png) no-repeat;-webkit-background-size:100% 100%}}#logo{display:inline-block;height:54px;width:150px}
  </style>
  <a href=//www.google.com/><span id=logo aria-label=Google></span></a>
  <p><b>404.</b> <ins>That’s an error.</ins>
  <p id="status"></p>

  <script>
  (function() {
    var el = document.getElementById("status");
    var code = document.createElement(‘code’);
    code.textContent = window.location.pathname;
    el.appendChild(document.createTextNode(‘The requested URL ‘));
    el.appendChild(code);
    el.appendChild(document.createTextNode(‘ was not found on this server.  ‘));
    var ins = document.createElement(‘ins’);
    ins.textContent = "That’s all we know.";
    el.appendChild(ins);
  })();
  </script>`;

const asn_blocked = `<html>
  <head>
  <title>Access Denied</title>
  <link href='https://fonts.googleapis.com/css?family=Lato:100' rel='stylesheet' type='text/css'>
  <style>
  body{
    margin:0;
    padding:0;
    width:100%;
    height:100%;
    color:#b0bec5;
    display:table;
    font-weight:100;
    font-family:Lato
  }
  .container{
    text-align:center;
    display:table-cell;
    vertical-align:middle
  }
  .content{
    text-align:center;
    display:inline-block
  }
  .message{
    font-size:80px;
    margin-bottom:40px
  }
  a{
    text-decoration:none;
    color:#3498db
  }

  </style>
  </head>
  <body>
  <div class="container">
  <div class="content">
  <div class="message">Access Denied</div>
  </div>
  </div>
  </body>
  </html>`;

const directlink = `
  <html>
  <head>
  <title>Direct Link - Access Denied</title>
  <link href='https://fonts.googleapis.com/css?family=Lato:100' rel='stylesheet' type='text/css'>
  <style>
  body{
    margin:0;
    padding:0;
    width:100%;
    height:100%;
    color:#b0bec5;
    display:table;
    font-weight:100;
    font-family:Lato
  }
  .container{
    text-align:center;
    display:table-cell;
    vertical-align:middle
  }
  .content{
    text-align:center;
    display:inline-block
  }
  .message{
    font-size:80px;
    margin-bottom:40px
  }
  a{
    text-decoration:none;
    color:#3498db
  }

  </style>
  </head>
  <body>
  <div class="container">
  <div class="content">
  <div class="message">Access Denied</div>
  <center><a href="/" id="goto-link"><button id="goto">Click Here to Proceed!</button></a></center>
  <script>document.getElementById('goto-link').href=window.location.href;</script>
  </div>
  </div>
  </body>
  </html>
  `;

const SearchFunction = {
  formatSearchKeyword: function(keyword) {
    const nothing = "";
    const space = " ";
    if (!keyword) return nothing;
    return keyword.replace(/(!=)|['"=<>/\\:]/g, nothing)
      .replace(/[,，|(){}]/g, space)
      .trim();
  }

};

// What a search can be narrowed to (the choices on the results page)
const SHORTCUT = 'application/vnd.google-apps.shortcut';
const officeType = name => `mimeType = 'application/vnd.openxmlformats-officedocument.${name}'`;
const SEARCH_TYPES = {
  folder: ["mimeType = 'application/vnd.google-apps.folder'"],
  video: ["mimeType contains 'video/'"],
  audio: ["mimeType contains 'audio/'"],
  image: ["mimeType contains 'image/'"],
  pdf: ["mimeType = 'application/pdf'"],
  document: ["mimeType = 'application/vnd.google-apps.document'", "mimeType = 'application/msword'", officeType('wordprocessingml.document'), "mimeType = 'application/vnd.oasis.opendocument.text'", "mimeType = 'application/rtf'", "mimeType = 'application/epub+zip'", "mimeType contains 'text/'"],
  sheet: ["mimeType = 'application/vnd.google-apps.spreadsheet'", "mimeType = 'application/vnd.ms-excel'", officeType('spreadsheetml.sheet'), "mimeType = 'application/vnd.oasis.opendocument.spreadsheet'", "mimeType = 'text/csv'"],
  slides: ["mimeType = 'application/vnd.google-apps.presentation'", "mimeType = 'application/vnd.ms-powerpoint'", officeType('presentationml.presentation'), "mimeType = 'application/vnd.oasis.opendocument.presentation'"],
  archive: ['zip', 'x-zip-compressed', 'rar', 'x-rar', 'x-rar-compressed', 'vnd.rar', 'x-7z-compressed', 'x-tar', 'gzip', 'x-gzip'].map(t => `mimeType = 'application/${t}'`)
};
const SEARCH_DAYS = { day: 1, week: 7, month: 30, year: 365 };
const SEARCH_ORDER = { name: 'folder, name, modifiedTime desc', new: 'modifiedTime desc', old: 'modifiedTime', big: 'quotaBytesUsed desc' };
const pick = (table, key) => Object.prototype.hasOwnProperty.call(table, key) ? table[key] : null;

const DriveFixedTerms = new(class {
  default_file_fields = 'parents,id,driveId,name,mimeType,modifiedTime,createdTime,fileExtension,size,trashed';
  gd_root_type = {
    user_drive: 0,
    share_drive: 1
  };
  folder_mime_type = 'application/vnd.google-apps.folder';
})();

// Token Generation for Service Accounts
const JSONWebToken = {
  header: {
    alg: 'RS256',
    typ: 'JWT'
  },
  importKey: async function(pemKey) {
    const pemDER = this.textUtils.base64ToArrayBuffer(pemKey.split('\n').map(s => s.trim()).filter(l => l.length && !l.startsWith('---')).join(''));
    return crypto.subtle.importKey('pkcs8', pemDER, {
      name: 'RSASSA-PKCS1-v1_5',
      hash: 'SHA-256'
    }, false, ['sign']);
  },
  createSignature: async function(text, key) {
    const textBuffer = this.textUtils.stringToArrayBuffer(text);
    return crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, textBuffer);
  },
  generateGCPToken: async function(serviceAccount) {
    const iat = parseInt(Date.now() / 1000);
    const payload = {
      "iss": serviceAccount.client_email,
      "scope": "https://www.googleapis.com/auth/drive",
      "aud": "https://oauth2.googleapis.com/token",
      "exp": iat + 3600,
      "iat": iat
    };
    const toBase64Url = s => s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
    const encPayload = toBase64Url(btoa(JSON.stringify(payload)));
    const encHeader  = toBase64Url(btoa(JSON.stringify(this.header)));
    const key = await this.importKey(serviceAccount.private_key);
    const signed = await this.createSignature(encHeader + "." + encPayload, key);
    return encHeader + "." + encPayload + "." + toBase64Url(this.textUtils.arrayBufferToBase64(signed));
  },
  textUtils: {
    base64ToArrayBuffer: function(base64) {
      const binary_string = atob(base64);
      const len = binary_string.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binary_string.charCodeAt(i);
      }
      return bytes.buffer;
    },
    stringToArrayBuffer: function(str) {
      const len = str.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = str.charCodeAt(i);
      }
      return bytes.buffer;
    },
    arrayBufferToBase64: function(buffer) {
      let binary = '';
      const bytes = new Uint8Array(buffer);
      const len = bytes.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      return btoa(binary);
    }
  }
};

// web crypto functions
// AES-GCM: what the browser sends back cannot be changed or made up. The purpose
// is bound in, so a value made for one use (a file id, a session) fails in another.
// Stored as 12 bytes IV || ciphertext and tag, base64.
async function aesKey(usage) {
  return crypto.subtle.importKey('raw', new TextEncoder().encode(crypto_key), 'AES-GCM', false, [usage]);
}

async function encryptString(string, purpose = 'file') {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(purpose) },
    await aesKey('encrypt'), new TextEncoder().encode(string)));
  return btoa(Array.from([...iv, ...encrypted], b => String.fromCharCode(b)).join(''));
}

async function decryptString(encryptedString, purpose = 'file') {
  const combined = Uint8Array.from(atob(encryptedString), c => c.charCodeAt(0));
  const data = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: combined.slice(0, 12), additionalData: new TextEncoder().encode(purpose) },
    await aesKey('decrypt'), combined.slice(12));
  return new TextDecoder().decode(data);
}

// Web Crypto Integrity Generate API
async function genIntegrity(data, key = hmac_key) {
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hmacKey = await crypto.subtle.importKey(
      'raw',
      encoder.encode(key), {
          name: 'HMAC',
          hash: 'SHA-256'
      },
      false,
      ['sign']
  );
  const hmacBuffer = await crypto.subtle.sign('HMAC', hmacKey, dataBuffer);

  // Convert the HMAC buffer to hexadecimal string
  const hmacArray = Array.from(new Uint8Array(hmacBuffer));
  const hmacHex = hmacArray.map(byte => byte.toString(16).padStart(2, '0')).join('');

  return hmacHex;
}

async function checkintegrity(expectedHex, actualHex) {
  // Constant-time comparison via HMAC verify to prevent timing attacks
  if (typeof expectedHex !== 'string' || typeof actualHex !== 'string') return false;
  if (expectedHex.length !== actualHex.length) return false;
  const enc = new TextEncoder();
  // Re-sign actualHex and compare against expectedHex using crypto.subtle
  // as a constant-time equal-length byte comparison
  const keyMaterial = await crypto.subtle.importKey(
    'raw', enc.encode(hmac_key),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const sig1 = await crypto.subtle.sign('HMAC', keyMaterial, enc.encode(expectedHex));
  const sig2 = await crypto.subtle.sign('HMAC', keyMaterial, enc.encode(actualHex));
  const a = new Uint8Array(sig1);
  const b = new Uint8Array(sig2);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function login(url) {
  const page = login_html().replace('<!--turnstile-->', turnstileWidget(url));
  return new Response(contactOpen(url) ? page.replace('</form>', '</form><p style="margin-top:14px;text-align:center"><a href="/contact">Message the admin</a></p>') : page, {
    status: 401,
    headers: {
      'Content-Type': 'text/html; charset=utf-8'
    }
  });
}


// start handlerequest
async function handleRequest(request, event) {
  const region = request.headers.get('cf-ipcountry');
  const asn_servers = request.cf?.asn;
  const referer = request.headers.get("Referer");
  const user_ip = request.headers.get("CF-Connecting-IP");
  const url = new URL(request.url);
  const path = url.pathname;
  const hostname = url.hostname;
  if (path == '/sw.js') {
    let swResp = await fetch(cdn_base + '/sw.js');
    if (!swResp.ok) {
      return new Response('// service worker unavailable' + PUSH_WORKER, {
        status: 200,
        headers: { 'Content-Type': 'application/javascript; charset=utf-8' }
      });
    }
    const swData = await swResp.text();
    return new Response(swData + PUSH_WORKER, {
      status: 200,
      headers: {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Service-Worker-Allowed': '/',
      }
    });
  }
  // CORS preflight: players on other sites send one before they ask for a part of a file
  if (request.method === 'OPTIONS' && authConfig.enable_cors_file_down) {
    return new Response(null, { status: 204, headers: corsFileHeaders() });
  }
  if (path == '/player') {
    // jsDelivr sends .html files as plain text, so the worker serves the page itself
    const playerResp = await fetch(player_html_file);
    if (!playerResp.ok) return new Response('Player unavailable', { status: 502 });
    return new Response(await playerResp.text(), {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Referrer-Policy': 'no-referrer',
        'X-Robots-Tag': 'noindex, nofollow',
      }
    });
  }
  if (isManaged()) {
    if (path === '/setup' || path === '/admin' || path.startsWith('/admin/')) return handleAdmin(request, url);
    if (path === '/google/callback' && (url.searchParams.get('state') || '').startsWith('admin.')) return handleAdmin(request, url);
    if (!isConfigured()) return Response.redirect(url.origin + '/admin', 302);
  }
  if (path.startsWith('/push/image/')) return pushImage(url);
  if (path === '/telegram/webhook' && request.method === 'POST') return telegramWebhook(request, url);
  if (authConfig.browser_check && needsCheck(path)) {
    if (path === '/__check' && request.method === 'POST') return verifyBrowser(request, url);
    if (!(await hasPass(request))) return askForCheck(request, url);
  }
  if (path === '/contact') return contact(request, url);
  if (path == '/logout') {
    const response = new Response("", {});
    response.headers.set('Set-Cookie', `session=; path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
    const logoutRedirect = authConfig.enable_login ? '/login' : '/';
    response.headers.set("Refresh", `0; url=${logoutRedirect}`);
    return response;
  }
  // /findpath is handled after gds init below
  let signedUser = '';
  if (authConfig.enable_login) {
    const login_database = authConfig.login_database.toLowerCase();
    //console.log("Login Enabled")
    if ((path.startsWith('/f/') || path.startsWith('/s/')) && !authConfig.disable_anonymous_download) {
      console.log("Anonymous Download");
    } else if (path == '/google/login' && authConfig.enable_social_login) {
      // the state ties Google's answer to the browser that asked
      const nonce = randomHex(16);
      const query = new URLSearchParams({ client_id: authConfig.google_client_id_for_login, redirect_uri: authConfig.redirect_domain + '/google/callback', response_type: 'code', scope: 'email profile', state: 'user.' + nonce });
      return new Response('', { status: 302, headers: { Location: 'https://accounts.google.com/o/oauth2/v2/auth?' + query, 'Set-Cookie': `gdi_gs=${nonce}; Path=/google/callback; HttpOnly; Secure; SameSite=Lax; Max-Age=600` } });
    } else if (path == '/google/callback' && authConfig.enable_social_login) {
      const asked = /(?:^|;\s*)gdi_gs=([0-9a-f]+)/.exec(request.headers.get('cookie') || '');
      if (!asked || url.searchParams.get('state') !== 'user.' + asked[1]) {
        return new Response('', { status: 302, headers: { Location: '/login?error=The+Google+sign-in+took+too+long.+Try+again.' } });
      }
      // Extract the authorization code from the query parameters
      const code = url.searchParams.get('code');
      if (!code) {
        return new Response('Missing authorization code.', {
          status: 400
        });
      }

      // Use the authorization code to obtain access token and ID token		
      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          code,
          client_id: authConfig.google_client_id_for_login,
          client_secret: authConfig.google_client_secret_for_login,
          redirect_uri: authConfig.redirect_domain + '/google/callback',
          grant_type: 'authorization_code',
        }),
      });

      const data = await response.json();
      if (response.ok) {
        const idToken = data.id_token;
        const decodedIdToken = await decodeJwtToken(idToken);
        const username = decodedIdToken.email_verified === false ? '' : String(decodedIdToken.email || '').toLowerCase();
        let kv_key;
        let user_found = false;
        // Check if user email exist in the list
        if (login_database == 'kv') {
          kv_key = await ENV.get(username);
          user_found = kv_key !== null;
        } else if (login_database == 'd1') {
          // Requires D1 binding named DB in wrangler.toml (Workers Paid plan)
          const row = await DB.prepare('SELECT username FROM users WHERE username = ?').bind(username).first();
          user_found = row !== null;
        } else { // local database
          for (let i = 0; i < authConfig.users_list.length; i++) {
            if (authConfig.users_list[i].username == username) {
              user_found = true;
              console.log("User Found");
              break;
            }
          }
        }
        if (!user_found) {
          if (username) event.waitUntil(tellAdmin('signins', `🙋 Tried to sign in with Google but is not on your list: ${username}\nFrom ${visitorFrom(request)}`));
          const response = new Response('', {});
          response.headers.set('Set-Cookie', `session=; path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
          response.headers.set('Refresh', '0; url=/login?error=Account+not+authorised');
          return response;
        }
        const current_time = Date.now(); // this results in a timestamp of the number of milliseconds since epoch.
        const session_time = current_time + 86400000 * authConfig.login_days;
        // kv_key is only defined when using KV database; use empty string for local/other DB modes
        const encryptedSession = `${await encryptString(username, 'session-user')}||${await encryptString(session_time.toString(), 'session-until')}`;
        if (authConfig.single_session) {
          await storePut(username + '_session', encryptedSession);
        }
        if (authConfig.ip_changed_action && user_ip) {
          await storePut(username + '_ip', user_ip);
        }
        event.waitUntil(signedIn(username, 'Google', request));
        const response = new Response('', {
          status: 302,
          headers: {
            'Location': '/',
            'Set-Cookie': `session=${encryptedSession}; path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${86400 * authConfig.login_days}`,
          }
        });
        return response;
      } else {
        const response = new Response('', { status: 302 });
        response.headers.set('Set-Cookie', `session=; path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
        response.headers.set('Location', '/login?error=Invalid+Token');
        return response;
      }
    } else if (authConfig.enable_login && request.method === 'POST' && path === '/login') {
      console.log("POST Request for Login");
      const formdata = await request.formData();
      const username = formdata.get('username');
      const password = formdata.get('password');
      // before counting: bots must not be able to use up someone's attempts
      if (turnstileOn(url) && !(await turnstilePassed(request, formdata.get('turnstile')))) {
        return new Response(JSON.stringify({ ok: false, message: CHECK_FAILED }), {
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        });
      }
      const lock_key = lockKey('user', request);
      const attempt = await countAttempt(lock_key);
      if (attempt.fails > LOCK_AFTER) {
        return new Response(JSON.stringify({ ok: false, message: lockMessage(attempt) }), {
          status: 200,
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        });
      }
      let user_found = false;
      if (login_database == 'kv') {
        // the lock counters share this namespace and are not accounts
        const kv_key = String(username).startsWith(LOCK_PREFIX) ? null : await ENV.get(username);
        if (kv_key !== null) {
          user_found = kv_key == password;
        }
      } else if (login_database == 'd1') {
        // Requires D1 binding named DB in wrangler.toml (Workers Paid plan)
        const row = await DB.prepare('SELECT password FROM users WHERE username = ?').bind(username).first();
        if (row) user_found = row.password === password;
      } else { // local database
        for (let i = 0; i < authConfig.users_list.length; i++) {
          if (authConfig.users_list[i].username == username && await passwordMatches(authConfig.users_list[i], password)) {
            user_found = true;
            break;
          }
        }
      }

      if (!user_found) {
        if (attempt.fails === LOCK_AFTER) event.waitUntil(tellAdmin('signins', `🔒 ${LOCK_AFTER} wrong passwords, locked for 15 minutes. Name tried: ${String(username).slice(0, 100)}\nFrom ${visitorFrom(request)}`));
        const message = attempt.fails >= LOCK_AFTER ? lockMessage(attempt) : 'Invalid username or password.';
        return new Response(JSON.stringify({ ok: false, message }), {
          status: 200,
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        });
      }
      await clearAttempts(lock_key);
      event.waitUntil(signedIn(String(username).slice(0, 100), 'a password', request));
      const current_time = Date.now();
      const session_time = current_time + 86400000 * authConfig.login_days;
      const encryptedSession = `${await encryptString(username, 'session-user')}||${await encryptString(session_time.toString(), 'session-until')}`;
      if (authConfig.single_session) {
        await storePut(username + '_session', encryptedSession);
      }
      if (authConfig.ip_changed_action && user_ip) {
        await storePut(username + '_ip', user_ip);
      }
      return new Response(JSON.stringify({ ok: true, redirect: '/' }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Set-Cookie': `session=${encryptedSession}; path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${86400 * authConfig.login_days}`,
        }
      });
    } else {
      // Validate session for all other requests (GET, POST API calls, etc.)
      const cookie = request.headers.get('cookie');
      if (cookie && cookie.includes('session=')) {
        const sessionMatch = cookie.match(/(?:^|;\s*)session=([^;]*)/);
        const session = sessionMatch ? sessionMatch[1].trim() : null;
        if (session == 'null' || session == '' || session == null) {
          if (request.method === 'POST') {
            return new Response(JSON.stringify({ ok: false, message: 'Session expired. Please log in again.' }), {
              status: 401,
              headers: { 'Content-Type': 'application/json; charset=utf-8' }
            });
          }
          return login(url);
        }
        let username;
        try {
          username = await decryptString(session.split('|')[0], 'session-user');
        } catch (_) {
          if (request.method === 'POST') {
            return new Response(JSON.stringify({ ok: false, message: 'Invalid session. Please log in again.' }), {
              status: 401,
              headers: { 'Content-Type': 'application/json; charset=utf-8' }
            });
          }
          return login(url);
        }
        if (authConfig.single_session) {
          const kv_session = await storeGet(username + '_session');
          if (kv_session != session) {
            const response = new Response('User Logged in Someplace Else!', {
              headers: { 'Set-Cookie': `session=; path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` }
            });
            response.headers.set("Refresh", "1; url=/login?error=User+Logged+in+Someplace+Else");
            return response;
          }
        }
        if (authConfig.ip_changed_action && user_ip) {
          const kv_ip = await storeGet(username + '_ip');
          if (kv_ip != user_ip) {
            const response = new Response('IP Changed! Login Required', {
              headers: { 'Set-Cookie': `session=; path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` }
            });
            response.headers.set("Refresh", "1; url=/login?error=IP+Changed+Login+Required");
            return response;
          }
        }
        let session_time;
        try {
          session_time = await decryptString(session.split('|')[2], 'session-until');
        } catch (_) {
          if (request.method === 'POST') {
            return new Response(JSON.stringify({ ok: false, message: 'Invalid session. Please log in again.' }), {
              status: 401,
              headers: { 'Content-Type': 'application/json; charset=utf-8' }
            });
          }
          return login(url);
        }
        const current_time = Date.now();
        if (!(Number(session_time) > current_time)) {
          const response = new Response('Session Expired!', {
            headers: { 'Set-Cookie': `session=; path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` }
          });
          response.headers.set("Refresh", "1; url=/login?error=Session+Expired");
          return response;
        }
        let user_found = false;
        if (login_database == 'kv') {
          const kv_key = await ENV.get(username);
          user_found = kv_key !== null && kv_key !== undefined;
        } else if (login_database == 'd1') {
          // Requires D1 binding named DB in wrangler.toml (Workers Paid plan)
          const row = await DB.prepare('SELECT username FROM users WHERE username = ?').bind(username).first();
          user_found = row !== null;
        } else { // local database
          for (let i = 0; i < authConfig.users_list.length; i++) {
            if (authConfig.users_list[i].username == username) {
              user_found = true;
              break;
            }
          }
        }
        if (!user_found) {
          const response = new Response('Invalid User! Something Wrong', {});
          response.headers.set('Set-Cookie', `session=; path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
          response.headers.set("Refresh", "1; url=/login?error=Invalid+User");
          return response;
        }
        signedUser = username;
      } else {
        if (request.method === 'POST') {
          return new Response(JSON.stringify({ ok: false, message: 'Authentication required. Please log in.' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json; charset=utf-8' }
          });
        }
        return login(url);
      }
    }
  }

  if (path === '/chat' || path.startsWith('/chat/')) return chat(request, url, signedUser);

  if (gds.length === 0) {
    for (let i = 0; i < authConfig.roots.length; i++) {
      const gd = new googleDrive(authConfig, i);
      await gd.init();
      gds.push(gd);
    }
    const tasks = [];
    gds.forEach(gd => {
      tasks.push(gd.initRootType());
    });
    for (const task of tasks) {
      await task;
    }
  }

  let gd;

  function redirectToIndexPage() {
    return new Response('', {
      status: 302,
      headers: {
        'Location': `${url.origin}/0:/`
      }
    });
  }

  if (region && blocked_region.includes(region.toUpperCase())) {
    return new Response(asn_blocked, {
      status: 403,
      headers: {
        "content-type": "text/html;charset=UTF-8",
      },
    });
  } else if (asn_servers && blocked_asn.includes(asn_servers)) {
    return new Response(asn_blocked, {
      headers: {
        'content-type': 'text/html;charset=UTF-8'
      },
      status: 403
    });
  } else if (path == '/' && url.searchParams.has('driveid')) {
    // Cross-drive ID lookup: /?driveid=GOOGLE_DRIVE_ID[&view=true]
    const raw_id = url.searchParams.get('driveid');
    const view_param = url.searchParams.get('view') || 'false';
    if (raw_id) {
      const target = await pathForId(url.origin, raw_id, view_param === 'true' ? '?a=view' : '');
      return target ? Response.redirect(target, 302) : notFound();
    }
    return new Response(homepage(), {
      status: 200,
      headers: { "content-type": "text/html;charset=UTF-8" },
    });
  } else if (path == '/findpath') {
    const id = url.searchParams.get('id');
    const view = url.searchParams.get('view') || 'false';
    if (!id) {
      return new Response(JSON.stringify({ error: 'Missing id parameter' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' }
      });
    }
    const target = await pathForId(url.origin, id, view === 'true' ? '?a=view' : '');
    return target ? Response.redirect(target, 302) : notFound();
  } else if (path == '/') {
    return new Response(homepage(), {
      status: 200,
      headers: {
        "content-type": "text/html;charset=UTF-8",
      },
    });
  } else if (path == '/fallback') {
    return new Response(html(0, {
      is_search_page: false,
      root_type: 1
    }), {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8'
      }
    });
  } else if (path.startsWith('/f/')) {
    return serveLink(request, url, user_ip);
  } else if (path.startsWith('/s/')) {
    return openShortLink(url, gds[0], user_ip);
  }

  if (authConfig['direct_link_protection']) {
    if (referer == null) {
      return new Response(directlink, {
        headers: {
          'content-type': 'text/html;charset=UTF-8'
        },
        status: 401
      });
    } else if (referer.includes(hostname)) {
      console.log("Refer Detected");
    } else {
      return new Response(directlink, {
        headers: {
          'content-type': 'text/html;charset=UTF-8'
        },
        status: 401
      });
    }
  }


  if (path.startsWith('/upload/')) return handleUpload(request, url, signedUser, event);
  if ((path === '/push/subscribe' || path === '/push/unsubscribe') && request.method === 'POST') return pushSubscribe(request, url);
  const command_reg = /^\/(?<num>\d+):(?<command>[a-zA-Z0-9]+)(\/.*)?$/g;
  const match = command_reg.exec(path);
  if (match) {
    const num = match.groups.num;
    const order = Number(num);
    if (order >= 0 && order < gds.length) {
      gd = gds[order];
    } else {
      return redirectToIndexPage();
    }
    //for (const r = gd.basicAuthResponse(request); r;) return r;
    const command = match.groups.command;
    if (command === 'upload' && request.method === 'POST') {
      return startUpload(request, url, gd, signedUser);
    } else if (command === 'search') {
      if (request.method === 'POST') {
        return handleSearch(request, gd, user_ip);
      } else {
        const params = url.searchParams;
        return new Response(html(gd.order, {
          q: (params.get("q") || '').replace(/'/g, "").replace(/"/g, ""),
          is_search_page: true,
          root_type: gd.root_type
        }), {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8'
          }
        });
      }
    } else if (command === 'recent') {
      if (request.method === 'POST') return handleSearch(request, gd, user_ip, true);
      return new Response(html(gd.order, { is_recent_page: true, root_type: gd.root_type }), {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
    } else if (command === 'id2path' && request.method === 'POST') {
      return handleId2Path(request, gd);
    } else if (command === 'fallback' && request.method === 'POST') {
      const formdata = await request.json();
      let id;
      try {
        id = await decryptString(formdata.id);
      } catch (_) {
        return new Response(JSON.stringify({ error: { message: 'Invalid ID' } }), {
          status: 400, headers: { 'Content-Type': 'application/json;charset=UTF-8' }
        });
      }
      const type = formdata.type;
      // an old link must not outlive the drive being hidden or removed
      const item = await gd.findItemById(id);
      if (!item || !item.id || !(await insideSite(gd, item))) return notFound();
      if (type && type == 'folder') {
        const page_token = formdata.page_token || null;
        const page_index = formdata.page_index || 0;
        const details = await gd._list_gdrive_files(id, page_token, page_index);
        const files = await Promise.all((details?.data?.files || []).map(async file => ({
          ...(await publicFile(file)),
          link: file.mimeType != 'application/vnd.google-apps.folder' ? await generateLink(file.id, user_ip, file.name) : undefined,
        })));
        return new Response(JSON.stringify({ nextPageToken: details?.nextPageToken || null, curPageIndex: Number(page_index) || 0, data: { files } }), {
          headers: { 'Content-Type': 'application/json;charset=UTF-8' }
        });
      }
      return new Response(JSON.stringify({ ...(await publicFile(item)), link: await generateLink(item.id, user_ip, item.name) }), {
        headers: { 'Content-Type': 'application/json;charset=UTF-8' }
      });
    } else if (command === 'details' && request.method === 'POST' && uiConfig.file_details) {
      return handleDetails(request, gd);
    } else if (command === 'shorten' && request.method === 'POST' && uiConfig.short_links && DB) {
      return handleShorten(request, gd);
    } else if (command === 'findpath' && request.method === 'GET') {
      return findId2Path(gd, url);
    } else if (command === 'quota' && request.method === 'GET' && uiConfig.show_quota) {
      const requestOption = await gd.requestOptions();
      const res = await fetch('https://www.googleapis.com/drive/v3/about?fields=storageQuota', requestOption);
      if (!res.ok) {
        return new Response(JSON.stringify({ error: 'Failed to fetch quota' }), {
          status: res.status,
          headers: { 'Content-Type': 'application/json;charset=UTF-8' }
        });
      }
      const data = await res.json();
      return new Response(JSON.stringify(data), {
        headers: { 'Content-Type': 'application/json;charset=UTF-8' }
      });
    }
  }



  const common_reg = /^\/\d+:\/.*$/g;
  try {
    if (!path.match(common_reg)) {
      return redirectToIndexPage();
    }
    const split = path.split("/");
    const order = Number(split[1].slice(0, -1));
    if (order >= 0 && order < gds.length) {
      gd = gds[order];
    } else {
      return redirectToIndexPage();
    }
  } catch (e) {
    return redirectToIndexPage();
  }

  //path = path.replace(gd.url_path_prefix, '') || '/';
  if (request.method == 'POST') {
    return apiRequest(request, gd, user_ip);
  }

  const action = url.searchParams.get('a');
  if (path.slice(-1) == '/' || action != null) {
    return new Response(html(gd.order, {
      root_type: gd.root_type
    }), {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8'
      }
    });
  } else {
    /*if (path.split('/').pop().toLowerCase() == ".password") {
      return  new Response("", {
        status: 404
      });
    }*/
    console.log(path);
    const file = await gd.get_single_file(path.replace(gd.url_path_prefix, ''));
    console.log(file);
    const range = request.headers.get('Range');
    const inline = 'true' === url.searchParams.get('inline');
    if (gd.root.protect_file_link && authConfig.enable_login) return login(url);
    if (!file || !file.id) {
      return new Response(not_found, { status: 404, headers: { 'content-type': 'text/html;charset=UTF-8' } });
    }
    return download(file.id, range, inline);

  }



}
// end handlerequest

function enQuery(data) {
  const ret = [];
  for (const d in data) {
    ret.push(encodeURIComponent(d) + '=' + encodeURIComponent(data[d]));
  }
  return ret.join('&');
}

async function getAccessToken() {
  if (authConfig.expires == undefined || authConfig.expires < Date.now()) {
    const obj = await fetchAccessToken();
    if (obj.access_token != undefined) {
      authConfig.accessToken = obj.access_token;
      authConfig.expires = Date.now() + 3500 * 1000;
    }
  }
  return authConfig.accessToken;
}

async function fetchAccessToken() {
  const url = "https://oauth2.googleapis.com/token";
  const headers = {
    'Content-Type': 'application/x-www-form-urlencoded'
  };
  let post_data;
  if (authConfig.service_account && typeof authConfig.service_account_json != "undefined") {
    const jwttoken = await JSONWebToken.generateGCPToken(authConfig.service_account_json);
    post_data = {
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwttoken,
    };
  } else {
    post_data = {
      client_id: authConfig.client_id,
      client_secret: authConfig.client_secret,
      refresh_token: authConfig.refresh_token,
      grant_type: "refresh_token",
    };
  }

  const requestOption = {
    'method': 'POST',
    'headers': headers,
    'body': enQuery(post_data)
  };

  let response;
  for (let i = 0; i < 3; i++) {
    response = await fetch(url, requestOption);
    if (response.ok) {
      break;
    }
    await sleep(800 * (i + 1));
  }
  await noticeGoogle(response);
  if (!response.ok) {
    // Google's reason (e.g. invalid_grant); it never contains the credentials
    const reason = await response.json().catch(() => ({}));
    const detail = [reason.error, reason.error_description].filter(Boolean).join(': ');
    await alertAdmin('google-signin', `Google no longer accepts the site's sign-in (${detail || response.status}). Connect Google Drive again in Settings.`);
    throw new Error(`Google refused the sign in (${response.status}${detail ? ', ' + detail : ''}). Connect Google Drive again in Settings.`);
  }
  return await response.json();
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
// ── File links: /f/<token>/<file name> ──────────────────────────────────────
// The token is the data: version, last day, (with IP lock) a fingerprint of the
// visitor's address, and the file id, sealed with AES-GCM. The nonce is worked out
// from the contents, so a file has the same link all day and browsers can keep it.
// The name at the end is for players and download managers only, and is never read.
const DAY = 86400000;
const toBase64Url = bytes => btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromBase64Url = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const ipPrint = async ip => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip))).slice(0, 8);
const LINK_SEAL = new TextEncoder().encode('link');

async function sealLink(file_id, user_ip) {
  const last_day = Math.floor(Date.now() / DAY) + Number(authConfig.file_link_expiry);
  const address = authConfig['enable_ip_lock'] && user_ip ? await ipPrint(user_ip) : null;
  const id = new TextEncoder().encode(file_id);
  const data = new Uint8Array(5 + (address ? 8 : 0) + id.length);
  data[0] = address ? 2 : 1;
  new DataView(data.buffer).setUint32(1, last_day);
  if (address) data.set(address, 5);
  data.set(id, data.length - id.length);
  const nonce = Uint8Array.from((await genIntegrity('link-nonce|' + toBase64Url(data))).slice(0, 24).match(/../g), h => parseInt(h, 16));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, additionalData: LINK_SEAL }, await aesKey('encrypt'), data));
  const token = new Uint8Array(12 + sealed.length);
  token.set(nonce);
  token.set(sealed, 12);
  return toBase64Url(token);
}

// throws when the token was changed, or was made with another key
async function openLink(token) {
  const bytes = fromBase64Url(token);
  const data = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: LINK_SEAL }, await aesKey('decrypt'), bytes.slice(12)));
  const locked = data[0] === 2;
  return {
    last_day: new DataView(data.buffer).getUint32(1),
    address: locked ? data.slice(5, 13) : null,
    file: new TextDecoder().decode(data.slice(locked ? 13 : 5)),
  };
}

async function generateLink(file_id, user_ip, name) {
  // a name of only dots would be read as part of the address
  const shown = !name || /^\.+$/.test(name) ? 'file' : name;
  const safe = encodeURIComponent(shown).replace(/['()*!]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
  return `/f/${await sealLink(file_id, user_ip)}/${safe}`;
}

async function serveLink(request, url, user_ip) {
  const headers = { 'content-type': 'text/html;charset=UTF-8' };
  let link;
  try {
    link = await openLink(url.pathname.split('/')[2]);
  } catch (_) {
    return new Response('Invalid Request!', { status: 400, headers });
  }
  const today = Math.floor(Date.now() / DAY);
  if (today > link.last_day) return new Response('Link Expired!', { status: 401, headers });
  // a link made without the visitor's address does not pass once IP lock is on
  if (authConfig['enable_ip_lock'] && user_ip) {
    if (!link.address || toBase64Url(link.address) !== toBase64Url(await ipPrint(user_ip))) {
      return new Response('Invalid Request!', { status: 401, headers });
    }
  }
  const query = url.searchParams;
  const response = query.get('thumb') === '1'
    ? await thumbnail(link.file)
    : await download(link.file, request.headers.get('Range'), 'true' === query.get('inline'), query.get('fmt') || null);
  if (response.status !== 200 && response.status !== 206) return response;
  // the visitor's browser keeps the file for a day, never past the link's last day
  const kept = new Response(response.body, response);
  const left = Math.floor(((link.last_day + 1) * DAY - Date.now()) / 1000);
  kept.headers.set('Cache-Control', `private, max-age=${Math.max(0, Math.min(86400, left))}`);
  return kept;
}

// ── Short links: /s/<code>, kept in D1 ──────────────────────────────────────
// One per file, so visitors cannot fill the table with copies.
const SHORT_LETTERS = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function shortTable() {
  return DB.prepare('CREATE TABLE IF NOT EXISTS gdi_links (code TEXT PRIMARY KEY, file_id TEXT NOT NULL UNIQUE, name TEXT NOT NULL, expires INTEGER NOT NULL, hits INTEGER NOT NULL DEFAULT 0)').run();
}

async function handleShorten(request, gd) {
  const headers = { 'Content-Type': 'application/json;charset=UTF-8' };
  let id;
  try {
    id = await decryptString((await request.json()).id);
  } catch (_) {
    return new Response(JSON.stringify({ error: { message: 'Invalid ID' } }), { status: 400, headers });
  }
  const file = await gd.findItemById(id);
  if (!file || !file.id || file.mimeType === 'application/vnd.google-apps.folder' || !(await insideSite(gd, file))) return notFound();
  await shortTable();
  const code = Array.from(crypto.getRandomValues(new Uint8Array(7)), n => SHORT_LETTERS[n % SHORT_LETTERS.length]).join('');
  const expires = Date.now() + DAY * Number(authConfig.file_link_expiry);
  // asked for again: the same code, good for the full time once more
  const row = await DB.prepare('INSERT INTO gdi_links (code, file_id, name, expires) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(file_id) DO UPDATE SET name = ?3, expires = ?4 RETURNING code')
    .bind(code, file.id, file.name, expires).first();
  return new Response(JSON.stringify({ url: '/s/' + row.code }), { headers });
}

async function openShortLink(url, gd, user_ip) {
  const headers = { 'content-type': 'text/html;charset=UTF-8' };
  if (!uiConfig.short_links || !DB) return notFound();
  const code = url.pathname.slice(3);
  const row = await DB.prepare('SELECT file_id, expires FROM gdi_links WHERE code = ?').bind(code).first().catch(() => null);
  if (!row) return notFound();
  if (row.expires < Date.now()) return new Response('Link Expired!', { status: 401, headers });
  // a short link must not outlive the file, or its drive being taken off the site
  const file = await gd.findItemById(row.file_id);
  if (!file || !file.id || !(await insideSite(gd, file))) return notFound();
  await DB.prepare('UPDATE gdi_links SET hits = hits + 1 WHERE code = ?').bind(code).run();
  const host = uiConfig.second_domain_for_dl ? uiConfig.downloaddomain : url.origin;
  return new Response(null, { status: 302, headers: { Location: host + await generateLink(file.id, user_ip, file.name), 'Cache-Control': 'no-store' } });
}

async function apiRequest(request, gd, user_ip) {
  const url = new URL(request.url);
  let path = url.pathname;
  path = path.replace(gd.url_path_prefix, '') || '/';
  console.log("handling apirequest: " + path);
  const option = {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*'
    }
  };

  if (path.slice(-1) == '/') {
    const requestData = await request.json();
    const list_result = await gd.request_list_of_files(
      path,
      requestData.page_token || null,
      Number(requestData.page_index) || 0
    );

    if (authConfig['enable_password_file_verify']) {
      const password = await gd.password(path);
      // console.log("dir password", password);
      if (password && password.trim() !== requestData.password) {
        return new Response(JSON.stringify({ error: { code: 401, message: 'This folder needs a password.' } }), option);
      }
    }

    // a copy: the listing is cached and must keep the real ids
    const files = await Promise.all(list_result.data.files.map(async file => ({
      ...(await publicFile(file)),
      link: file.mimeType !== 'application/vnd.google-apps.folder' ? await generateLink(file.id, user_ip, file.name) : null,
    })));
    return new Response(JSON.stringify({ ...list_result, data: { ...list_result.data, files } }), {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json;charset=UTF-8'
      }
    });
  } else {
    const file_json = await gd.get_single_file(path);
    if (!file_json) {
      return new Response(JSON.stringify({ error: 'File not found' }), {
        status: 404,
        headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json;charset=UTF-8' }
      });
    }
    const encryptedFile = { ...(await publicFile(file_json)), link: await generateLink(file_json.id, user_ip, file_json.name) };
    return new Response(JSON.stringify(encryptedFile), {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json;charset=UTF-8'
      }
    });
  }
}

// deal with search
async function handleSearch(request, gd, user_ip = '', recent = false) {
  const option = {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Content-Type': 'application/json;charset=UTF-8'
    }
  };
  const requestData = await request.json();
  const q = requestData.q || '';
  const pageToken = requestData.page_token || null;
  const pageIndex = Number(requestData.page_index) || 0;
  if (q == '' && !recent) return new Response(JSON.stringify({
    "nextPageToken": null,
    "curPageIndex": 0,
    "data": {
      "files": []
    }
  }), option);
  const filters = { type: String(requestData.type || ''), time: String(requestData.time || ''), sort: String(requestData.sort || ''), inside: !!requestData.inside && !recent, recent };
  const searchResult = await gd.searchFilesinDrive(q, pageToken, pageIndex, filters);
  if (!searchResult.data || !searchResult.data.files) {
    return new Response(JSON.stringify({ nextPageToken: null, curPageIndex: 0, data: { files: [] } }), option);
  }
  // Google also finds files outside the listed drives: those are left out
  const budget = { left: 30 };
  const listed = [];
  for (const file of searchResult.data.files) {
    if (await insideSite(gd, file, budget)) listed.push(file);
  }
  searchResult.data.files = await Promise.all(listed.map(async (file) => {
    // rootIdx: the listed drive the file is in; -1 means: find it through its folders
    const driveIdx = file.driveId ? drive_list.indexOf(file.driveId) : -1;
    return {
      ...(await publicFile(file)),
      rootIdx: driveIdx,
      link: await generateLink(file.id, user_ip, file.name),
    };
  }));
  return new Response(JSON.stringify(searchResult), option);
}

async function handleId2Path(request, gd) {
  const option = {
    status: 200,
    headers: {
      "content-type": "application/json",
      "Access-Control-Allow-Origin": authConfig.cors_domain,
      "Access-Control-Allow-Methods": "GET,HEAD,POST,OPTIONS",
    }
  };
  try {
    const data = await request.json();
    const id = await decryptString(data.id);
    const result = await gd.findPathById(id);
    if (!result || !result[0]) {
      return new Response(JSON.stringify({ path: null }), { status: 404, headers: option.headers });
    }
    const [path, prefix] = result;
    const jsonpath = JSON.stringify({ path: '/' + prefix + ':' + path });
    console.log(jsonpath);
    return new Response(jsonpath, option);
  } catch (error) {
    console.log(error);
    const isBadInput = error.name === 'InvalidCharacterError' || error.message?.includes('atob') || error.message?.includes('base64');
    return new Response(JSON.stringify({ message: isBadInput ? 'Invalid encrypted ID' : 'Request Failed or Path Not Found' }), {
      status: isBadInput ? 400 : 500,
      headers: {
        "content-type": "application/json",
        "Access-Control-Allow-Origin": authConfig.cors_domain,
        "Access-Control-Allow-Methods": "GET,HEAD,POST,OPTIONS",
      }
    });
  }
}

async function findId2Path(gd, url) {
  const id = url.searchParams.get('id');
  const view = url.searchParams.get('view') || 'false';
  if (!id) {
    return new Response(JSON.stringify({ error: 'Missing id parameter' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json;charset=UTF-8' }
    });
  }
  const target = await pathForId(url.origin, id, view === 'true' ? '?a=view' : '', gd.order);
  return target ? Response.redirect(target, 302) : notFound();
}

/*async function findItemById(gd, id) {
  console.log(id)
  const is_user_drive = this.root_type === DriveFixedTerms.gd_root_type.user_drive;
  let url = `https://www.googleapis.com/drive/v3/files/${id}?fields=${DriveFixedTerms.default_file_fields}${is_user_drive ? '' : '&supportsAllDrives=true'}`;
  let requestOption = await gd.requestOptions();
  let res = await fetch(url, requestOption);
  return await res.json();
}*/

// Only files inside a drive that the site lists are ever served. The Google
// account can usually reach far more than that.
const inside_cache = new Map(); // folder id -> inside or not

function listedRoots() {
  const ids = new Set(), drives = new Set();
  for (const root of authConfig.roots) {
    if (root.id === 'root' || root.type === 'root') ids.add(authConfig.user_drive_real_root_id);
    else ids.add(root.id);
    if (root.type !== 'folder' && root.type !== 'root') drives.add(root.id);
  }
  ids.delete(undefined);
  drives.delete('root');
  return { ids, drives };
}

// file needs id, driveId and parents. budget limits the lookups one request may make.
async function insideSite(gd, file, budget = { left: 40 }) {
  const { ids, drives } = listedRoots();
  const visited = [];
  let current = file;
  let inside = false;
  for (let depth = 0; current && depth < 30; depth++) {
    if (ids.has(current.id) || (current.driveId && drives.has(current.driveId))) { inside = true; break; }
    const parent = current.parents?.[0];
    if (!parent) break;
    if (ids.has(parent)) { inside = true; break; }
    if (inside_cache.has(parent)) { inside = inside_cache.get(parent); break; }
    if (budget.left-- <= 0) return false; // unknown counts as outside, and is not remembered
    visited.push(parent);
    current = await gd.findItemById(parent);
  }
  if (inside_cache.size > 5000) inside_cache.clear();
  visited.forEach(id => inside_cache.set(id, inside));
  return inside;
}

// the address of a listed drive itself, or of something inside one; null for anything else
async function pathForId(origin, id, suffix, first = 0) {
  if (!/^[\w-]+$/.test(id)) return null;
  const listed = authConfig.roots.findIndex(root => root.id === id);
  if (listed >= 0) return `${origin}/${listed}:/`;
  const order = [...gds.keys()].sort((a, b) => (b === first) - (a === first));
  for (const i of order) {
    try {
      const result = await gds[i].findPathById(id);
      if (result && result[0]) return `${origin}/${result[1] ?? i}:${result[0]}${suffix}`;
    } catch (_) {}
  }
  return null;
}

const notFound = () => new Response(JSON.stringify({ error: 'File not found' }), {
  status: 404,
  headers: { 'Content-Type': 'application/json;charset=UTF-8' }
});

// what leaves the server about a file: never a Google id
async function publicFile(file) {
  const { id, thumbnailLink, ...rest } = file;
  delete rest.driveId;
  delete rest.parents;
  delete rest.shortcutDetails;
  delete rest.trashed;
  // some Google thumbnail addresses carry the file id in them
  if (thumbnailLink && !thumbnailLink.includes(id) && !/[?&]id=/.test(thumbnailLink)) rest.thumbnailLink = thumbnailLink;
  return { ...rest, id: await encryptString(id) };
}

// What the Details panel may show. Owners, editors, permissions, the original
// file name and a photo's GPS position are never asked for.
const DETAIL_FIELDS = 'id,parents,driveId,mimeType,size,createdTime,modifiedTime,description,md5Checksum,sha1Checksum,sha256Checksum,' +
  'imageMediaMetadata(width,height,rotation,time,cameraMake,cameraModel,lens,exposureTime,aperture,isoSpeed,focalLength),' +
  'videoMediaMetadata(width,height,durationMillis)';

async function handleDetails(request, gd) {
  const headers = { 'Content-Type': 'application/json;charset=UTF-8' };
  let id;
  try {
    id = await decryptString((await request.json()).id);
  } catch (_) {
    return new Response(JSON.stringify({ error: { message: 'Invalid ID' } }), { status: 400, headers });
  }
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?fields=${DETAIL_FIELDS}&supportsAllDrives=true`, await gd.requestOptions());
  const file = res.ok ? await res.json() : null;
  if (!file || !file.id || !(await insideSite(gd, file))) return notFound();
  delete file.id;
  delete file.parents;
  delete file.driveId;
  return new Response(JSON.stringify(file), { headers });
}

// text placed inside quotes in a Drive query: backslashes first, then quotes
const queryText = text => text.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

// start of class googleDrive
class googleDrive {
  constructor(authConfig, order) {
    this.order = order;
    this.root = authConfig.roots[order];
    this.root.protect_file_link = this.root.protect_file_link || false;
    this.url_path_prefix = `/${order}:`;
    this.authConfig = authConfig;
    this.paths = [];
    this.files = [];
    this.passwords = [];
    this.paths["/"] = this.root['id'];
  }
  async init() {
    await getAccessToken();
    if (authConfig.user_drive_real_root_id) return;
    const root_obj = await (gds[0] || this).findItemById('root');
    if (root_obj && root_obj.id) {
      authConfig.user_drive_real_root_id = root_obj.id;
    }
  }

  async initRootType() {
    const root_id = this.root['id'];
    const types = DriveFixedTerms.gd_root_type;
    const explicit_type = this.root.type;
    if (explicit_type === 'shared_drive') {
      this.root_type = types.share_drive;
      return;
    }
    if (explicit_type === 'root' || explicit_type === 'folder') {
      this.root_type = types.user_drive;
      return;
    }
    // fallback: auto-detect (legacy configs without explicit type)
    if (root_id === 'root' || root_id === authConfig.user_drive_real_root_id) {
      this.root_type = types.user_drive;
    } else {
      this.root_type = types.share_drive;
    }
  }


  async get_single_file(path) {
    if (typeof this.files[path] == 'undefined') {
      this.files[path] = await this.get_single_file_api(path);
    }
    return this.files[path];
  }

  async get_single_file_api(path) {
    const arr = path.split('/');
    let name = arr.pop();
    name = queryText(decodeURIComponent(name));
    const dir = arr.join('/') + '/';
    console.log("try " + name, dir);
    const parent = await this.findPathId(dir);
    console.log("try " + parent);
    let url = 'https://www.googleapis.com/drive/v3/files';
    const params = {
      'includeItemsFromAllDrives': true,
      'supportsAllDrives': true
    };
    params.q = `'${parent}' in parents and name = '${name}' and trashed = false`;
    params.fields = "files(id, name, mimeType, size ,createdTime, modifiedTime, iconLink, thumbnailLink, driveId, fileExtension, shortcutDetails)";
    url += '?' + enQuery(params);
    const requestOption = await this.requestOptions();
    let response;
    for (let i = 0; i < 3; i++) {
      response = await fetch(url, requestOption);
      if (response.ok) {
        break;
      }
      await sleep(800 * (i + 1));
    }
    await noticeGoogle(response);
    if (!response.ok) return undefined;
    const obj = await response.json();
    const found = obj.files && (obj.files.find(f => f.mimeType !== SHORTCUT) || obj.files[0]);
    if (!found || found.mimeType !== SHORTCUT) return found;
    const target = await this.shortcutTarget(found.shortcutDetails);
    return target ? { ...target, name: found.name } : undefined;
  }

  async request_list_of_files(path, page_token = null, page_index = 0) {
    if (this.path_children_cache == undefined) {
      // { <path> :[ {nextPageToken:'',data:{}}, {nextPageToken:'',data:{}} ...], ...}
      this.path_children_cache = {};
    }

    if (this.path_children_cache[path] &&
      this.path_children_cache[path][page_index] &&
      this.path_children_cache[path][page_index].data
    ) {
      const child_obj = this.path_children_cache[path][page_index];
      return {
        nextPageToken: child_obj.nextPageToken || null,
        curPageIndex: page_index,
        data: child_obj.data
      };
    }

    const id = await this.findPathId(path);
    const result = await this._list_gdrive_files(id, page_token, page_index);
    const data = result.data;
    if (result.nextPageToken && data.files) {
      if (!Array.isArray(this.path_children_cache[path])) {
        this.path_children_cache[path] = [];
      }
      this.path_children_cache[path][Number(result.curPageIndex)] = {
        nextPageToken: result.nextPageToken,
        data: data
      };
    }

    return result;
  }

  // listing files usign google drive api
  async _list_gdrive_files(parent, page_token = null, page_index = 0) {

    if (parent == undefined || parent == null) {
      return { nextPageToken: null, curPageIndex: page_index, data: { files: [] } };
    }
    let obj;
    const params = {
      'includeItemsFromAllDrives': true,
      'supportsAllDrives': true
    };
    params.q = `'${parent}' in parents and trashed = false AND name !='.password' and mimeType != 'application/vnd.google-apps.form' and mimeType != 'application/vnd.google-apps.site'`;
    params.orderBy = 'folder, name, modifiedTime desc';
    params.fields = "nextPageToken, files(id, name, mimeType, size, modifiedTime, driveId, kind, fileExtension, shortcutDetails)";
    params.pageSize = this.authConfig.files_list_page_size;

    if (page_token) {
      params.pageToken = page_token;
    }
    let url = 'https://www.googleapis.com/drive/v3/files';
    url += '?' + enQuery(params);
    const requestOption = await this.requestOptions();
    let response;
    for (let i = 0; i < 3; i++) {
      response = await fetch(url, requestOption);
      if (response.ok) {
        break;
      }
      await sleep(800 * (i + 1));
    }
    await noticeGoogle(response);
    obj = await response.json();
    if (!obj.files) obj.files = [];
    obj.files = await this.followShortcuts(obj.files);

    return {
      nextPageToken: obj.nextPageToken || null,
      curPageIndex: page_index,
      data: obj
    };
  }

  // What a shortcut points to, only if that is inside a listed drive: a shortcut must not
  // publish anything the site does not already show. null for everything else.
  async shortcutTarget(to, budget) {
    if (!to || !to.targetId) return null;
    const target = await this.findItemById(to.targetId);
    return target && !target.trashed && await insideSite(this, target, budget) ? target : null;
  }

  // Each shortcut needs its target looked up to be checked, and a Worker may make a limited
  // number of requests: past that, and for targets that cannot be checked, it is left out.
  // One at a time, so a folder already walked is remembered for the next.
  async followShortcuts(files) {
    if (!files.some(f => f.mimeType === SHORTCUT)) return files;
    let lookups = 25;
    const budget = { left: 15 };
    const out = [];
    for (const file of files) {
      if (file.mimeType !== SHORTCUT) { out.push(file); continue; }
      const target = lookups-- > 0 ? await this.shortcutTarget(file.shortcutDetails, budget) : null;
      if (target) out.push({ id: target.id, name: file.name, mimeType: target.mimeType, size: target.size, fileExtension: target.fileExtension, modifiedTime: target.modifiedTime, shortcut: true });
    }
    const folder = f => f.mimeType === DriveFixedTerms.folder_mime_type ? 0 : 1;
    return out.sort((x, y) => folder(x) - folder(y));
  }

  async password(path) {
    if (this.passwords[path] !== undefined) {
      return this.passwords[path];
    }

    const file = await this.get_single_file(path + '.password');
    if (file == undefined) {
      this.passwords[path] = null;
    } else {
      const url = `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`;
      const requestOption = await this.requestOptions();
      const response = await this.fetch200(url, requestOption);
      this.passwords[path] = await response.text();
    }

    return this.passwords[path];
  }

  async searchFilesinDrive(origin_keyword, page_token = null, page_index = 0, filters = {}) {
    const types = DriveFixedTerms.gd_root_type;
    const is_user_drive = this.root_type === types.user_drive;
    const is_share_drive = this.root_type === types.share_drive;
    const empty_result = {
      nextPageToken: null,
      curPageIndex: page_index,
      data: null
    };

    if (!is_user_drive && !is_share_drive) {
      return empty_result;
    }
    const keyword = SearchFunction.formatSearchKeyword(origin_keyword);
    if (!keyword && !filters.recent) {
      return empty_result;
    }
    const words = keyword.split(/\s+/);
    // "inside" also looks at the text in documents; Google then orders by relevance itself
    const field = filters.inside ? 'fullText' : 'name';
    const name_search_str = `${field} contains '${words.join(`' AND ${field} contains '`)}'`;
    const params = {};
    if (is_user_drive) {
      if (authConfig.search_all_drives) {
        params.corpora = 'allDrives';
        params.includeItemsFromAllDrives = true;
        params.supportsAllDrives = true;
      } else {
        params.corpora = 'user';
      }
    }
    if (is_share_drive) {
      if (authConfig.search_all_drives) {
        params.corpora = 'allDrives';
      } else {
        params.corpora = 'drive';
        params.driveId = this.root.id;
      }
      params.includeItemsFromAllDrives = true;
      params.supportsAllDrives = true;
    }
    if (page_token) {
      params.pageToken = page_token;
    }
    params.q = `trashed = false AND mimeType != 'application/vnd.google-apps.shortcut' and mimeType != 'application/vnd.google-apps.form' and mimeType != 'application/vnd.google-apps.site' AND name !='.password' AND (${name_search_str})`;
    if (filters.recent) params.q = `trashed = false AND mimeType != '${SHORTCUT}' and mimeType != 'application/vnd.google-apps.folder' and mimeType != 'application/vnd.google-apps.form' and mimeType != 'application/vnd.google-apps.site' AND name !='.password'`;
    const kind = pick(SEARCH_TYPES, filters.type);
    if (kind) params.q += ` AND (${kind.join(' or ')})`;
    const days = pick(SEARCH_DAYS, filters.time);
    if (days) {
      // whole days, so the next page asks Google the same question as the first
      const since = new Date(Math.floor(Date.now() / 86400000 - days) * 86400000).toISOString();
      params.q += ` AND modifiedTime > '${since}'`;
    }
    params.fields = "nextPageToken, files(id, driveId, parents, name, mimeType, size , modifiedTime, createdTime, fileExtension)";
    params.pageSize = this.authConfig.search_result_list_page_size;
    if (filters.recent) params.orderBy = 'createdTime desc';
    else if (!filters.inside) params.orderBy = pick(SEARCH_ORDER, filters.sort) || SEARCH_ORDER.name;

    let url = 'https://www.googleapis.com/drive/v3/files';
    url += '?' + enQuery(params);
    const requestOption = await this.requestOptions();
    let response;
    for (let i = 0; i < 3; i++) {
      response = await fetch(url, requestOption);
      if (response.ok) {
        break;
      }
      await sleep(800 * (i + 1));
    }
    await noticeGoogle(response);
    if (!response.ok) {
      return { nextPageToken: null, curPageIndex: page_index, data: { files: [] } };
    }
    const res_obj = await response.json();

    return {
      nextPageToken: res_obj.nextPageToken || null,
      curPageIndex: page_index,
      data: res_obj
    };
  }

  async findParentFilesRecursion(child_id, drive_index_no, contain_myself = true) {
    const gd = this;
    const gd_root_id = gd.root.id;
    const user_drive_real_root_id = authConfig.user_drive_real_root_id;
    const is_user_drive = gd.root_type === DriveFixedTerms.gd_root_type.user_drive;
    const target_top_id = is_user_drive && gd.root.type !== 'folder' ? user_drive_real_root_id : gd_root_id;
    const parent_files = [];
    let meet_top = false;
    async function addItsFirstParent(file_obj) {
      if (!file_obj) return;
      if (!file_obj.parents) return null;
      if (file_obj.parents.length < 1) return;
      const p_ids = file_obj.parents;
      if (p_ids && p_ids.length > 0) {
        const first_p_id = p_ids[0];
        console.log(first_p_id);
        if (drive_list.includes(first_p_id) || first_p_id === target_top_id) {
          meet_top = true;
          drive_index_no = first_p_id === target_top_id ? gd.order : drive_list.indexOf(first_p_id);
          return drive_index_no;
        }
        const p_file_obj = await gd.findItemById(first_p_id);
        if (p_file_obj && p_file_obj.id) {
          parent_files.push(p_file_obj);
          await addItsFirstParent(p_file_obj);
        }
      }
      return drive_index_no;
    }

    const child_obj = await gd.findItemById(child_id);
    if (contain_myself) {
      parent_files.push(child_obj);
    }
    await addItsFirstParent(child_obj);
    console.log("parents -- " + JSON.stringify(parent_files));
    return meet_top ? [parent_files, drive_index_no] : null;
  }

  async findPathById(child_id) {
    let p_files;
    let drive_index_no = 0;
    try {
      [p_files, drive_index_no] = await this.findParentFilesRecursion(child_id);
    } catch (error) {
      return null;
    }

    if (!p_files || p_files.length < 1) return '';

    const cache = [];
    // Cache the path and id of each level found
    p_files.forEach((value, idx) => {
      const is_folder = idx === 0 ? (p_files[idx].mimeType === DriveFixedTerms.folder_mime_type) : true;
      let path = '/' + p_files.slice(idx).map(it => encodeURIComponent(it.name)).reverse().join('/');
      if (is_folder) path += '/';
      cache.push({
        id: p_files[idx].id,
        path: path
      });
    });
    return [cache[0].path, drive_index_no];
  }

  async findItemById(id) {
    const url = `https://www.googleapis.com/drive/v3/files/${id}?fields=${DriveFixedTerms.default_file_fields}&supportsAllDrives=true`;
    const requestOption = await this.requestOptions();
    const res = await fetch(url, requestOption);
    if (!res.ok) return null;
    return await res.json();
  }

  async findPathId(path) {
    let c_path = '/';
    let c_id = this.paths[c_path];

    const arr = path.replace(/^\/+|\/+$/g, '').split('/');
    for (const name of arr) {
      c_path += name + '/';

      if (typeof this.paths[c_path] == 'undefined') {
        const id = await this._findDirId(c_id, name);
        this.paths[c_path] = id;
      }

      c_id = this.paths[c_path];
      if (c_id == undefined || c_id == null) {
        break;
      }
    }
    console.log('findPathId: ', path, c_id);
    return this.paths[path];
  }

  async _findDirId(parent, name) {
    name = queryText(decodeURIComponent(name));
    if (parent == undefined) {
      return null;
    }

    let url = 'https://www.googleapis.com/drive/v3/files';
    const params = {
      'includeItemsFromAllDrives': true,
      'supportsAllDrives': true
    };
    params.q = `'${parent}' in parents and (mimeType = 'application/vnd.google-apps.folder' or mimeType = '${SHORTCUT}') and name = '${name}'  and trashed = false`;
    params.fields = "nextPageToken, files(id, name, mimeType, shortcutDetails)";
    url += '?' + enQuery(params);
    const requestOption = await this.requestOptions();
    let response;
    for (let i = 0; i < 3; i++) {
      response = await fetch(url, requestOption);
      if (response.ok) {
        break;
      }
      await sleep(800 * (i + 1));
    }
    await noticeGoogle(response);
    if (!response.ok) return null;
    const obj = await response.json();
    if (!obj.files || obj.files[0] == undefined) {
      return null;
    }
    // a folder of that name, or a shortcut to one
    const folder = obj.files.find(f => f.mimeType === DriveFixedTerms.folder_mime_type);
    if (folder) return folder.id;
    const link = obj.files.find(f => f.shortcutDetails && f.shortcutDetails.targetMimeType === DriveFixedTerms.folder_mime_type);
    const target = link && await this.shortcutTarget(link.shortcutDetails);
    return target ? target.id : null;
  }

  /*async getAccessToken() {
    console.log("accessToken");
    if (this.authConfig.expires == undefined || this.authConfig.expires < Date.now()) {
      const obj = await fetchAccessToken();
      if (obj.access_token != undefined) {
        this.authConfig.accessToken = obj.access_token;
        this.authConfig.expires = Date.now() + 3500 * 1000;
      }
    }
    return this.authConfig.accessToken;
  }*/

  /*async fetchAccessToken() {
    console.log("fetchAccessToken");
    const url = "https://oauth2.googleapis.com/token";
    const headers = {
      'Content-Type': 'application/x-www-form-urlencoded'
    };
    var post_data;
    if (this.authConfig.service_account && typeof this.authConfig.service_account_json != "undefined") {
      const jwttoken = await JSONWebToken.generateGCPToken(this.authConfig.service_account_json);
      post_data = {
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: jwttoken,
      };
    } else {
      post_data = {
        client_id: this.authConfig.client_id,
        client_secret: this.authConfig.client_secret,
        refresh_token: this.authConfig.refresh_token,
        grant_type: "refresh_token",
      };
    }

    let requestOption = {
      'method': 'POST',
      'headers': headers,
      'body': enQuery(post_data)
    };

    let response;
    for (let i = 0; i < 3; i++) {
      response = await fetch(url, requestOption);
      if (response.ok) {
        break;
      }
      await sleep(800 * (i + 1));
    }
    await noticeGoogle(response);
    return await response.json();
  }*/

  async fetch200(url, requestOption) {
    let response;
    for (let i = 0; i < 3; i++) {
      response = await fetch(url, requestOption);
      if (response.ok) {
        break;
      }
      await sleep(800 * (i + 1));
    }
    await noticeGoogle(response);
    return response;
  }

  async requestOptions(headers = {}, method = 'GET') {
    const Token = await this._getAccessToken();
    headers['authorization'] = 'Bearer ' + Token;
    return {
      'method': method,
      'headers': headers
    };
  }

  // Returns an access token: per-drive creds if configured, else global
  async _getAccessToken() {
    const c = this.root.client_id && this.root.client_secret && this.root.refresh_token
      ? this.root
      : (this.root.service_account && this.root.service_account_json ? this.root : null);
    if (!c) return getAccessToken();
    // Per-drive token cache stored on the instance
    if (this._token_expiry && this._token_expiry > Date.now()) return this._access_token;
    const url = 'https://oauth2.googleapis.com/token';
    const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
    let post_data;
    if (c.service_account && c.service_account_json) {
      const jwttoken = await JSONWebToken.generateGCPToken(c.service_account_json);
      post_data = { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwttoken };
    } else {
      post_data = { client_id: c.client_id, client_secret: c.client_secret, refresh_token: c.refresh_token, grant_type: 'refresh_token' };
    }
    let response;
    for (let i = 0; i < 3; i++) {
      response = await fetch(url, { method: 'POST', headers, body: enQuery(post_data) });
      if (response.ok) break;
      await sleep(800 * (i + 1));
    }
    if (!response.ok) {
      throw new Error(`Per-drive token fetch failed with status ${response.status}`);
    }
    const obj = await response.json();
    if (!obj.access_token) {
      throw new Error('Per-drive token response missing access_token');
    }
    this._access_token = obj.access_token;
    this._token_expiry = Date.now() + 3500 * 1000;
    return this._access_token;
  }


  /*sleep(ms) {
    return new Promise(function(resolve, reject) {
      let i = 0;
      setTimeout(function() {
        console.log('sleep' + ms);
        i++;
        if (i >= 2) reject(new Error('i>=2'));
        else resolve(i);
      }, ms);
    })
  }*/
}
// end of class googleDrive
let drive = null; // the first drive, used for downloads
// Headers that let other sites read file downloads (only when enable_cors_file_down is true)
function corsFileHeaders() {
  return {
    'Access-Control-Allow-Origin': authConfig.cors_domain,
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Range',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Content-Disposition, Accept-Ranges',
    'Access-Control-Max-Age': '86400',
  };
}

function addCorsFileHeaders(headers) {
  if (!authConfig.enable_cors_file_down) {
    // off means off: also drop any CORS header that came with the upstream answer
    for (const name of [...headers.keys()]) {
      if (name.startsWith('access-control-')) headers.delete(name);
    }
    return;
  }
  for (const [name, value] of Object.entries(corsFileHeaders())) headers.set(name, value);
}

// A file shown in the browser comes from this site's own address. Without these headers a
// stored HTML or SVG file would run its scripts here, with the visitor's sign-in.
function guardInline(headers) {
  headers.set('X-Content-Type-Options', 'nosniff');
  if (!/^application\/pdf\b/i.test(headers.get('Content-Type') || '')) headers.set('Content-Security-Policy', 'sandbox');
}

async function thumbnail(id) {
  if (!drive) drive = new googleDrive(authConfig, 0);
  const options = await drive.requestOptions();
  const meta = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?fields=thumbnailLink&supportsAllDrives=true`, options);
  const link = meta.ok && (await meta.json()).thumbnailLink;
  const image = link && await fetch(link.replace(/=s\d+$/, '=s400'), options);
  if (!image || !image.ok || !/^image\//.test(image.headers.get('Content-Type') || '')) return new Response('No thumbnail', { status: 404 });
  return new Response(image.body, {
    headers: { 'Content-Type': image.headers.get('Content-Type'), 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': 'sandbox' }
  });
}

async function download(id, range = '', inline, exportFmt = null) {
  // Short-circuit: if this is the primary domain and downloads go through a secondary domain,
  // serve the "downloads disabled" page immediately — no Google API call needed.
  if (uiConfig.second_domain_for_dl === true) {
    let res = await fetch(cdn_base + '/assets/disable_download.html');
    return new Response(await res.text(), {
      headers: { "content-type": "text/html;charset=UTF-8" },
    });
  }
  if (!drive) drive = new googleDrive(authConfig, 0);
  const requestOption = await drive.requestOptions();
  const file = await drive.findItemById(id);
  if (!file || !file.name) {
    return new Response(`{"error":"Unable to Find this File, Try Again."}`, {
      status: 404,
      headers: {
        "content-type": "application/json",
        "Access-Control-Allow-Origin": authConfig.cors_domain,
      }
    });
  }
  // Handle Google Workspace files via the export API
  const exportEntry = GDOC_EXPORT_FORMATS[file.mimeType];
  if (exportEntry) {
    const targetFmt = exportFmt
      ? exportEntry.formats.find(f => f.ext === exportFmt) || exportEntry.formats[0]
      : exportEntry.formats[0];
    const exportUrl = `https://www.googleapis.com/drive/v3/files/${id}/export?mimeType=${encodeURIComponent(targetFmt.mime)}`;
    const res = await fetch(exportUrl, requestOption);
    if (!res.ok) {
      await noticeGoogle(res);
      console.log(await res.text());
      return new Response('Google Drive could not export this file.', { status: res.status, headers: { "content-type": "text/plain;charset=UTF-8" } });
    }
    const exportRes = new Response(res.body, res);
    const exportName = `${file.name}.${targetFmt.ext}`;
    exportRes.headers.set("Content-Disposition", inline ? 'inline' : `attachment; filename*=UTF-8''${encodeURIComponent(exportName)}`);
    exportRes.headers.set("Content-Type", targetFmt.mime);
    guardInline(exportRes.headers);
    addCorsFileHeaders(exportRes.headers);
    return exportRes;
  }
  const url = `https://www.googleapis.com/drive/v3/files/${id}?alt=media`;
  if (range) requestOption.headers['Range'] = range;
  let res;
  for (let i = 0; i < 3; i++) {
    res = await fetch(url, requestOption);
    if (res.ok) {
      break;
    }
    await sleep(800 * (i + 1));
  }
  if (res.ok) {
    const {
      headers
    } = res = new Response(res.body, res);
    headers.set("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`);
    // a partial (206) answer already carries the length of its own part
    if (res.status === 200) headers.set("Content-Length", file.size);
    addCorsFileHeaders(headers);
    inline === true && headers.set('Content-Disposition', 'inline');
    guardInline(headers);
    // lets the PDF viewer fetch only the pages being read
    headers.set('Accept-Ranges', 'bytes');
    return res;
  } else if (res.status == 404) {
    return new Response(not_found, {
      status: 404,
      headers: {
        "content-type": "text/html;charset=UTF-8",
      },
    });
  } else {
    await noticeGoogle(res);
    console.log(await res.text());
    return new Response('Google Drive could not send this file. Try again later.', {
      status: res.status,
      headers: { "content-type": "text/plain;charset=UTF-8" }
    });
  }
}


function decodeJwtToken(token) {
  const base64Url = token.split('.')[1];
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
    return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
  }).join(''));

  return JSON.parse(jsonPayload);
}

// ============================================================================
// MANAGED MODE — set up at /admin, settings written into this script
// ============================================================================
// A script with no Google credentials written into it is "managed":
//   - the admin fills in the setup at /admin and presses Process
//   - the Worker downloads the release, writes the settings into the
//     EMBEDDED_CONFIG line near the top, and uploads itself
//   - secrets are Worker secrets (never written into the code, never shown again)
//   - a copy of the other settings stays in D1 for the admin page, and is used
//     if a plain redeploy put a script without EMBEDDED_CONFIG back
// A script with credentials written into it (script generator, hand edited)
// ignores all of this.

const file_has_credentials = Boolean(authConfig.client_id || authConfig.refresh_token || authConfig.service_account_json);
const D1_TTL = 30 * 1000;
let d1_settings = null;
let d1_read_at = 0;
let applied_signature = '';

function isManaged() {
  return !file_has_credentials && Boolean(EMBEDDED_CONFIG || DB);
}

async function dbGet(key) {
  if (!DB) return null;
  const row = await DB.prepare('SELECT value FROM gdi_settings WHERE key = ?').bind(key).first().catch(() => null);
  return row ? row.value : null;
}

async function dbPut(key, value) {
  if (!DB) return;
  await DB.prepare('CREATE TABLE IF NOT EXISTS gdi_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)').run();
  await DB.prepare('INSERT INTO gdi_settings (key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = ?2').bind(key, value).run();
}

// Session and IP records: D1, or the KV namespace of older installs
const storeGet = key => (DB ? dbGet(key) : ENV.get(key));
const storePut = (key, value) => (DB ? dbPut(key, value) : ENV.put(key, value));

// ── Login lock ──────────────────────────────────────────────────────────────
// 5 wrong passwords lock that login for 15 minutes, counted per visitor address
// so that a stranger's guesses do not lock the owner out.
const LOCK_AFTER = 5;
const LOCK_TIME = 15 * 60 * 1000;
const LOCK_PREFIX = 'gdi_lock:';
const memory_locks = new Map(); // only for installs with neither D1 nor KV

function lockKey(kind, request) {
  let ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  // one IPv6 connection owns a whole /64, so count that as one visitor
  if (ip.includes(':')) {
    const [head, tail] = ip.split('::');
    const groups = head ? head.split(':') : [];
    if (tail !== undefined) {
      const end = tail ? tail.split(':') : [];
      while (groups.length + end.length < 8) groups.push('0');
      groups.push(...end);
    }
    ip = groups.slice(0, 4).join(':');
  }
  return `${LOCK_PREFIX}${kind}:${ip}`;
}

// Counts the attempt before the password is checked, so that guesses sent at the
// same moment cannot all slip in. A right password clears the count.
async function countAttempt(key) {
  const now = Date.now();
  if (DB) {
    await DB.prepare('CREATE TABLE IF NOT EXISTS gdi_logins (key TEXT PRIMARY KEY, fails INTEGER NOT NULL, until INTEGER NOT NULL)').run();
    return DB.prepare(`INSERT INTO gdi_logins (key, fails, until) VALUES (?1, 1, ?3)
      ON CONFLICT(key) DO UPDATE SET
        fails = CASE WHEN until <= ?2 THEN 1 ELSE fails + 1 END,
        until = CASE WHEN until <= ?2 OR fails < ${LOCK_AFTER} THEN ?3 ELSE until END
      RETURNING fails, until`).bind(key, now, now + LOCK_TIME).first();
  }
  const kv = ENV && ENV.get ? ENV : null;
  let entry = kv ? JSON.parse((await kv.get(key)) || 'null') : memory_locks.get(key);
  if (!entry || entry.until <= now) entry = { fails: 0, until: 0 };
  entry.fails += 1;
  if (entry.fails <= LOCK_AFTER) entry.until = now + LOCK_TIME;
  if (kv) await kv.put(key, JSON.stringify(entry), { expirationTtl: LOCK_TIME / 1000 });
  else memory_locks.set(key, entry);
  return entry;
}

async function clearAttempts(key) {
  if (DB) await DB.prepare('DELETE FROM gdi_logins WHERE key = ?').bind(key).run();
  else if (ENV && ENV.get) await ENV.delete(key);
  else memory_locks.delete(key);
}

function lockMessage(attempt) {
  const minutes = Math.max(1, Math.ceil((attempt.until - Date.now()) / 60000));
  return `Too many wrong attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`;
}

// What the admin page edits: the D1 copy, or what is written into the script
async function readSettings() {
  const raw = await dbGet('settings');
  return raw ? JSON.parse(raw) : { ...(EMBEDDED_CONFIG || {}) };
}

async function writeSettings(settings) {
  await dbPut('settings', JSON.stringify(settings));
  d1_read_at = 0;
}

function readSecrets() {
  try {
    return JSON.parse(GDI_SECRETS || '{}');
  } catch (_) {
    return {};
  }
}

// ── Admin account ───────────────────────────────────────────────────────────
// ADMIN_USERNAME / ADMIN_PASSWORD (typed on the deploy page) only open the screen
// where the admin creates their account. The account is kept in the secret
// GDI_ADMIN; deleting that secret brings the deploy login back.

function adminAccount() {
  try {
    return GDI_ADMIN ? JSON.parse(GDI_ADMIN) : null;
  } catch (_) {
    return null;
  }
}

// few rounds on purpose: the free plan allows little CPU time, and a Worker secret cannot be read back
async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 10000 }, key, 256);
  return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('');
}

async function passwordMatches(user, password) {
  if (user.hash) return checkintegrity(user.hash, await hashPassword(String(password), user.salt));
  return Boolean(user.password) && user.password == password;
}

function isConfigured() {
  return Boolean(authConfig.refresh_token || authConfig.service_account_json);
}

// Copy the settings and secrets over the defaults in this file
function applySettings(s, secrets) {
  const service = s.auth_mode === 'service_account' && GDI_SERVICE_ACCOUNT;
  Object.assign(authConfig, {
    siteName: s.siteName || 'gdi.js.org',
    client_id: s.client_id || '',
    client_secret: secrets.client_secret || '',
    refresh_token: service ? '' : (secrets.refresh_token || ''),
    service_account: Boolean(service),
    service_account_json: service ? JSON.parse(GDI_SERVICE_ACCOUNT) : undefined,
    enable_login: s.private !== false,
    enable_cors_file_down: Boolean(s.cors),
    search_all_drives: s.search_all_drives !== false,
    single_session: Boolean(s.single_session),
    ip_changed_action: Boolean(s.ip_changed_action),
    enable_ip_lock: Boolean(s.enable_ip_lock),
    disable_anonymous_download: Boolean(s.disable_anonymous_download),
    direct_link_protection: Boolean(s.direct_link_protection),
    enable_password_file_verify: Boolean(s.enable_password_file_verify),
    file_link_expiry: s.file_link_expiry || 7,
    upload_users: Boolean(s.upload_users),
    upload_links: Boolean(s.upload_links),
    upload_max_mb: s.upload_max_mb || 2048,
    upload_chunk_mb: s.upload_chunk_mb || 32,
    turnstile_signin: Boolean(s.turnstile),
    browser_check: Boolean(s.browser_check),
    telegram: telegramConfig(s, secrets),
    push: Boolean(s.push),
    push_origin: s.push_origin || 'https://gdi.js.org',
    turnstile: s.turnstile || s.browser_check || (s.telegram && s.tg_contact) ? { sitekey: s.turnstile_sitekey, secret: secrets.turnstile_secret, hosts: s.turnstile_hosts || [] } : null,
    // Google sign-in for visitors uses the same OAuth client as the Drive connection
    enable_social_login: Boolean(s.google_login && s.client_id && secrets.client_secret),
    google_client_id_for_login: s.client_id || '',
    google_client_secret_for_login: secrets.client_secret || '',
    // hidden drives stay in the settings but are not part of the site
    roots: (s.roots && s.roots.length ? s.roots : [{ id: 'root', type: 'root', name: 'My Drive' }]).filter(r => !r.hidden).map(r => ({ ...r, protect_file_link: Boolean(r.protect_file_link) })),
    users_list: [
      adminAccount() || { username: ADMIN_USERNAME, password: ADMIN_PASSWORD },
      ...(secrets.users || []),
      ...(s.google_emails || []).map(username => ({ username })),
    ],
    // drop everything cached from the previous credentials
    accessToken: undefined,
    expires: undefined,
    user_drive_real_root_id: undefined,
  });
  Object.assign(uiConfig, {
    settings_link: true,
    logo_image: false,
    logo_link_name: s.siteName || 'gdi.js.org',
    company_name: s.company_name || 'gdi.js.org',
    company_link: s.company_link || 'https://gdi.js.org',
    contact_link: s.contact_link || '',
    display_size: s.display_size !== false,
    display_time: Boolean(s.display_time),
    disable_video_download: Boolean(s.disable_video_download),
    disable_audio_download: Boolean(s.disable_audio_download),
    display_download: s.display_download !== false,
    file_details: s.file_details !== false,
    uploads: s.private !== false,
    short_links: Boolean(s.short_links && !s.enable_ip_lock),
    push_key: s.push && s.push_key ? s.push_key : '',
    contact_admin: Boolean(s.telegram && s.tg_contact && s.turnstile_sitekey && secrets.telegram_token && s.telegram_chat_id),
    chat: Boolean(s.telegram && s.tg_contact && s.tg_chat && s.private !== false && s.turnstile_sitekey && secrets.telegram_token && s.telegram_chat_id),
    allow_selecting_files: s.allow_selecting_files !== false,
    render_head_md: s.render_head_md !== false,
    render_readme_md: s.render_readme_md !== false,
    show_quota: s.show_quota !== false,
    hide_footer: Boolean(s.hide_footer),
    debug_mode: Boolean(s.debug_mode),
    show_logout_button: s.private !== false,
  });
  blocked_region.splice(0, blocked_region.length, ...(s.blocked_region || []));
  blocked_asn.splice(0, blocked_asn.length, ...(s.blocked_asn || []));
  player_config.player = s.player || 'gdi';
  crypto_key = secrets.crypto_key || crypto_base_key;
  hmac_key = secrets.hmac_key || hmac_base_key;
  drive_list = authConfig.roots.map(it => it.id);
  inside_cache.clear();
  gds.length = 0;
  drive = null;
}

async function loadSettings() {
  if (!isManaged()) return;
  let settings = EMBEDDED_CONFIG;
  if (!settings) {
    if (Date.now() - d1_read_at >= D1_TTL) {
      const raw = await dbGet('settings');
      d1_settings = raw ? JSON.parse(raw) : null;
      d1_read_at = Date.now();
    }
    settings = d1_settings;
  }
  if (!settings) return;
  const signature = JSON.stringify([settings, GDI_SECRETS, GDI_SERVICE_ACCOUNT, GDI_ADMIN]);
  if (signature === applied_signature) return;
  applySettings(settings, readSecrets());
  applied_signature = signature;
}

// ── Bot check on the sign-in pages (Cloudflare Turnstile) ───────────────────
// The widget is made by setUpTurnstile. It is only asked for on addresses it was made for,
// so a new custom domain cannot lock anyone out before Process has added it.
const CHECK_FAILED = 'Finish the “I am human” check, then try again.';

// keys that work on this address
function turnstileReady(url) {
  const t = authConfig.turnstile;
  return Boolean(t && t.sitekey && t.secret && t.hosts.includes(url.hostname));
}

// and whether the sign-in pages ask for it
function turnstileOn(url) {
  return authConfig.turnstile_signin !== false && turnstileReady(url);
}

function turnstileWidget(url) {
  return turnstileOn(url)
    ? `<div class="cf-turnstile gdi-turnstile" data-sitekey="${escapeHtml(authConfig.turnstile.sitekey)}" data-size="flexible"></div><script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>`
    : '';
}

async function turnstilePassed(request, token) {
  if (!token) return false;
  const body = new URLSearchParams({ secret: authConfig.turnstile.secret, response: String(token) });
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) body.set('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body }).catch(() => null);
  return Boolean(res && res.ok && (await res.json()).success);
}

// Creates the widget, or adds this address to it, with the Cloudflare token.
// Returns a note for the owner when that is not possible; setup goes on without it.
async function setUpTurnstile(settings, secrets, host) {
  if (!settings.turnstile && !settings.browser_check && !(settings.telegram && settings.tg_contact)) return '';
  const base = `/accounts/${settings.cf_account_id}/challenges/widgets`;
  const hosts = [...new Set([...(settings.turnstile_hosts || []), host])];
  const request = method => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'gdi ' + settings.cf_script_name, domains: hosts, mode: 'managed' }) });
  try {
    let widget = null;
    if (settings.turnstile_sitekey && secrets.turnstile_secret) {
      widget = await cloudflareApi(CF_API_TOKEN, `${base}/${settings.turnstile_sitekey}`, request('PUT')).catch(() => null);
    }
    if (!widget) {
      widget = await cloudflareApi(CF_API_TOKEN, base, request('POST'));
      settings.turnstile_sitekey = widget.sitekey;
      secrets.turnstile_secret = widget.secret;
    }
    settings.turnstile_hosts = hosts;
    return '';
  } catch (error) {
    return ' The bot check (Turnstile) is not on: ' + error.message + '. Give your API token the permission Account → Turnstile → Edit, then press Process again.';
  }
}

// ── Telegram ────────────────────────────────────────────────────────────────
// Reports to the admin through their own bot. The bot token is a Worker secret:
// the site can use it, and can never show it again.
function telegramConfig(s, secrets) {
  if (!s.telegram || !secrets.telegram_token || !s.telegram_chat_id) return null;
  return { token: secrets.telegram_token, chat: s.telegram_chat_id, signins: Boolean(s.tg_signins), updates: Boolean(s.tg_updates), errors: Boolean(s.tg_errors), daily: Boolean(s.tg_daily), contact: Boolean(s.tg_contact), chats: Boolean(s.tg_chat), uploads: Boolean(s.tg_uploads) };
}

async function telegramCall(token, method, body) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) throw new Error('Telegram refused: ' + (data.description || res.status));
  return data.result;
}

// plain text only, so nothing a visitor typed is read as formatting; never breaks the page
async function tellAdmin(kind, text, config = authConfig.telegram) {
  if (!config || !config[kind]) return false;
  try {
    return await telegramCall(config.token, 'sendMessage', { chat_id: config.chat, text: `${authConfig.siteName}\n${text}`.slice(0, 4000), disable_web_page_preview: true });
  } catch (error) {
    console.log(error.message);
    return false;
  }
}

// What a bot may upload: a photo up to 10 MB, anything else up to 50 MB
const PHOTO_LIMIT = 10 * 1048576;
const FILE_LIMIT = 50 * 1048576;
const MAX_FILES = 5;

async function sendAttachment(file, caption, config = authConfig.telegram) {
  const kind = /^image\/(jpeg|png|webp)$/.test(file.type) && file.size <= PHOTO_LIMIT ? 'Photo'
    : file.type === 'video/mp4' ? 'Video' : /^audio\/(mpeg|mp4|x-m4a)$/.test(file.type) ? 'Audio' : 'Document';
  const send = async as => {
    const form = new FormData();
    form.append('chat_id', config.chat);
    form.append('caption', caption.slice(0, 1000));
    form.append(as.toLowerCase(), file, file.name || 'file');
    const res = await fetch(`https://api.telegram.org/bot${config.token}/send${as}`, { method: 'POST', body: form });
    const data = await res.json().catch(() => ({}));
    return Boolean(data.ok) && data.result;
  };
  // a picture Telegram will not take as a photo (very wide, very tall) still goes as a file
  return (await send(kind)) || (kind !== 'Document' && send('Document'));
}

// counted for the daily report, and only when that is switched on
async function countEvent(name) {
  if (!authConfig.telegram?.daily || !DB) return;
  await DB.prepare("INSERT INTO gdi_settings (key, value) VALUES (?1, '1') ON CONFLICT(key) DO UPDATE SET value = CAST(value AS INTEGER) + 1").bind('tg_count:' + name).run().catch(() => {});
}

// trouble: at most one message an hour for each kind
const told = new Map();
async function alertAdmin(kind, text) {
  if (!authConfig.telegram?.errors) return;
  const now = Date.now();
  if (now - (told.get(kind) || 0) < 3600000) return;
  told.set(kind, now);
  try {
    if (now - Number(await dbGet('tg_last:' + kind) || 0) < 3600000) return;
    await dbPut('tg_last:' + kind, String(now));
  } catch (_) { /* the database itself may be what is failing */ }
  await countEvent('problems');
  await tellAdmin('errors', '⚠️ ' + text);
}

// Google says why it refused: limits are worth telling the admin about
async function noticeGoogle(response) {
  if (!response || (response.status !== 403 && response.status !== 429) || !authConfig.telegram?.errors) return;
  const why = await response.clone().text().catch(() => '');
  const found = /(userRateLimitExceeded|rateLimitExceeded|downloadQuotaExceeded|dailyLimitExceeded|sharingRateLimitExceeded|quotaExceeded)/.exec(why);
  if (found) await alertAdmin(found[1], `Google Drive refused a request: ${found[1]}. Files or folders may not open until Google lifts the limit.`);
}

const visitorFrom = request => `${request.headers.get('CF-Connecting-IP') || 'unknown address'} (${request.headers.get('cf-ipcountry') || '??'})`;

async function signedIn(username, how, request) {
  await countEvent('signins');
  await tellAdmin('signins', `🔑 Signed in with ${how}: ${username}\nFrom ${visitorFrom(request)}`);
}

async function dailyReport(updateNote) {
  const lines = ['📊 Daily report', 'Version ' + CDN_VERSION];
  if (updateNote) lines.push(updateNote);
  try {
    const res = await fetch('https://www.googleapis.com/drive/v3/about?fields=storageQuota', await new googleDrive(authConfig, 0).requestOptions());
    const q = (await res.json()).storageQuota;
    const gb = n => (Number(n) / 1073741824).toFixed(1) + ' GB';
    if (q) lines.push('Drive storage: ' + gb(q.usage) + (q.limit ? ' of ' + gb(q.limit) : ' used'));
  } catch (error) {
    lines.push('Google Drive could not be reached: ' + error.message);
  }
  if (DB) {
    const count = async name => Number(await dbGet('tg_count:' + name) || 0);
    lines.push(`Since the last report: ${await count('signins')} sign-ins, ${await count('messages')} messages, ${await count('problems')} problems`);
    const links = await DB.prepare('SELECT COUNT(*) AS links, SUM(hits) AS hits FROM gdi_links').first().catch(() => null);
    if (links && links.links) lines.push(`Short links: ${links.links}, opened ${links.hits || 0} times in all`);
  }
  const sent = await tellAdmin('daily', lines.join('\n'));
  if (sent && DB) await DB.prepare("DELETE FROM gdi_settings WHERE key LIKE 'tg_count:%'").run().catch(() => {});
  return sent;
}

// ── Message the admin: /contact ─────────────────────────────────────────────
const contactOpen = url => Boolean(authConfig.telegram?.contact && turnstileReady(url));

async function contact(request, url, user = '') {
  if (!contactOpen(url)) return new Response('Messages are not switched on.', { status: 404 });
  if (request.method !== 'POST') {
    return new Response(contactPage(authConfig.turnstile.sitekey), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } });
  }
  if (request.headers.get('origin') !== url.origin) return jsonReply({ ok: false, message: 'Wrong origin.' }, 403);
  // refused before it is read: files together may not pass the bot's limit
  if (Number(request.headers.get('Content-Length')) > FILE_LIMIT + 65536) return jsonReply({ ok: false, message: 'The files are too large. 50 MB in all at most.' }, 413);
  const form = await request.formData().catch(() => null);
  if (!form) return jsonReply({ ok: false, message: 'The message could not be read.' }, 400);
  const sent = Object.fromEntries(['name', 'reply', 'message', 'turnstile'].map(key => [key, String(form.get(key) || '')]));
  const files = form.getAll('files').filter(f => typeof f !== 'string' && f.size);
  if (files.length > MAX_FILES) return jsonReply({ ok: false, message: `Attach at most ${MAX_FILES} files.` }, 400);
  if (files.reduce((sum, f) => sum + f.size, 0) > FILE_LIMIT) return jsonReply({ ok: false, message: 'The files are too large. 50 MB in all at most.' }, 413);
  const message = sent.message.trim().slice(0, 1500);
  if (message.length < (user ? 1 : 3) && !(user && files.length)) return jsonReply({ ok: false, message: 'Write your message first.' }, 400);
  if (!(await turnstilePassed(request, sent.turnstile))) return jsonReply({ ok: false, message: CHECK_FAILED }, 401);
  const attempt = await countAttempt(lockKey('message', request));
  if (attempt.fails > (user ? CHAT_LIMIT : LOCK_AFTER)) return jsonReply({ ok: false, message: 'That is a lot of messages. Try again in 15 minutes.' }, 429);
  const line = value => String(value || '').replace(/\s+/g, ' ').trim().slice(0, 100);
  const from = user || line(sent.name) || 'a visitor';
  const delivered = await tellAdmin('contact', user
    ? `💬 ${line(user)}\nFrom ${visitorFrom(request)}\n\n${message}\n\n↩️ Use “Reply” on this message to answer.`
    : `✉️ Message from ${from}${line(sent.reply) ? `\nReply to: ${line(sent.reply)}` : ''}\nFrom ${visitorFrom(request)}\n\n${message}`);
  if (!delivered) return jsonReply({ ok: false, message: 'The message could not be delivered. Try again later.' }, 502);
  await countEvent('messages');
  const keep = async (body, name) => {
    await DB.prepare('INSERT INTO gdi_chat (user, from_admin, body, file_name, at) VALUES (?1, 0, ?2, ?3, ?4)').bind(user, body, name, Date.now()).run();
  };
  if (user) {
    await chatTables();
    await rememberMessage(delivered, user);
    if (message) await keep(message, null);
  }
  const lost = [];
  for (const [i, file] of files.entries()) {
    const passed = await sendAttachment(file, `File ${i + 1} of ${files.length} from ${line(from)}`).catch(() => false);
    if (!passed) lost.push(file.name);
    else if (user) {
      await rememberMessage(passed, user);
      await keep('', String(file.name || 'file').slice(0, 200));
    }
  }
  if (lost.length) return jsonReply({ ok: false, message: 'Your message was sent, but not: ' + lost.join(', ') }, 502);
  return jsonReply({ ok: true, message: 'Sent. Thank you.' });
}

// ── Two-way chat: /chat, for signed-in users ────────────────────────────────
// A user's message goes to the admin on Telegram. The admin answers with
// Telegram's "Reply" on it; the webhook finds who it was for and keeps the
// answer in D1. A message that is not a reply names nobody, and is dropped.
const CHAT_LIMIT = 30; // messages in 15 minutes
const CHAT_KEEP = 90 * 86400000;
const chatOn = url => Boolean(DB && authConfig.enable_login && authConfig.telegram?.chats && authConfig.telegram.contact && turnstileReady(url));

async function chatTables() {
  await DB.prepare('CREATE TABLE IF NOT EXISTS gdi_chat (id INTEGER PRIMARY KEY AUTOINCREMENT, user TEXT NOT NULL, from_admin INTEGER NOT NULL, body TEXT NOT NULL, file TEXT, file_name TEXT, file_type TEXT, at INTEGER NOT NULL)').run();
  // which user each message in the admin's Telegram chat belongs to
  await DB.prepare('CREATE TABLE IF NOT EXISTS gdi_chat_ids (tg TEXT PRIMARY KEY, user TEXT NOT NULL, at INTEGER NOT NULL)').run();
}

const rememberMessage = (message, user) => DB.prepare('INSERT OR IGNORE INTO gdi_chat_ids (tg, user, at) VALUES (?1, ?2, ?3)')
  .bind(`${authConfig.telegram.chat}:${message.message_id}`, user, Date.now()).run();

// only Telegram knows this: it sends it back with every update
async function webhookSecret(token) {
  return toBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('gdi-webhook|' + token))));
}

async function setWebhook(config, origin) {
  if (config?.chats && config.contact) {
    await telegramCall(config.token, 'setWebhook', { url: origin + '/telegram/webhook', secret_token: await webhookSecret(config.token), allowed_updates: ['message'] });
  }
}

async function telegramWebhook(request, url) {
  if (!chatOn(url) || request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== await webhookSecret(authConfig.telegram.token)) {
    return new Response('Not found.', { status: 404 });
  }
  // anything else is answered with 200, or Telegram would send it again and again
  const done = new Response('ok');
  const { message } = await request.json().catch(() => ({}));
  const asked = message?.reply_to_message;
  if (!asked || String(message.chat.id) !== authConfig.telegram.chat) return done;
  await chatTables();
  const found = await DB.prepare('SELECT user FROM gdi_chat_ids WHERE tg = ?').bind(`${authConfig.telegram.chat}:${asked.message_id}`).first();
  if (!found) return done;
  const photo = message.photo && message.photo[message.photo.length - 1];
  const file = photo || message.document || message.video || message.audio || message.voice;
  const body = String(message.text || message.caption || '').slice(0, 4000);
  if (!body && !file) return done;
  // the same update sent twice is kept once
  if (!(await rememberMessage(message, found.user)).meta.changes) return done;
  const type = photo ? 'image/jpeg' : file?.mime_type || '';
  const name = file ? String(file.file_name || (photo ? 'photo.jpg' : message.voice ? 'voice.ogg' : 'file')).slice(0, 200) : null;
  await DB.prepare('INSERT INTO gdi_chat (user, from_admin, body, file, file_name, file_type, at) VALUES (?1, 1, ?2, ?3, ?4, ?5, ?6)')
    .bind(found.user, body, file ? file.file_id : null, name, type, Date.now()).run();
  return done;
}

// a file the admin replied with, for the user it was meant for only
async function chatFile(url, user) {
  const id = Number(url.pathname.slice('/chat/file/'.length));
  const row = await DB.prepare('SELECT file, file_name, file_type FROM gdi_chat WHERE id = ?1 AND user = ?2').bind(id || 0, user).first();
  if (!row || !row.file) return new Response('Not found.', { status: 404 });
  const token = authConfig.telegram.token;
  let found;
  try {
    found = await telegramCall(token, 'getFile', { file_id: row.file });
  } catch (_) {
    return new Response('This file can no longer be fetched. Files over 20 MB cannot be passed on by a bot.', { status: 502 });
  }
  const res = await fetch(`https://api.telegram.org/file/bot${token}/${found.file_path}`);
  if (!res.ok) return new Response('This file can no longer be fetched.', { status: 502 });
  const picture = /^image\/(jpeg|png|webp|gif)$/.test(row.file_type);
  return new Response(res.body, { headers: {
    'Content-Type': picture ? row.file_type : 'application/octet-stream',
    'Content-Disposition': `${picture ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(row.file_name)}`,
    'Cache-Control': 'private, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
  } });
}

async function chat(request, url, user) {
  if (!user || !chatOn(url)) return new Response('Chat is not switched on.', { status: 404 });
  await chatTables();
  if (url.pathname === '/chat/messages') {
    const after = Number(url.searchParams.get('after')) || 0;
    const { results } = await DB.prepare('SELECT id, from_admin, body, file_name, file_type, at FROM gdi_chat WHERE user = ?1 AND id > ?2 ORDER BY id DESC LIMIT 100').bind(user, after).all();
    return jsonReply({ messages: results.reverse() });
  }
  if (url.pathname.startsWith('/chat/file/')) return chatFile(url, user);
  if (request.method === 'POST') return contact(request, url, user);
  return new Response(chatPage(authConfig.turnstile.sitekey), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } });
}

function chatPage(sitekey) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Chat with the admin</title>
<style>
html,body{margin:0;height:100%}body{display:flex;flex-direction:column;background:#0b1120;color:#e8eefc;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
h1{font-size:18px;margin:0;padding:18px 60px 14px 18px;border-bottom:1px solid #27365a}
#thread{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding:14px;scrollbar-width:thin;scrollbar-color:#27365a transparent}
.empty{margin:auto;color:#9aa8c7;text-align:center;padding:0 20px}
.msg{max-width:82%;padding:9px 12px;border-radius:14px;white-space:pre-wrap;overflow-wrap:anywhere;animation:in .25s ease}
.me{align-self:flex-end;background:#2f6fe4;color:#fff;border-bottom-right-radius:4px}.them{align-self:flex-start;background:#172340;border-bottom-left-radius:4px}
.msg img{display:block;max-width:100%;max-height:220px;border-radius:8px}.msg a{color:inherit}
time{display:block;font-size:11px;opacity:.7;text-align:right}
@keyframes in{from{opacity:0;transform:translateY(8px)}}@media (prefers-reduced-motion:reduce){.msg{animation:none}}
form{padding:10px 14px 14px;border-top:1px solid #27365a}
.row{display:flex;gap:8px;align-items:flex-end}
textarea{flex:1;min-width:0;min-height:44px;max-height:110px;box-sizing:border-box;padding:10px 12px;border:1px solid #27365a;border-radius:10px;background:#111a2e;color:inherit;font:inherit;resize:none}
textarea:focus,.clip:focus-within{outline:2px solid #4b8dff;outline-offset:1px}
button,.clip{min-height:44px;min-width:44px;border:0;border-radius:10px;background:#2f6fe4;color:#fff;font:600 15px/1 inherit;cursor:pointer;padding:0 14px}button:disabled{opacity:.6;cursor:default}
.clip{display:flex;align-items:center;justify-content:center;background:#172340;padding:0;font-size:20px;position:relative}.clip input{position:absolute;inset:0;opacity:0;cursor:pointer}
.check{margin-top:8px}#say{min-height:1.4em;margin:6px 0 0;font-size:13px;color:#9aa8c7;text-align:center;overflow-wrap:anywhere}
</style></head><body>
<h1>Chat with the admin</h1>
<div id="thread" aria-live="polite"><p class="empty">Write to the admin. The answer appears here.</p></div>
<form id="form"><div class="row">
<label class="clip" title="Attach photos or files">📎<input id="files" type="file" multiple aria-label="Attach photos or files"></label>
<textarea id="message" rows="1" maxlength="1500" placeholder="Message" aria-label="Message"></textarea>
<button id="send">Send</button></div>
<div class="check"><div class="cf-turnstile" data-sitekey="${escapeHtml(sitekey)}" data-size="flexible" data-theme="dark"></div></div>
<p id="say" role="status"></p></form>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
<script>
var last = 0, busy = false;
var $ = function (id) { return document.getElementById(id); };
function add(m) {
  if (m.id <= last) return;
  last = m.id;
  var thread = $('thread'), empty = thread.querySelector('.empty');
  if (empty) empty.remove();
  var box = document.createElement('div');
  box.className = 'msg ' + (m.from_admin ? 'them' : 'me');
  if (m.file_name && m.from_admin) {
    var link = document.createElement('a');
    link.href = '/chat/file/' + m.id;
    link.target = '_blank';
    link.rel = 'noopener';
    if (/^image\\/(jpeg|png|webp|gif)$/.test(m.file_type)) {
      var img = document.createElement('img');
      img.src = link.href;
      img.alt = m.file_name;
      link.appendChild(img);
    } else {
      link.textContent = '📄 ' + m.file_name;
      link.setAttribute('download', m.file_name);
    }
    box.appendChild(link);
  }
  box.appendChild(document.createTextNode((m.file_name && !m.from_admin ? '📎 ' + m.file_name + (m.body ? String.fromCharCode(10) : '') : '') + m.body));
  var time = document.createElement('time');
  time.textContent = new Date(m.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
  box.appendChild(time);
  thread.appendChild(box);
  thread.scrollTop = thread.scrollHeight;
}
function load() {
  if (busy || document.hidden) return;
  busy = true;
  return fetch('/chat/messages?after=' + last)
    .then(function (r) { return r.json(); })
    .then(function (res) {
      (res.messages || []).forEach(add);
      try { localStorage.setItem('gdi-chat-seen', last); } catch (_) {}
    })
    .catch(function () {})
    .then(function () { busy = false; });
}
load();
setInterval(load, 8000);
$('files').addEventListener('change', function () {
  $('say').textContent = Array.prototype.map.call(this.files, function (f) { return f.name; }).join(', ');
});
$('message').addEventListener('keydown', function (e) {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('form').requestSubmit(); }
});
$('form').addEventListener('submit', function (e) {
  e.preventDefault();
  var say = $('say'), button = $('send');
  var check = document.querySelector('[name="cf-turnstile-response"]');
  var files = Array.prototype.slice.call($('files').files);
  if (button.disabled || (!$('message').value.trim() && !files.length)) return;
  if (!check || !check.value) { say.textContent = 'Wait for the check below to finish.'; return; }
  if (files.length > 5) { say.textContent = 'Attach at most 5 files.'; return; }
  if (files.reduce(function (sum, f) { return sum + f.size; }, 0) > 50 * 1048576) { say.textContent = 'The files are too large. 50 MB in all at most.'; return; }
  var body = new FormData();
  body.append('message', $('message').value);
  body.append('turnstile', check.value);
  files.forEach(function (f) { body.append('files', f); });
  button.disabled = true;
  say.textContent = files.length ? 'Uploading…' : 'Sending…';
  fetch('/chat', { method: 'POST', body: body })
    .then(function (r) { return r.json(); })
    .then(function (res) {
      say.textContent = res.ok ? '' : res.message;
      if (res.ok) {
        $('message').value = '';
        $('files').value = '';
      }
      return load();
    })
    .catch(function () { say.textContent = 'The message could not be sent.'; })
    .then(function () { button.disabled = false; if (window.turnstile) turnstile.reset(); });
});
</script></body></html>`;
}

function contactPage(sitekey) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Message the admin</title>
<style>
html,body{margin:0;min-height:100%}body{display:flex;justify-content:center;align-items:flex-start;padding:22px;box-sizing:border-box;background:#0b1120;color:#e8eefc;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
form{width:100%;max-width:420px}h1{font-size:19px;margin:0 0 14px}label{display:block;margin:12px 0 4px;font-size:13px;color:#9aa8c7}
input,textarea{width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #27365a;border-radius:10px;background:#111a2e;color:inherit;font:inherit}
textarea{min-height:110px;resize:vertical}input:focus,textarea:focus{outline:2px solid #4b8dff;outline-offset:1px}
.check{margin:14px 0;min-height:65px}button{width:100%;min-height:46px;border:0;border-radius:10px;background:#2f6fe4;color:#fff;font:600 15px/1 inherit;cursor:pointer}button:disabled{opacity:.6;cursor:default}
#say{min-height:1.5em;margin:10px 0 0;text-align:center}
</style></head><body>
<form id="form"><h1>Message the admin</h1>
<label for="name">Your name (optional)</label><input id="name" maxlength="100" autocomplete="name">
<label for="reply">How to reach you (optional)</label><input id="reply" maxlength="100" placeholder="Email, phone or Telegram">
<label for="message">Message</label><textarea id="message" maxlength="1500" required></textarea>
<label for="files">Photos or files (optional, up to 5, 50 MB in all)</label><input id="files" type="file" multiple>
<div class="check"><div class="cf-turnstile" data-sitekey="${escapeHtml(sitekey)}" data-size="flexible" data-theme="dark"></div></div>
<button id="send">Send</button><p id="say" role="status"></p></form>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
<script>
document.getElementById('form').addEventListener('submit', function (e) {
  e.preventDefault();
  var say = document.getElementById('say'), button = document.getElementById('send');
  var value = function (id) { return document.getElementById(id).value; };
  var check = document.querySelector('[name="cf-turnstile-response"]');
  if (!check || !check.value) { say.textContent = 'Wait for the check above to finish.'; return; }
  var files = Array.prototype.slice.call(document.getElementById('files').files);
  if (files.length > 5) { say.textContent = 'Attach at most 5 files.'; return; }
  if (files.reduce(function (sum, f) { return sum + f.size; }, 0) > 50 * 1048576) { say.textContent = 'The files are too large. 50 MB in all at most.'; return; }
  var body = new FormData();
  body.append('name', value('name'));
  body.append('reply', value('reply'));
  body.append('message', value('message'));
  body.append('turnstile', check.value);
  files.forEach(function (f) { body.append('files', f); });
  button.disabled = true;
  say.textContent = files.length ? 'Uploading…' : 'Sending…';
  fetch('/contact', { method: 'POST', body: body })
    .then(function (r) { return r.json(); })
    .then(function (res) {
      say.textContent = res.message;
      if (res.ok) {
        document.getElementById('message').value = '';
        document.getElementById('files').value = '';
      }
    })
    .catch(function () { say.textContent = 'The message could not be sent.'; })
    .then(function () { button.disabled = false; if (window.turnstile) turnstile.reset(); });
});
</script></body></html>`;
}

// ── Push notifications ──────────────────────────────────────────────────────
// Web Push done with the Worker's own keys (VAPID, RFC 8292) and encryption
// (RFC 8291): no outside service. Subscribers and messages are kept in D1, and
// the cron job sends them in small batches, within the free plan's limits.
const PUSH_BATCH = 10;
const EVERY_MINUTE = '* * * * *';
const DAILY = '17 3 * * *';
// browsers' own push services: nothing else is ever posted to
const PUSH_HOSTS = /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w-]+\.push\.apple\.com|web\.push\.apple\.com|[\w-]+\.notify\.windows\.com)$/;
const textBytes = text => new TextEncoder().encode(text);
const joinBytes = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((at, p) => { out.set(p, at); return at + p.length; }, 0);
  return out;
};

async function newVapidKeys() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { publicKey: toBase64Url(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))), jwk: await crypto.subtle.exportKey('jwk', pair.privateKey) };
}

async function hkdf(salt, secret, info, length) {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

// only the subscriber's browser can read it
async function encryptPush(subscription, payload) {
  const theirs = fromBase64Url(subscription.p256dh);
  const ours = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const oursPublic = new Uint8Array(await crypto.subtle.exportKey('raw', ours.publicKey));
  const theirKey = await crypto.subtle.importKey('raw', theirs, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirKey }, ours.privateKey, 256));
  const secret = await hkdf(fromBase64Url(subscription.auth), shared, joinBytes(textBytes('WebPush: info\0'), theirs, oursPublic), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', await hkdf(salt, secret, textBytes('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const nonce = await hkdf(salt, secret, textBytes('Content-Encoding: nonce\0'), 12);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, joinBytes(textBytes(payload), new Uint8Array([2]))));
  return joinBytes(salt, new Uint8Array([0, 0, 16, 0, oursPublic.length]), oursPublic, sealed);
}

async function vapidHeader(endpoint, vapid, subject, signed) {
  const audience = new URL(endpoint).origin;
  if (!signed.has(audience)) {
    const part = value => toBase64Url(textBytes(JSON.stringify(value)));
    const unsigned = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: audience, exp: Math.floor(Date.now() / 1000) + 43200, sub: subject })}`;
    const key = await crypto.subtle.importKey('jwk', vapid.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    const signature = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, textBytes(unsigned)));
    signed.set(audience, `vapid t=${unsigned}.${toBase64Url(signature)}, k=${vapid.publicKey}`);
  }
  return signed.get(audience);
}

async function pushTables() {
  await DB.prepare('CREATE TABLE IF NOT EXISTS gdi_push_subs (id INTEGER PRIMARY KEY AUTOINCREMENT, endpoint TEXT NOT NULL UNIQUE, p256dh TEXT NOT NULL, auth TEXT NOT NULL, created INTEGER NOT NULL)').run();
  await DB.prepare('CREATE TABLE IF NOT EXISTS gdi_push_msgs (id INTEGER PRIMARY KEY AUTOINCREMENT, payload TEXT NOT NULL, image TEXT, send_at INTEGER NOT NULL, cursor INTEGER NOT NULL DEFAULT 0, sent INTEGER NOT NULL DEFAULT 0, failed INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0)').run();
}

// one batch of the oldest message that is due
async function sendDuePushes() {
  const vapid = readSecrets().vapid;
  if (!authConfig.push || !DB || !vapid) return;
  await pushTables();
  const message = await DB.prepare('SELECT id, payload, cursor FROM gdi_push_msgs WHERE done = 0 AND send_at <= ? ORDER BY send_at LIMIT 1').bind(Date.now()).first();
  if (!message) return;
  const { results } = await DB.prepare('SELECT id, endpoint, p256dh, auth FROM gdi_push_subs WHERE id > ? ORDER BY id LIMIT ?').bind(message.cursor, PUSH_BATCH).all();
  const last = results.length ? results[results.length - 1].id : message.cursor;
  // taken before sending, so two runs at once never send the same batch twice
  const taken = await DB.prepare('UPDATE gdi_push_msgs SET cursor = ?1, done = ?2 WHERE id = ?3 AND cursor = ?4 AND done = 0').bind(last, results.length < PUSH_BATCH ? 1 : 0, message.id, message.cursor).run();
  if (!taken.meta.changes) return;
  const signed = new Map();
  let sent = 0, failed = 0;
  for (const subscription of results) {
    try {
      const res = await fetch(subscription.endpoint, {
        method: 'POST',
        headers: { Authorization: await vapidHeader(subscription.endpoint, vapid, authConfig.push_origin, signed), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400' },
        body: await encryptPush(subscription, message.payload),
      });
      if (res.ok) sent++;
      else {
        failed++;
        // the browser has dropped this subscription
        if (res.status === 404 || res.status === 410) await DB.prepare('DELETE FROM gdi_push_subs WHERE id = ?').bind(subscription.id).run();
      }
    } catch (error) {
      console.log(error.message);
      failed++;
    }
  }
  await DB.prepare('UPDATE gdi_push_msgs SET sent = sent + ?1, failed = failed + ?2 WHERE id = ?3').bind(sent, failed, message.id).run();
}

async function pushSubscribe(request, url) {
  const no = (message, status = 400) => jsonReply({ ok: false, message }, status);
  if (!authConfig.push || !DB) return no('Notifications are not switched on.', 404);
  if (request.headers.get('origin') !== url.origin) return no('Wrong origin.', 403);
  const sent = await request.json().catch(() => ({}));
  let endpoint;
  try {
    endpoint = new URL(sent.endpoint);
  } catch (_) {
    return no('Not a subscription.');
  }
  if (endpoint.protocol !== 'https:' || !PUSH_HOSTS.test(endpoint.hostname) || endpoint.href.length > 1000) return no('Not a browser push service.');
  await pushTables();
  if (url.pathname === '/push/unsubscribe') {
    await DB.prepare('DELETE FROM gdi_push_subs WHERE endpoint = ?').bind(endpoint.href).run();
    return jsonReply({ ok: true });
  }
  const { p256dh, auth } = sent.keys || {};
  if (!/^[\w-]{87}=?$/.test(p256dh) || !/^[\w-]{22}(==)?$/.test(auth)) return no('Not a subscription.');
  const have = await DB.prepare('SELECT COUNT(*) AS n FROM gdi_push_subs').first();
  if (have.n >= 20000) return no('No more subscribers can be taken.', 503);
  await DB.prepare('INSERT INTO gdi_push_subs (endpoint, p256dh, auth, created) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(endpoint) DO UPDATE SET p256dh = ?2, auth = ?3')
    .bind(endpoint.href, p256dh, auth, Date.now()).run();
  return jsonReply({ ok: true });
}

// a picture uploaded with a notification; the push service and every subscriber must reach it
async function pushImage(url) {
  const id = Number(url.pathname.slice('/push/image/'.length));
  const row = DB && id ? await DB.prepare('SELECT image FROM gdi_push_msgs WHERE id = ?').bind(id).first().catch(() => null) : null;
  if (!row || !row.image) return new Response('Not found.', { status: 404 });
  return new Response(Uint8Array.from(atob(row.image), c => c.charCodeAt(0)), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=604800', 'X-Content-Type-Options': 'nosniff' } });
}

async function createPush(form, url) {
  const title = cleanText(form.title, 100);
  if (!title) throw new Error('Give the notification a title.');
  const link = value => {
    const text = String(value || '').trim().slice(0, 500);
    if (!text) return '';
    if (text.startsWith('/') && !text.startsWith('//')) return url.origin + text;
    if (!/^https:\/\//i.test(text)) throw new Error('Links must start with https:// or /.');
    return text;
  };
  const picture = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(form.picture || ''));
  if (picture && picture[1].length > 900000) throw new Error('That picture is too large.');
  const actions = [], links = {};
  (Array.isArray(form.buttons) ? form.buttons : []).slice(0, 2).forEach((b, i) => {
    const label = cleanText(b.label, 30);
    if (!label) return;
    actions.push({ action: 'b' + i, title: label });
    links['b' + i] = link(b.url) || url.origin + '/';
  });
  const payload = { title, body: String(form.body || '').trim().slice(0, 500), url: link(form.url) || url.origin + '/', image: link(form.image), icon: uiConfig.favicon, actions, links, sticky: Boolean(form.sticky), silent: Boolean(form.silent) };
  // a push message holds about 4 KB
  if (textBytes(JSON.stringify(payload)).length > 3000) throw new Error('Too long: shorten the message or the links.');
  const at = Number(form.at) > Date.now() ? Number(form.at) : Date.now();
  await pushTables();
  const row = await DB.prepare('INSERT INTO gdi_push_msgs (payload, image, send_at) VALUES (?1, ?2, ?3) RETURNING id').bind(JSON.stringify(payload), picture ? picture[1] : null, at).first();
  payload.tag = 'gdi-' + row.id;
  if (picture) payload.image = `${url.origin}/push/image/${row.id}`;
  await DB.prepare('UPDATE gdi_push_msgs SET payload = ?1 WHERE id = ?2').bind(JSON.stringify(payload), row.id).run();
  return at;
}

// added to the service worker, so it can show what arrives
const PUSH_WORKER = `
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data.json(); } catch (_) { d = { title: 'Notification' }; }
  e.waitUntil(self.registration.showNotification(d.title, { body: d.body, icon: d.icon, image: d.image || undefined, tag: d.tag, actions: d.actions || [], requireInteraction: !!d.sticky, silent: !!d.silent, data: { url: d.url, links: d.links || {} } }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var data = e.notification.data || {};
  e.waitUntil(self.clients.openWindow((data.links && data.links[e.action]) || data.url || '/'));
});
`;

// ── Uploads ─────────────────────────────────────────────────────────────────
// Google Drive's resumable upload, a chunk at a time through this Worker. A
// chunk is streamed straight on, so it costs almost no CPU or memory; it only
// has to stay under Cloudflare's request limit (100 MB on Free and Pro).
// Uploading "from a link", the Worker fetches each chunk from the link itself.
/* global FixedLengthStream */
const UPLOAD_MB = 1048576;
const CHUNK_MOST = 90; // MB, safely under the request limit
const UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';
// files that change how a folder behaves are the admin's alone
const RESERVED_NAMES = /^(\.password|head\.md|readme\.md)$/i;

const isSiteAdmin = user => Boolean(user) && user === (adminAccount()?.username || ADMIN_USERNAME);

function uploadRights(user) {
  const admin = isSiteAdmin(user);
  return {
    admin,
    file: Boolean(user) && (admin || Boolean(authConfig.upload_users)),
    link: Boolean(user) && (admin || Boolean(authConfig.upload_links)),
    max: admin ? 0 : authConfig.upload_max_mb * UPLOAD_MB,
    chunk: authConfig.upload_chunk_mb * UPLOAD_MB,
  };
}

const uploadName = name => String(name || '').replace(/[\p{Cc}/\\]/gu, ' ').trim().slice(0, 200);
const uploadFail = (message, status = 400) => jsonReply({ ok: false, message }, status);

// the link a file is taken from, and what is known about it
async function linkSource(address, own) {
  let source;
  try {
    source = new URL(String(address).trim());
  } catch (_) {
    throw new Error('That is not a link.');
  }
  if (!/^https?:$/.test(source.protocol) || source.username || source.password || source.hostname === own) throw new Error('Give an http or https link to the file.');
  const res = await fetch(source.href, { headers: { Range: 'bytes=0-0', 'Accept-Encoding': 'identity' } }).catch(() => null);
  if (!res || !res.ok) throw new Error('The link could not be opened' + (res ? ` (answered ${res.status}).` : '.'));
  res.body?.cancel().catch(() => {});
  const total = /\/(\d+)\s*$/.exec(res.headers.get('Content-Range') || '');
  const size = res.status === 206 && total ? Number(total[1]) : Number(res.headers.get('Content-Length') || NaN);
  if (!Number.isFinite(size)) throw new Error('The server of that link does not say how large the file is.');
  const disposition = res.headers.get('Content-Disposition') || '';
  let name = (/filename\*=UTF-8''([^;]+)/i.exec(disposition) || [])[1] || (/filename="?([^";]+)"?/i.exec(disposition) || [])[1] || new URL(res.url || source.href).pathname.split('/').pop();
  try {
    name = decodeURIComponent(name);
  } catch (_) { /* a stray % is part of the name */ }
  return { url: source.href, size, name, ranges: res.status === 206 };
}

// POST /<n>:upload — check who, where and how large, then open a Drive session
async function startUpload(request, url, gd, user) {
  if (request.headers.get('origin') !== url.origin) return uploadFail('Wrong origin.', 403);
  const rights = uploadRights(user);
  const asked = await request.json().catch(() => ({}));
  const fromLink = Boolean(asked.url);
  if (!(fromLink ? rights.link : rights.file)) return uploadFail('You are not allowed to upload.', 403);
  const path = String(asked.path || '');
  if (!path.startsWith('/') || !path.endsWith('/')) return uploadFail('Open the folder to upload into first.');
  if (authConfig.enable_password_file_verify) {
    const password = await gd.password(path);
    if (password && password.trim() !== asked.password) return uploadFail('This folder needs a password.', 401);
  }
  const parent = path === '/' ? gd.root.id : await gd.findPathId(path);
  if (!parent) return uploadFail('That folder was not found.', 404);

  let source = null;
  if (fromLink) {
    try {
      source = await linkSource(asked.url, url.hostname);
    } catch (error) {
      return uploadFail(error.message);
    }
    if (!source.ranges && source.size > rights.chunk) return uploadFail('The server of that link cannot send the file in parts, so only files up to ' + authConfig.upload_chunk_mb + ' MB can be taken from it.');
  }
  const size = source ? source.size : Number(asked.size);
  if (!Number.isInteger(size) || size < 0) return uploadFail('The size of the file is not known.');
  if (rights.max && size > rights.max) return uploadFail(`Too large: ${authConfig.upload_max_mb} MB at most.`, 413);
  let name = uploadName(asked.name) || uploadName(source?.name) || 'file';
  if (!rights.admin && RESERVED_NAMES.test(name)) return uploadFail('Only the admin can upload a file with this name.', 403);

  const options = await gd.requestOptions();
  // two files of one name cannot both be opened here, so the newer one is renamed
  const query = new URLSearchParams({ q: `'${parent}' in parents and name = '${queryText(name)}' and trashed = false`, fields: 'files(id)', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true' });
  const taken = await fetch('https://www.googleapis.com/drive/v3/files?' + query, options).then(r => r.json()).catch(() => ({}));
  if (taken.files?.length) {
    const dot = name.lastIndexOf('.') > 0 ? name.lastIndexOf('.') : name.length;
    name = `${name.slice(0, dot)} (${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')})${name.slice(dot)}`;
  }
  const res = await fetch(UPLOAD_URL + '?uploadType=resumable&supportsAllDrives=true', {
    method: 'POST',
    headers: { ...options.headers, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Length': String(size) },
    body: JSON.stringify({ name, parents: [parent] }),
  });
  const session = res.headers.get('Location');
  const id = res.headers.get('X-GUploader-UploadID') || (session && new URL(session).searchParams.get('upload_id'));
  if (!res.ok || !id) {
    await noticeGoogle(res);
    const why = await res.json().catch(() => ({}));
    return uploadFail('Google Drive refused the upload: ' + (why.error?.message || res.status), 502);
  }
  // sealed, so the browser can neither read the session nor change who, what or how large
  const ticket = await encryptString(JSON.stringify({ o: gd.order, i: id, s: size, u: user, n: name, p: path, f: source?.url, e: Date.now() + 6 * 86400000 }), 'upload');
  const upload = JSON.parse(await decryptString(ticket, 'upload'));
  if (!size) return driveState(await sendPart(upload, null, 0, -1), upload, request);
  return jsonReply({ ok: true, ticket, name, size, chunk: rights.chunk, offset: 0 });
}

// one PUT to the Drive session: a part of the file, or with no body a question about it
async function sendPart(upload, body, from, to) {
  const options = await gds[upload.o].requestOptions();
  const headers = { ...options.headers };
  if (upload.s) headers['Content-Range'] = body ? `bytes ${from}-${to}/${upload.s}` : `bytes */${upload.s}`;
  if (body) {
    const fixed = new FixedLengthStream(to - from + 1);
    body.pipeTo(fixed.writable).catch(() => {});
    body = fixed.readable;
  }
  return fetch(`${UPLOAD_URL}?uploadType=resumable&supportsAllDrives=true&upload_id=${encodeURIComponent(upload.i)}`, { method: 'PUT', headers, body });
}

async function driveState(res, upload, request, event) {
  if (res.status === 308) {
    const got = /bytes=0-(\d+)/.exec(res.headers.get('Range') || '');
    return jsonReply({ ok: true, offset: got ? Number(got[1]) + 1 : 0 });
  }
  if (res.ok) {
    const gd = gds[upload.o];
    // listings kept in memory would not show the new file
    if (gd.path_children_cache) delete gd.path_children_cache[upload.p];
    delete gd.files[upload.p + encodeURIComponent(upload.n)];
    const told = tellAdmin('uploads', `💾 Uploaded by ${upload.u}: ${upload.n} (${(upload.s / UPLOAD_MB).toFixed(1)} MB)\nIn ${gd.root.name}${upload.p}\nFrom ${visitorFrom(request)}`);
    if (event) event.waitUntil(told);
    else await told;
    return jsonReply({ ok: true, done: true, offset: upload.s, name: upload.n });
  }
  await noticeGoogle(res);
  if (res.status === 404 || res.status === 410) return uploadFail('This upload has expired. Start it again.', 410);
  const why = await res.json().catch(() => ({}));
  return uploadFail('Google Drive answered: ' + (why.error?.message || res.status), 502);
}

// /upload/...: what the signed-in user may do, and the parts of a started upload
async function handleUpload(request, url, user, event) {
  if (url.pathname === '/upload/can') return jsonReply(uploadRights(user));
  if (request.method === 'OPTIONS' || request.headers.get('origin') !== url.origin) return uploadFail('Wrong origin.', 403);
  const direct = url.pathname === '/upload/chunk';
  const asked = direct ? {} : await request.json().catch(() => ({}));
  let upload;
  try {
    upload = JSON.parse(await decryptString(direct ? request.headers.get('X-GDI-Upload') : asked.ticket, 'upload'));
  } catch (_) {
    return uploadFail('This upload is not known. Start it again.', 410);
  }
  const rights = uploadRights(user);
  if (upload.u !== user || upload.e < Date.now() || !gds[upload.o] || !(upload.f ? rights.link : rights.file)) return uploadFail('You are not allowed to upload.', 403);

  if (url.pathname === '/upload/status') return driveState(await sendPart(upload, null), upload, request, event);

  if (direct && request.method === 'PUT') {
    const range = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(request.headers.get('Content-Range') || '');
    const [from, to, total] = range ? range.slice(1).map(Number) : [];
    const length = to - from + 1;
    if (!range || total !== upload.s || to >= total || length < 1 || length > CHUNK_MOST * UPLOAD_MB || Number(request.headers.get('Content-Length')) !== length) return uploadFail('That part of the file does not fit.');
    return driveState(await sendPart(upload, request.body, from, to), upload, request, event);
  }

  if (url.pathname === '/upload/pull' && upload.f) {
    const from = Number(asked.from);
    const chunk = Math.min(Math.max(Math.floor(Number(asked.chunk) / UPLOAD_MB) || 1, 1), CHUNK_MOST) * UPLOAD_MB;
    if (!Number.isInteger(from) || from < 0 || from >= upload.s) return uploadFail('That part of the file does not fit.');
    const to = Math.min(from + chunk, upload.s) - 1;
    const part = await fetch(upload.f, { headers: { Range: `bytes=${from}-${to}`, 'Accept-Encoding': 'identity' } }).catch(() => null);
    // the whole file in one answer is as good, when the whole file was asked for
    const whole = part?.status === 200 && from === 0 && to === upload.s - 1;
    if (!part || (!whole && !(part.status === 206 && (part.headers.get('Content-Range') || '').startsWith(`bytes ${from}-${to}/`)))) {
      part?.body?.cancel().catch(() => {});
      return uploadFail('The link stopped giving the file' + (part ? ` (answered ${part.status}).` : '.'), 502);
    }
    try {
      return await driveState(await sendPart(upload, part.body, from, to), upload, request, event);
    } catch (error) {
      console.log(error.message);
      return uploadFail('The link sent less than it promised. Trying again.', 502);
    }
  }
  return uploadFail('Not found.', 404);
}

// ── Browser check ───────────────────────────────────────────────────────────
// Before the site is shown, the browser solves a small sum (proof of work) and
// sends what it is. It gets a signed pass for 30 days, tied to that browser.
// File links are never checked: players and download managers must open them.
// If the sum does not work out, Turnstile (when set up) lets a person through.
const PASS_DAYS = 30;
const CHECK_BITS = 15; // about a second of work for a browser
const AUTOMATED = /headless|bot\b|crawl|spider|curl|wget|python|scrapy|httpclient|go-http|node-fetch|axios/i;
const needsCheck = path => !/^\/(f\/|s\/|push\/image\/|player$|sw\.js$|logout$|google\/callback$|favicon\.ico$|robots\.txt$)/.test(path);

const passMac = (request, expires, print) => genIntegrity(`pass|${expires}|${print}|${request.headers.get('User-Agent') || ''}`);

async function hasPass(request) {
  const found = /(?:^|;\s*)gdi_pass=(\d+)\.([0-9a-f]{64})\.([0-9a-f]{64})/.exec(request.headers.get('cookie') || '');
  if (!found || Number(found[1]) < Date.now()) return false;
  return checkintegrity(found[3], await passMac(request, found[1], found[2]));
}

async function verifyBrowser(request, url) {
  const no = message => jsonReply({ ok: false, message }, 403);
  if (request.headers.get('origin') !== url.origin) return no('Wrong origin.');
  const sent = await request.json().catch(() => ({}));
  const print = /^[0-9a-f]{64}$/.test(sent.print) ? sent.print : '0'.repeat(64);
  if (sent.turnstile) {
    if (!turnstileReady(url) || !(await turnstilePassed(request, sent.turnstile))) return no('The Cloudflare check did not pass.');
  } else {
    const [expires, random, mac] = String(sent.challenge || '').split('.');
    if (!(Number(expires) > Date.now()) || !(await checkintegrity(mac, await genIntegrity(`check|${expires}|${random}`)))) return no('The check took too long.');
    if (sent.automated || AUTOMATED.test(request.headers.get('User-Agent') || '')) return no('This looks like an automated browser.');
    const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${sent.challenge}.${print}.${Number(sent.nonce)}`)));
    if (new DataView(sum.buffer).getUint32(0) >>> (32 - CHECK_BITS) !== 0) return no('The answer is wrong.');
  }
  const until = Date.now() + DAY * PASS_DAYS;
  return jsonReply({ ok: true }, 200, { 'Set-Cookie': `gdi_pass=${until}.${print}.${await passMac(request, until, print)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${PASS_DAYS * 86400}` });
}

async function askForCheck(request, url) {
  if (request.method !== 'GET' || !(request.headers.get('Accept') || '').includes('text/html')) {
    return jsonReply({ error: { code: 403, message: 'Open the site in a browser first.' } }, 403, { 'X-GDI-Check': '1' });
  }
  const expires = Date.now() + 5 * 60 * 1000;
  const random = randomHex(16);
  const challenge = `${expires}.${random}.${await genIntegrity(`check|${expires}|${random}`)}`;
  return new Response(checkPage(challenge, turnstileReady(url) ? authConfig.turnstile.sitekey : ''), {
    status: 403,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }
  });
}

function checkPage(challenge, sitekey) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Checking your browser</title>
<style>
html,body{margin:0;height:100%}
body{display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;overflow:hidden;background:radial-gradient(circle at 50% 38%,#13213f 0,#070b14 62%);color:#e8eefc;font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center}
main{width:100%;max-width:360px;animation:rise .6s cubic-bezier(.2,.9,.3,1.2) backwards}
h1{font-size:20px;margin:26px 0 6px}p{margin:0;color:#9aa8c7;font-size:14px}
.badge{position:relative;width:132px;height:132px;margin:0 auto}
.badge i{position:absolute;border-radius:50%;border:3px solid transparent}
.badge .r1{inset:0;border-top-color:#4b8dff;border-right-color:rgba(75,141,255,.25);animation:turn 1.3s linear infinite}
.badge .r2{inset:13px;border-bottom-color:#8b6bff;border-left-color:rgba(139,107,255,.25);animation:turn 1.9s linear infinite reverse}
.badge .wave{inset:26px;border:2px solid rgba(75,141,255,.55);animation:wave 2s ease-out infinite}
.badge .wave+.wave{animation-delay:1s}
.core{position:absolute;inset:26px;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:50%;background:linear-gradient(145deg,#2f6fe4,#1440a8);box-shadow:0 10px 36px -6px rgba(75,141,255,.65);animation:breathe 1.8s ease-in-out infinite;transition:background .35s,box-shadow .35s}
.core svg{width:46px;height:46px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.cloud{fill:#fff!important;stroke:none!important}
.tick{display:none;stroke-width:3!important;stroke-dasharray:30;stroke-dashoffset:30}
.scan{position:absolute;left:0;right:0;height:22px;background:linear-gradient(transparent,rgba(255,255,255,.45),transparent);animation:scan 1.5s ease-in-out infinite}
.dots{display:flex;justify-content:center;gap:7px;margin-top:18px}
.dots b{width:7px;height:7px;border-radius:50%;background:#4b8dff;animation:hop 1.1s ease-in-out infinite}
.dots b:nth-child(2){animation-delay:.15s}.dots b:nth-child(3){animation-delay:.3s}
#person{margin-top:18px}
/* passed */
.ok .badge i{border-color:#2fce7f;animation:none;transition:border-color .35s}
.ok .badge .wave{animation:wave .8s ease-out 1}
.ok .core{background:linear-gradient(145deg,#2fce7f,#12864d);box-shadow:0 10px 40px -4px rgba(47,206,127,.7);animation:pop .5s cubic-bezier(.2,.9,.3,1.6)}
.ok .cloud,.ok .scan,.ok .dots,.stuck .scan,.stuck .dots,.stuck .wave{display:none}
.ok .tick{display:block;animation:draw .45s ease .1s forwards}
/* waiting for the visitor */
.stuck .badge i{animation:none;border-color:rgba(245,176,66,.45)}
.stuck .core{background:linear-gradient(145deg,#f5b042,#b9740f);box-shadow:0 10px 36px -6px rgba(245,176,66,.55);animation:none}
@keyframes turn{to{transform:rotate(360deg)}}
@keyframes wave{from{transform:scale(1);opacity:1}to{transform:scale(1.75);opacity:0}}
@keyframes breathe{50%{transform:scale(1.07)}}
@keyframes scan{0%{top:-24px}100%{top:100%}}
@keyframes hop{40%{transform:translateY(-7px);opacity:.5}}
@keyframes pop{from{transform:scale(.6)}}
@keyframes draw{to{stroke-dashoffset:0}}
@keyframes rise{from{opacity:0;transform:translateY(18px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}.ok .tick{stroke-dashoffset:0}}
</style></head><body>
<main><div class="badge" aria-hidden="true"><i class="wave"></i><i class="wave"></i><i class="r1"></i><i class="r2"></i>
<div class="core"><svg viewBox="0 0 24 24"><path class="cloud" d="M7 18a5 5 0 0 1-.6-9.96A6 6 0 0 1 18 9.6 4.2 4.2 0 0 1 17.4 18Z"/><path class="tick" d="M5 12.5l4.5 4.5L19 7.5"/></svg><span class="scan"></span></div></div>
<h1 id="head">Checking your browser</h1><p id="say" role="status">This takes a moment, and only now and then.</p><div class="dots" aria-hidden="true"><b></b><b></b><b></b></div><div id="person"></div>
<noscript><p>Switch JavaScript on to open this site.</p></noscript></main>
<script>
(function () {
  var challenge = '${challenge}', bits = ${CHECK_BITS}, sitekey = '${escapeHtml(sitekey || '')}';
  var done = false, asked = false;
  var say = function (text) { document.getElementById('say').textContent = text; };
  var digest = function (text) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); };
  var hex = function (buffer) { return Array.from(new Uint8Array(buffer), function (b) { return b.toString(16).padStart(2, '0'); }).join(''); };

  function facts() {
    var canvas = document.createElement('canvas');
    var pen = canvas.getContext('2d');
    if (pen) { pen.font = '16px serif'; pen.fillStyle = '#369'; pen.fillText('gdi browser check', 2, 18); }
    return [navigator.userAgent, navigator.language, screen.width, screen.height, screen.colorDepth,
      Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.hardwareConcurrency, pen ? canvas.toDataURL() : ''].join('|');
  }

  function stop(text) {
    document.body.className = 'stuck';
    say(text);
  }

  // the way through for a person when the check is stuck or has refused
  function askPerson(text) {
    if (done || asked) return;
    asked = true;
    if (!sitekey) return stop(text + ' Reload the page to try again.');
    stop(text + ' Please confirm below that you are a person.');
    var script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.onload = function () {
      turnstile.render('#person', { sitekey: sitekey, theme: 'dark', callback: function (token) { send({ turnstile: token }); } });
    };
    script.onerror = function () { stop('The Cloudflare check could not be loaded. Reload the page to try again.'); };
    document.head.appendChild(script);
  }

  var print = '';
  function send(answer) {
    answer.print = print;
    return fetch('/__check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(answer) })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res.ok) return askPerson(res.message);
        // back here within seconds of passing: the browser is not keeping the cookie
        var last = Number(sessionStorage.getItem('gdi-passed') || 0);
        if (Date.now() - last < 10000) return stop('Allow cookies for this site, then reload the page.');
        sessionStorage.setItem('gdi-passed', String(Date.now()));
        done = true;
        // the tick is shown, then the site opens
        document.body.className = 'ok';
        document.getElementById('head').textContent = 'You are in';
        say('Opening the site…');
        document.getElementById('person').textContent = '';
        setTimeout(function () { location.reload(); }, 800);
      })
      .catch(function () { askPerson('The check could not reach the site.'); });
  }

  async function solve() {
    print = hex(await digest(facts()));
    for (var start = 0; !done && !asked; start += 400) {
      var sums = [];
      for (var i = 0; i < 400; i++) sums.push(digest(challenge + '.' + print + '.' + (start + i)));
      var found = (await Promise.all(sums)).findIndex(function (sum) { return new DataView(sum).getUint32(0) >>> (32 - bits) === 0; });
      if (found >= 0) return send({ challenge: challenge, nonce: start + found, automated: navigator.webdriver === true });
    }
  }

  setTimeout(function () { askPerson('This is taking longer than it should.'); }, 12000);
  if (window.crypto && crypto.subtle) solve().catch(function () { askPerson('The check did not work in this browser.'); });
  else askPerson('The check does not work in this browser.');
})();
</script></body></html>`;
}

// ── Admin session ───────────────────────────────────────────────────────────

// signs admin cookies: changes with the account, which signs everyone else out
const adminKey = () => adminAccount()?.session_key || ADMIN_PASSWORD;

async function adminMac(text) {
  return genIntegrity('admin|' + text, adminKey());
}

async function adminLoginMatches(username, password) {
  const account = adminAccount();
  if (account) return username === account.username && passwordMatches(account, password);
  const given = await genIntegrity(`${username}\n${password}`, 'login');
  return checkintegrity(given, await genIntegrity(`${ADMIN_USERNAME}\n${ADMIN_PASSWORD}`, 'login'));
}

async function adminCookie() {
  const until = Date.now() + 12 * 3600 * 1000;
  return `gdi_admin=${until}.${await adminMac(until)}; Path=/admin; HttpOnly; Secure; SameSite=Lax; Max-Age=43200`;
}

async function isAdmin(request) {
  const m = /(?:^|;\s*)gdi_admin=(\d+)\.([0-9a-f]+)/.exec(request.headers.get('cookie') || '');
  if (!m || Number(m[1]) < Date.now()) return false;
  return checkintegrity(m[2], await adminMac(m[1]));
}

function jsonReply(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }
  });
}

function randomHex(bytes) {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), b => b.toString(16).padStart(2, '0')).join('');
}

// ── Settings from the admin form ────────────────────────────────────────────

// Names end up inside pages, so characters that could form markup are removed
const cleanText = (v, max = 120) => String(v || '').replace(/[<>"`\\]/g, '').trim().slice(0, max);
const cleanLink = v => (/^(https?:\/\/|mailto:)[^\s<>"'`\\]+$/i.test(String(v || '').trim()) ? String(v).trim() : '');

const FEATURE_SWITCHES = ['search_all_drives', 'turnstile', 'google_login', 'single_session', 'ip_changed_action', 'enable_ip_lock', 'disable_anonymous_download', 'direct_link_protection', 'push', 'telegram', 'tg_signins', 'tg_updates', 'tg_errors', 'tg_daily', 'tg_contact', 'tg_chat', 'tg_uploads', 'upload_users', 'upload_links', 'browser_check', 'short_links', 'disable_audio_download', 'display_download', 'file_details', 'allow_selecting_files', 'render_head_md', 'render_readme_md', 'show_quota', 'hide_footer', 'debug_mode', 'enable_password_file_verify'];
const listOf = value => String(value || '').split(/[\s,]+/).filter(Boolean);

// Returns the settings to keep (not secret) and the secrets to replace
function fromForm(form, old, secrets) {
  const s = {
    ...old,
    siteName: cleanText(form.siteName) || 'gdi.js.org',
    client_id: cleanText(form.client_id, 300),
    private: Boolean(form.private),
    cors: Boolean(form.cors),
    player: ['gdi', 'videojs', 'plyr', 'dplayer'].includes(form.player) ? form.player : 'gdi',
    company_name: cleanText(form.company_name),
    company_link: cleanLink(form.company_link),
    contact_link: cleanLink(form.contact_link),
    telegram_chat_id: /^-?\d{4,20}$/.test(cleanText(form.telegram_chat_id, 40)) ? cleanText(form.telegram_chat_id, 40) : '',
    display_size: Boolean(form.display_size),
    display_time: Boolean(form.display_time),
    disable_video_download: Boolean(form.disable_video_download),
    auto_update: Boolean(form.auto_update),
    file_link_expiry: Math.min(Math.max(parseInt(form.file_link_expiry) || 7, 1), 365),
    upload_max_mb: Math.min(Math.max(parseInt(form.upload_max_mb) || 2048, 1), 5000000),
    upload_chunk_mb: Math.min(Math.max(parseInt(form.upload_chunk_mb) || 32, 8), CHUNK_MOST),
    google_emails: listOf(form.google_emails).map(x => cleanText(x, 200).toLowerCase()).filter(x => x.includes('@')),
    blocked_region: listOf(form.blocked_region).map(x => x.toUpperCase()).filter(x => /^[A-Z]{2}$/.test(x)),
    blocked_asn: listOf(form.blocked_asn).map(Number).filter(x => x > 0),
  };
  for (const key of FEATURE_SWITCHES) s[key] = Boolean(form[key]);
  s.roots = (Array.isArray(form.roots) ? form.roots : [])
    .map(r => {
      const id = cleanText(r.id, 100) || 'root';
      const type = id === 'root' ? 'root' : (r.type === 'folder' ? 'folder' : 'shared_drive');
      return { id, type, name: cleanText(r.name), protect_file_link: Boolean(r.protect_file_link), hidden: Boolean(r.hidden) };
    })
    .filter(r => r.name);
  if (!s.roots.length) throw new Error('Add at least one drive with a name.');
  if (s.roots.every(r => r.hidden)) throw new Error('Every drive is hidden. Show at least one.');

  // A secret field left empty keeps what is stored
  const next = { ...secrets };
  let serviceAccount = '';
  if (form.client_secret) next.client_secret = String(form.client_secret).trim();
  if (form.telegram_token) {
    const token = String(form.telegram_token).trim();
    if (!/^\d+:[\w-]{30,}$/.test(token)) throw new Error('That is not a Telegram bot token. BotFather gives one like 123456789:AA…');
    next.telegram_token = token;
  }
  if (form.refresh_token) {
    next.refresh_token = String(form.refresh_token).trim();
    s.auth_mode = 'oauth';
  }
  if (form.service_account_json) {
    const sa = JSON.parse(form.service_account_json);
    if (!sa.client_email || !sa.private_key) throw new Error('That is not a service account key file.');
    serviceAccount = JSON.stringify(sa);
    s.auth_mode = 'service_account';
  }
  if (s.telegram && !(next.telegram_token && s.telegram_chat_id)) {
    throw new Error('To switch on Telegram, fill in both the bot token and the chat ID (digits), or untick “Send reports to Telegram”.');
  }
  const lines = String(form.users || '').split('\n').map(line => line.trim()).filter(Boolean);
  if (lines.length) {
    next.users = lines.map(line => {
      const at = line.indexOf(':');
      const username = cleanText(line.slice(0, at), 200);
      const password = line.slice(at + 1);
      if (at < 1 || !username || !password) throw new Error('Write each extra user as name:password.');
      return { username, password };
    }).filter(u => u.username !== adminAccount()?.username);
  }
  if (form.remove_users) next.users = [];
  s.user_names = (next.users || []).map(u => u.username);
  return { settings: s, secrets: next, serviceAccount };
}

// ── Self update ─────────────────────────────────────────────────────────────

const PACKAGE_NAME = '@googledrive/index';

async function cloudflareApi(token, path, init = {}) {
  const res = await fetch('https://api.cloudflare.com/client/v4' + path, {
    ...init,
    headers: { Authorization: 'Bearer ' + token, ...(init.headers || {}) }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.errors?.[0]?.message || 'Cloudflare answered ' + res.status);
  }
  return data.result;
}

// Only newer releases of the same major version are installed on their own
function isNewerRelease(candidate, current) {
  if (!/^\d+\.\d+\.\d+$/.test(candidate)) return false;
  const a = candidate.split('.').map(Number);
  const b = current.split('.').map(Number);
  if (a[0] !== b[0]) return false;
  return a[1] !== b[1] ? a[1] > b[1] : a[2] > b[2];
}

async function putSecret(settings, name, text) {
  if (!CF_API_TOKEN || !settings.cf_account_id) throw new Error(TOKEN_MISSING);
  await cloudflareApi(CF_API_TOKEN, `/accounts/${settings.cf_account_id}/workers/scripts/${settings.cf_script_name}/secrets`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, text, type: 'secret_text' })
  });
}

// Store secrets. rev lets the admin page see when the new ones are live.
async function saveSecrets(settings, secrets, serviceAccount) {
  const next = {
    ...secrets,
    crypto_key: secrets.crypto_key || randomHex(16),
    hmac_key: secrets.hmac_key || randomHex(32),
    rev: Date.now(),
  };
  if (serviceAccount) await putSecret(settings, 'GDI_SERVICE_ACCOUNT', serviceAccount);
  await putSecret(settings, 'GDI_SECRETS', JSON.stringify(next));
  await dbPut('secrets_rev', String(next.rev));
}

async function secretsArePending() {
  return Number(await dbGet('secrets_rev') || 0) > Number(readSecrets().rev || 0);
}

async function latestVersion() {
  const res = await fetch(`https://registry.npmjs.org/${PACKAGE_NAME}/latest`, { cf: { cacheTtl: 0 } });
  if (!res.ok) throw new Error('Could not read the latest version (npm answered ' + res.status + ').');
  return (await res.json()).version;
}

// Download a release, write the settings into it and replace this Worker's code
async function buildAndUpload(version, settings) {
  if (!CF_API_TOKEN || !settings.cf_account_id) throw new Error(TOKEN_MISSING);
  const res = await fetch(`https://cdn.jsdelivr.net/npm/${PACKAGE_NAME}@${version}/src/worker.js`);
  if (!res.ok) throw new Error(`Could not download version ${version} (${res.status}).`);
  const source = await res.text();
  const marker = /^const EMBEDDED_CONFIG = .*; \/\/ GDI:CONFIG\r?$/m;
  // refuse anything that is not a complete script able to do this again
  if (!source.includes(`const CDN_VERSION = '${version}';`) || !source.includes('export default') || !source.includes('async function buildAndUpload(') || !marker.test(source)) {
    throw new Error(`Version ${version} is not a script this install can switch to.`);
  }
  const code = source.replace(marker, () => `const EMBEDDED_CONFIG = ${JSON.stringify(settings)}; // GDI:CONFIG`);

  const form = new FormData();
  form.append('metadata', JSON.stringify({ main_module: 'worker.js' }));
  form.append('worker.js', new Blob([code], { type: 'application/javascript+module' }), 'worker.js');
  // the /content address replaces the code only: bindings, secrets and triggers stay
  await cloudflareApi(CF_API_TOKEN, `/accounts/${settings.cf_account_id}/workers/scripts/${settings.cf_script_name}/content`, { method: 'PUT', body: form });
}

async function runUpdate(settings) {
  const latest = await latestVersion();
  if (!isNewerRelease(latest, CDN_VERSION)) return `No update: running ${CDN_VERSION}, latest is ${latest}.`;
  await buildAndUpload(latest, settings);
  return `Updated from ${CDN_VERSION} to ${latest}.`;
}

async function updateAndRecord(settings) {
  let message;
  try {
    message = await runUpdate(settings);
  } catch (error) {
    message = 'Update failed: ' + error.message;
  }
  await dbPut('last_update', JSON.stringify({ at: new Date().toISOString(), message }));
  if (!message.startsWith('No update')) await tellAdmin('updates', '🔄 ' + message);
  return message;
}

// ── Going back to an older release ──────────────────────────────────────────
// 2.6.0 is the first release that can update itself, so from any version after
// it there is a way forward again.
const FIRST_UPDATABLE = '2.6.0';

async function olderVersions() {
  const res = await fetch(`https://registry.npmjs.org/${PACKAGE_NAME}`, { headers: { Accept: 'application/vnd.npm.install-v1+json' }, cf: { cacheTtl: 0 } });
  if (!res.ok) throw new Error('Could not read the list of versions (npm answered ' + res.status + ').');
  const newer = (a, b) => isNewerRelease(a, b);
  return Object.keys((await res.json()).versions || {})
    .filter(v => (v === FIRST_UPDATABLE || newer(v, FIRST_UPDATABLE)) && newer(CDN_VERSION, v))
    .sort((a, b) => (newer(a, b) ? -1 : 1));
}

async function rollBack(version) {
  if (!(await olderVersions()).includes(version)) throw new Error('Choose one of the listed versions.');
  const old = await readSettings();
  // or tomorrow's update would bring the newer version straight back
  const settings = { ...old, auto_update: false, rev: Date.now() };
  await buildAndUpload(version, settings);
  await writeSettings(settings);
  let note = '';
  // what only newer versions understand is switched off outside the script too
  if (settings.push) {
    await cloudflareApi(CF_API_TOKEN, `/accounts/${settings.cf_account_id}/workers/scripts/${settings.cf_script_name}/schedules`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([{ cron: DAILY }])
    }).catch(error => { note = ' The cron job could not be set back to daily: ' + error.message; });
  }
  const token = readSecrets().telegram_token;
  if (token && settings.tg_chat) await telegramCall(token, 'deleteWebhook').catch(() => {});
  const message = `Rolled back from ${CDN_VERSION} to ${version}. Automatic updates are now off.`;
  await dbPut('last_update', JSON.stringify({ at: new Date().toISOString(), message }));
  await tellAdmin('updates', '↩️ ' + message);
  return message + note;
}

async function handleScheduled() {
  if (!isManaged()) return;
  const settings = await readSettings();
  const note = settings.auto_update && CF_API_TOKEN ? await updateAndRecord(settings) : '';
  if (authConfig.telegram?.daily) await dailyReport(note);
  if (DB) {
    for (const table of ['gdi_chat', 'gdi_chat_ids']) {
      await DB.prepare(`DELETE FROM ${table} WHERE at < ?`).bind(Date.now() - CHAT_KEEP).run().catch(() => {});
    }
  }
}

// The Process button: save everything, then write it into the newest script
async function processSetup(form, url) {
  if (await secretsArePending()) throw new Error('The last secrets are still being applied. Try again in a few seconds.');
  const old = await readSettings();
  const stored = readSecrets();
  const { settings, secrets, serviceAccount } = fromForm(form, old, stored);
  Object.assign(settings, await findTarget(url));
  const hasAccount = settings.auth_mode === 'service_account'
    ? Boolean(serviceAccount || GDI_SERVICE_ACCOUNT)
    : Boolean(settings.client_id && secrets.client_secret && secrets.refresh_token);
  if (!hasAccount) throw new Error('Connect Google Drive first.');

  // check new credentials before anything is replaced
  let note = await setUpTurnstile(settings, secrets, url.hostname);
  if (settings.push) {
    if (!secrets.vapid) secrets.vapid = await newVapidKeys();
    settings.push_key = secrets.vapid.publicKey;
    settings.push_origin = url.origin;
  }
  const changed = serviceAccount || form.client_secret || form.refresh_token || settings.client_id !== old.client_id;
  if (changed) {
    Object.assign(authConfig, {
      client_id: settings.client_id,
      client_secret: secrets.client_secret,
      refresh_token: secrets.refresh_token,
      service_account: settings.auth_mode === 'service_account',
      service_account_json: settings.auth_mode === 'service_account' ? JSON.parse(serviceAccount || GDI_SERVICE_ACCOUNT) : undefined,
      expires: undefined,
    });
    applied_signature = ''; // put the stored ones back on the next request
    await getAccessToken().catch(() => { throw new Error('Google rejected these credentials.'); });
  }

  if (!stored.crypto_key || serviceAccount || JSON.stringify(secrets) !== JSON.stringify(stored)) {
    await saveSecrets(settings, secrets, serviceAccount);
  }
  settings.rev = Date.now();
  await writeSettings(settings);

  const latest = await latestVersion();
  // with automatic updates off (as after a roll back) Process keeps the version that is running
  const version = settings.auto_update && isNewerRelease(latest, CDN_VERSION) ? latest : CDN_VERSION;
  await buildAndUpload(version, settings);
  // notifications need the cron job every minute; one trigger does the daily work too
  if (settings.push || old.push) {
    await cloudflareApi(CF_API_TOKEN, `/accounts/${settings.cf_account_id}/workers/scripts/${settings.cf_script_name}/schedules`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([{ cron: settings.push ? EVERY_MINUTE : DAILY }])
    }).catch(error => { note += ' The schedule for notifications could not be set: ' + error.message; });
  }
  // Process looks for a newer release too, so the settings page's "Last check" line must say so
  const checked = version !== CDN_VERSION ? `Updated from ${CDN_VERSION} to ${version}.`
    : `${!settings.auto_update && isNewerRelease(latest, CDN_VERSION) ? 'Automatic updates are off' : 'No update'}: running ${version}, latest is ${latest}.`;
  await dbPut('last_update', JSON.stringify({ at: new Date().toISOString(), message: checked }));
  const telegram = telegramConfig(settings, secrets);
  if (telegram?.chats && telegram.contact) {
    await setWebhook(telegram, url.origin).catch(error => { note += ' The chat could not be connected: ' + error.message; });
  } else if (old.tg_chat && secrets.telegram_token) {
    await telegramCall(secrets.telegram_token, 'deleteWebhook').catch(() => {});
  }
  await tellAdmin('updates', '🔄 Site updated: settings saved, running version ' + version + '.', telegramConfig(settings, secrets));
  return { rev: settings.rev, message: 'Done. Your settings are now part of the Worker (version ' + version + ').' + note };
}

const TOKEN_MISSING = 'Add the secret CF_API_TOKEN to this Worker (Cloudflare dashboard → your Worker → Settings → Variables and Secrets), then reload this page.';

// Which account and Worker is this? Worked out from the token and the address.
async function findTarget(url) {
  if (!CF_API_TOKEN) throw new Error(TOKEN_MISSING);
  const accounts = await cloudflareApi(CF_API_TOKEN, '/accounts?per_page=50');
  const label = url.hostname.endsWith('.workers.dev') ? url.hostname.split('.')[0] : '';
  for (const { id } of accounts) {
    let script = label;
    if (!script) {
      const domains = await cloudflareApi(CF_API_TOKEN, `/accounts/${id}/workers/domains?hostname=${url.hostname}`).catch(() => []);
      script = domains?.[0]?.service || 'gdi';
    }
    const found = await cloudflareApi(CF_API_TOKEN, `/accounts/${id}/workers/scripts/${script}/settings`).then(() => true, () => false);
    if (found) return { cf_account_id: id, cf_script_name: script };
  }
  throw new Error('The API token cannot reach this Worker. Create it with the “Edit Cloudflare Workers” template (add Account → Turnstile → Edit for the bot check) for the account this Worker is in.');
}

async function createAccount(form, url) {
  const username = cleanText(form.username, 100);
  const password = String(form.password || '');
  if (!username || username.includes(':')) throw new Error('Choose a username without “:”.');
  if (password.length < 8) throw new Error('Use a password of at least 8 characters.');
  const settings = { ...(await readSettings()), ...(await findTarget(url)) };
  const salt = randomHex(16);
  const account = { username, salt, hash: await hashPassword(password, salt), session_key: randomHex(32) };
  await writeSettings(settings);
  await putSecret(settings, 'GDI_ADMIN', JSON.stringify(account));
}

// ── Google sign-in for the Drive owner ──────────────────────────────────────

const googleRedirect = url => url.origin + '/google/callback';

const oauthCookie = (value, age) => `gdi_oauth=${value}; Path=/google/callback; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;

async function passwordKey() {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('oauth|' + adminKey()));
  return crypto.subtle.importKey('raw', hash, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

async function seal(value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await passwordKey(), new TextEncoder().encode(JSON.stringify(value))));
  return btoa(String.fromCharCode(...iv, ...data));
}

async function unseal(text) {
  const bytes = Uint8Array.from(atob(text), c => c.charCodeAt(0));
  const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, await passwordKey(), bytes.slice(12));
  return JSON.parse(new TextDecoder().decode(data));
}

// Answers with the Google address to visit
async function googleStart(request, url) {
  const form = await request.json();
  const clientId = cleanText(form.client_id, 300);
  const clientSecret = String(form.client_secret || '').trim() || readSecrets().client_secret;
  if (!clientId || !clientSecret) throw new Error('Enter the Client ID and Client Secret first.');
  const until = String(Date.now() + 10 * 60 * 1000);
  const query = enQuery({
    client_id: clientId,
    redirect_uri: googleRedirect(url),
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/drive',
    access_type: 'offline',
    prompt: 'consent',
    state: `admin.${until}.${await adminMac(until)}`,
  });
  return jsonReply({ ok: true, url: 'https://accounts.google.com/o/oauth2/v2/auth?' + query }, 200, {
    'Set-Cookie': oauthCookie(await seal({ clientId, clientSecret }), 600)
  });
}

async function googleCallback(request, url) {
  const back = (key, text) => new Response('', { status: 302, headers: { Location: `${url.origin}/admin?${key}=${encodeURIComponent(text)}`, 'Set-Cookie': oauthCookie('', 0) } });
  const [, until, mac] = (url.searchParams.get('state') || '').split('.');
  const cookie = /(?:^|;\s*)gdi_oauth=([^;]+)/.exec(request.headers.get('cookie') || '');
  if (!cookie || !(Number(until) > Date.now()) || !(await checkintegrity(mac, await adminMac(until)))) {
    return back('error', 'The Google sign-in took too long. Try again.');
  }
  const { clientId, clientSecret } = await unseal(cookie[1]);
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: enQuery({
      code: url.searchParams.get('code') || '',
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: googleRedirect(url),
      grant_type: 'authorization_code',
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!data.refresh_token) return back('error', 'Google did not return access: ' + (data.error_description || data.error || res.status));
  const settings = { ...(await readSettings()), client_id: clientId, auth_mode: 'oauth', ...(await findTarget(url)) };
  await saveSecrets(settings, { ...readSecrets(), client_secret: clientSecret, refresh_token: data.refresh_token }, '');
  await writeSettings(settings);
  return back('ok', 'Google Drive is connected. Press Process to finish.');
}

async function listSharedDrives() {
  const token = await getAccessToken();
  const drives = [];
  let page = '';
  do {
    const res = await fetch('https://www.googleapis.com/drive/v3/drives?pageSize=100' + (page && '&pageToken=' + encodeURIComponent(page)), { headers: { Authorization: 'Bearer ' + token } });
    if (!res.ok) throw new Error('Google Drive answered ' + res.status);
    const data = await res.json();
    drives.push(...(data.drives || []));
    page = data.nextPageToken || '';
  } while (page);
  return drives;
}

// Finds what each ID is. A Worker may only call out about 50 times per request
// on the free plan, so the page sends a few at a time.
const NAMES_PER_REQUEST = 20;

async function namesOfIds(ids) {
  const token = await getAccessToken();
  const ask = path => fetch('https://www.googleapis.com/drive/v3/' + path, { headers: { Authorization: 'Bearer ' + token } });
  const found = [], failed = [];
  for (let i = 0; i < ids.length; i += 5) {
    await Promise.all(ids.slice(i, i + 5).map(async id => {
      let res = await ask('drives/' + encodeURIComponent(id));
      if (res.ok) return found.push({ id, name: (await res.json()).name, type: 'shared_drive' });
      // not a shared drive: it may be a folder
      if (res.status === 404) res = await ask('files/' + encodeURIComponent(id) + '?supportsAllDrives=true&fields=name,mimeType');
      if (!res.ok) return failed.push({ id, reason: res.status === 404 ? 'not found, or this account has no access' : 'Google answered ' + res.status + ', try again' });
      const file = await res.json();
      if (file.mimeType !== 'application/vnd.google-apps.folder') return failed.push({ id, reason: 'is a file, not a drive or folder' });
      found.push({ id, name: file.name, type: 'folder' });
    }));
  }
  return { found, failed };
}

// ── /admin ──────────────────────────────────────────────────────────────────

async function handleAdmin(request, url) {
  if (!adminKey()) {
    return new Response(adminShell('<h1>One step left</h1><p>Add a secret named <code>ADMIN_PASSWORD</code> to this Worker (Cloudflare dashboard → your Worker → Settings → Variables and Secrets), then reload this page.</p>'), {
      status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
  }
  const path = url.pathname;
  const post = request.method === 'POST';
  // forms of other sites must not be able to act as the admin
  if (post && request.headers.get('origin') !== url.origin) return jsonReply({ ok: false, message: 'Wrong origin.' }, 403);

  if (post && path === '/admin/api/login') {
    const { username, password, turnstile } = await request.json().catch(() => ({}));
    // not for the deploy login: removing GDI_ADMIN must always let the owner back in
    if (adminAccount() && turnstileOn(url) && !(await turnstilePassed(request, turnstile))) {
      return jsonReply({ ok: false, message: CHECK_FAILED }, 401);
    }
    const lock_key = lockKey('admin', request);
    const attempt = await countAttempt(lock_key);
    if (attempt.fails > LOCK_AFTER) return jsonReply({ ok: false, message: lockMessage(attempt) }, 429);
    if (!(await adminLoginMatches(String(username || ''), String(password || '')))) {
      await sleep(1000);
      if (attempt.fails >= LOCK_AFTER) return jsonReply({ ok: false, message: lockMessage(attempt) }, 429);
      return jsonReply({ ok: false, message: 'Wrong username or password.' }, 401);
    }
    await clearAttempts(lock_key);
    return jsonReply({ ok: true }, 200, { 'Set-Cookie': await adminCookie() });
  }

  // Google comes back here without the admin cookie: the sealed cookie that only a signed-in
  // admin receives, and the signed state, are the proof
  if (path === '/google/callback') {
    try {
      return await googleCallback(request, url);
    } catch (_) {
      return Response.redirect(url.origin + '/admin?error=' + encodeURIComponent('The Google sign-in could not be finished. Try again.'), 302);
    }
  }

  const admin = await isAdmin(request);
  if (path === '/admin' || path === '/setup') {
    return new Response(adminShell(admin ? admin_form : admin_login.replace('<!--turnstile-->', adminAccount() ? turnstileWidget(url) : '')), {
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'same-origin' }
    });
  }
  if (!admin) {
    return path.startsWith('/admin/api/') ? jsonReply({ ok: false, message: 'Sign in again.' }, 401) : Response.redirect(url.origin + '/admin', 302);
  }

  // signed in with the deploy login: only the account can be created
  if (!adminAccount() && path.startsWith('/admin/') && !['/admin/api/account', '/admin/api/settings', '/admin/api/logout'].includes(path)) {
    return jsonReply({ ok: false, message: 'Create your admin account first.' }, 403);
  }
  try {
    if (path === '/admin/api/account' && post) {
      await createAccount(await request.json(), url);
      return jsonReply({ ok: true });
    }
    if (path === '/admin/api/google' && post) return await googleStart(request, url);
    if (path === '/admin/api/settings' && !post) {
      if (!adminAccount()) return jsonReply({ ok: true, has_account: false, has_token: Boolean(CF_API_TOKEN) });
      const settings = await readSettings();
      const secrets = readSecrets();
      const last = await dbGet('last_update');
      return jsonReply({
        ok: true,
        has_account: true,
        admin_name: adminAccount().username,
        settings,
        saved: {
          client_secret: Boolean(secrets.client_secret),
          refresh_token: Boolean(secrets.refresh_token),
          telegram_token: Boolean(secrets.telegram_token),
          service_account_json: Boolean(GDI_SERVICE_ACCOUNT),
        },
        connected: settings.auth_mode === 'service_account' ? Boolean(GDI_SERVICE_ACCOUNT) : Boolean(secrets.refresh_token),
        pending: await secretsArePending(),
        applied_rev: EMBEDDED_CONFIG?.rev || 0,
        ready: isConfigured(),
        redirect_uri: googleRedirect(url),
        version: CDN_VERSION,
        has_token: Boolean(CF_API_TOKEN),
        last_update: last ? JSON.parse(last) : null,
      });
    }
    if (path === '/admin/api/settings') return new Response('Not found.', { status: 404 });
    if (path === '/admin/api/process' && post) return jsonReply({ ok: true, ...(await processSetup(await request.json(), url)) });
    if ((path === '/admin/api/drives' || path === '/admin/api/names') && post) {
      if (!isConfigured()) {
        // before the first Process: use the stored credentials
        applySettings(await readSettings(), readSecrets());
        applied_signature = '';
      }
      if (!isConfigured()) {
        if (await secretsArePending()) throw new Error('Your Google sign in is still being applied. Try again in a few seconds.');
        throw new Error('Google Drive is not connected yet. Press "Sign in with Google" first, or fill in a refresh token or service account and press Process.');
      }
      if (path === '/admin/api/names') {
        const { ids } = await request.json();
        const wanted = (Array.isArray(ids) ? ids : []).map(String).filter(id => /^[\w-]{8,100}$/.test(id));
        return jsonReply({ ok: true, ...(await namesOfIds(wanted.slice(0, NAMES_PER_REQUEST))) });
      }
      return jsonReply({ ok: true, drives: await listSharedDrives() });
    }
    if (path === '/admin/api/versions' && !post) return jsonReply({ ok: true, versions: await olderVersions() });
    if (path === '/admin/api/rollback' && post) return jsonReply({ ok: true, message: await rollBack(String((await request.json()).version || '')) });
    if (path === '/admin/api/push') {
      if (!DB) throw new Error('Notifications need a D1 database.');
      // for a message sent from here, before the next request has read the settings
      if (post) {
        const settings = await readSettings();
        if (!settings.push || !settings.push_key) throw new Error('Tick “Push notifications” and press Process first.');
        const at = await createPush(await request.json(), url);
        if (at <= Date.now()) await sendDuePushes();
        return jsonReply({ ok: true, message: at <= Date.now() ? 'Sending now.' : 'Scheduled.' });
      }
      await pushTables();
      const people = await DB.prepare('SELECT COUNT(*) AS n FROM gdi_push_subs').first();
      const { results } = await DB.prepare('SELECT id, payload, send_at, sent, failed, done FROM gdi_push_msgs ORDER BY id DESC LIMIT 30').all();
      return jsonReply({ ok: true, subscribers: people.n, messages: results.map(m => ({ id: m.id, title: JSON.parse(m.payload).title, at: m.send_at, sent: m.sent, failed: m.failed, done: Boolean(m.done) })) });
    }
    if (path === '/admin/api/push-delete' && post) {
      const { id } = await request.json();
      if (DB) await DB.prepare('DELETE FROM gdi_push_msgs WHERE id = ?').bind(Number(id) || 0).run();
      return jsonReply({ ok: true });
    }
    if (path === '/admin/api/telegram' && post) {
      const sent = await request.json();
      // the token typed now, or the saved one; it is used here and never sent back
      const token = String(sent.token || '').trim() || readSecrets().telegram_token;
      if (!token || !/^\d+:[\w-]{30,}$/.test(token)) throw new Error('Enter the bot token from BotFather first.');
      if (sent.action === 'find') {
        await telegramCall(token, 'deleteWebhook');
        const updates = await telegramCall(token, 'getUpdates', { limit: 50 }).finally(async () => {
          await setWebhook(authConfig.telegram, url.origin).catch(error => console.log(error.message));
        });
        const chat = updates.map(u => (u.message || u.channel_post || u.my_chat_member)?.chat).filter(Boolean).pop();
        if (!chat) throw new Error('No chat yet. Open your bot in Telegram, send it any message, then try again.');
        return jsonReply({ ok: true, chat: String(chat.id), message: 'Found: ' + (chat.title || chat.username || chat.first_name || chat.id) });
      }
      const chat = String(sent.chat || '').trim() || (await readSettings()).telegram_chat_id;
      if (!chat) throw new Error('Fill in the chat ID first.');
      if (sent.action === 'report') {
        const config = { token, chat, daily: true };
        authConfig.telegram = { ...(authConfig.telegram || {}), ...config };
        if (!(await dailyReport(''))) throw new Error('The report could not be sent. Check the token and chat ID.');
        return jsonReply({ ok: true, message: 'Report sent.' });
      }
      await telegramCall(token, 'sendMessage', { chat_id: chat, text: `${authConfig.siteName}\n✅ Telegram is connected.` });
      return jsonReply({ ok: true, message: 'Test message sent.' });
    }
    if (path === '/admin/api/links' && !post) {
      if (DB) await shortTable();
      const found = DB ? await DB.prepare('SELECT code, name, expires, hits FROM gdi_links ORDER BY expires DESC LIMIT 500').all() : { results: [] };
      return jsonReply({ ok: true, links: found.results });
    }
    if (path === '/admin/api/unlink' && post) {
      const { code } = await request.json();
      if (DB) await DB.prepare('DELETE FROM gdi_links WHERE code = ?').bind(String(code || '')).run();
      return jsonReply({ ok: true });
    }
    if (path === '/admin/api/unlock' && post) {
      if (DB) await DB.prepare("DELETE FROM gdi_logins WHERE key LIKE 'gdi_lock:user:%'").run().catch(() => {});
      memory_locks.clear();
      return jsonReply({ ok: true, message: 'Visitor logins are unlocked.' });
    }
    if (path === '/admin/api/update' && post) {
      const message = await updateAndRecord({ ...(await readSettings()), ...(await findTarget(url)) });
      return jsonReply({ ok: !message.startsWith('Update failed'), message });
    }
    if (path === '/admin/api/logout' && post) {
      return jsonReply({ ok: true }, 200, { 'Set-Cookie': 'gdi_admin=; Path=/admin; HttpOnly; Secure; SameSite=Lax; Max-Age=0' });
    }
  } catch (error) {
    console.log(error);
    return jsonReply({ ok: false, message: error.message }, 400);
  }
  return new Response('Not found.', { status: 404 });
}

function adminShell(body) {
  return `<!DOCTYPE html>
<html lang="en"><head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>Settings — gdi.js.org</title>
  <link rel="icon" href="${uiConfig.favicon}" sizes="32x32">
  <script>try{document.documentElement.setAttribute('data-bs-theme',localStorage.getItem('gdi-theme')||'dark')}catch(_){}</script>
  <link rel="stylesheet" href="${css_file}">
  <script src="${motion_js_file}"></script>
  ${busy_script}
</head><body><main class="gdi-admin">${body}</main></body></html>`;
}

const admin_login = `
<form id="f" class="gdi-admin-card gdi-admin-signin">
  <span class="gdi-brand" aria-hidden="true"></span>
  <h1>gdi.js.org</h1>
  <p class="gdi-admin-help">Sign in with your admin account. The first time, use the name and password from the deploy page.</p>
  <label class="gdi-field-label" for="username">Admin username</label>
  <input class="gdi-field-input" id="username" autocomplete="username" required autofocus>
  <label class="gdi-field-label" for="password">Admin password</label>
  <input class="gdi-field-input" id="password" type="password" autocomplete="current-password" required>
  <!--turnstile-->
  <p id="msg" class="gdi-admin-msg" role="alert"></p>
  <button class="gdi-btn gdi-btn-primary gdi-btn-full" type="submit">Continue</button>
</form>
<script>
if (location.search === '?created=1') {
  document.getElementById('msg').textContent = 'Account created. Sign in with it.';
  if (window.gdiDone) gdiDone('Account saved');
}
document.getElementById('f').onsubmit = async e => {
  e.preventDefault();
  const check = document.querySelector('[name="cf-turnstile-response"]');
  const body = JSON.stringify({ username: document.getElementById('username').value.trim(), password: document.getElementById('password').value, turnstile: check ? check.value : '' });
  document.getElementById('msg').textContent = '';
  busy('Signing in…');
  try {
    const r = await fetch('/admin/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    if (r.ok) return location.reload();
    document.getElementById('msg').textContent = (await r.json()).message;
    if (window.turnstile) turnstile.reset(); // a token works once
  } catch (error) {
    document.getElementById('msg').textContent = 'Could not reach the site. Check your connection and try again.';
  }
  busy();
};
</script>`;

const admin_form = `
<header class="gdi-admin-head"><h1><a href="/admin"><span class="gdi-brand gdi-brand-sm" aria-hidden="true"></span> Settings</a></h1><span><a class="gdi-btn gdi-btn-ghost" href="/" id="openindex" hidden>Open index</a> <button class="gdi-btn gdi-btn-ghost" type="button" id="logout">Sign out</button></span></header>
<p id="msg" class="gdi-admin-msg" role="status"></p>
<form id="accountform" class="gdi-admin-card" hidden>
  <h2>Create your admin account</h2>
  <p class="gdi-admin-help">From now on you sign in with this account. The name and password from the deploy page stop working.</p>
  <label class="gdi-field-label" for="new_username">Username</label>
  <input class="gdi-field-input" id="new_username" autocomplete="username" required>
  <label class="gdi-field-label" for="new_password">Password (8 characters or more)</label>
  <input class="gdi-field-input" id="new_password" type="password" autocomplete="new-password" minlength="8" required>
  <p><button class="gdi-btn gdi-btn-primary gdi-btn-full" type="submit" id="create">Create account</button></p>
</form>
<p class="gdi-admin-card gdi-admin-help" id="notoken" hidden>The secret <code>CF_API_TOKEN</code> is missing. It is normally filled in on Cloudflare’s deploy page. Add it under your Worker → Settings → Variables and Secrets (a token made with the <a href="https://dash.cloudflare.com/profile/api-tokens" target="_blank" rel="noopener">“Edit Cloudflare Workers” template</a>; add Account → Turnstile → Edit for the bot check on the sign-in pages), then reload this page.</p>
<div id="tools" class="gdi-admin-card gdi-tools" hidden>
  <input class="gdi-field-input" id="settings_q" type="search" placeholder="Search all settings and drives" aria-label="Search all settings and drives" autocomplete="off">
  <p class="gdi-admin-help" id="no_match" hidden>Nothing matches your search.</p>
</div>
<div class="gdi-settings">
<nav class="gdi-menu" id="menu" aria-label="Settings sections" hidden></nav>
<div class="gdi-panes">
<form id="f" novalidate hidden>
  <section class="gdi-admin-card" id="s-connect">
    <h2>Connect Google Drive</h2>
    <ol class="gdi-admin-help">
      <li>In <a href="https://console.cloud.google.com/apis/library/drive.googleapis.com" target="_blank" rel="noopener">Google Cloud</a>, enable the Google Drive API.</li>
      <li>Under <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener">Credentials</a>, create an OAuth client of type <b>Web application</b> and add this redirect URI:<br><code id="redirect_uri"></code></li>
      <li>Paste the two values here, then press <b>Sign in with Google</b>.</li>
    </ol>
    <label class="gdi-field-label" for="client_id">Client ID</label>
    <input class="gdi-field-input" id="client_id" autocomplete="off">
    <label class="gdi-field-label" for="client_secret">Client Secret</label>
    <input class="gdi-field-input" id="client_secret" type="password" autocomplete="off">
    <p><button class="gdi-btn gdi-btn-primary" type="button" id="connect">Sign in with Google</button> <span id="connected" class="gdi-admin-help"></span></p>
    <details><summary>Other ways: refresh token or service account</summary>
      <label class="gdi-field-label" for="refresh_token">Refresh token you already have</label>
      <input class="gdi-field-input" id="refresh_token" type="password" autocomplete="off">
      <label class="gdi-field-label" for="service_account_json">Service account key (contents of the .json file)</label>
      <textarea class="gdi-field-input" id="service_account_json" rows="4" spellcheck="false"></textarea>
    </details>
  </section>

  <section class="gdi-admin-card" id="s-drives">
    <h2>Drives to show</h2>
    <p class="gdi-admin-help">Use <code>root</code> for My Drive, or the ID of a shared drive or folder (the last part of its address in Google Drive).</p>
    <div class="gdi-admin-bar">
      <input class="gdi-field-input" id="drive_q" type="search" placeholder="Search by name or ID" aria-label="Search drives by name or ID" autocomplete="off">
      <select class="gdi-field-input" id="drive_view" aria-label="Which drives to list"><option value="all">All drives</option><option value="shown">On the site</option><option value="hidden">Hidden</option><option value="locked">Need sign-in</option><option value="duplicate">Duplicates</option></select>
    </div>
    <label class="gdi-picker-item gdi-picker-all"><input type="checkbox" id="drive_all"><span id="drive_count"></span></label>
    <div class="gdi-admin-bar" id="bulk">
      <button class="gdi-btn gdi-btn-ghost" type="button" data-bulk="hide">Hide</button>
      <button class="gdi-btn gdi-btn-ghost" type="button" data-bulk="show">Show</button>
      <button class="gdi-btn gdi-btn-ghost" type="button" data-bulk="lock">Need sign-in</button>
      <button class="gdi-btn gdi-btn-ghost" type="button" data-bulk="unlock">No sign-in</button>
      <button class="gdi-btn gdi-btn-ghost" type="button" data-bulk="remove">Remove</button>
      <button class="gdi-btn gdi-btn-ghost" type="button" id="sort">Sort A–Z</button>
    </div>
    <div id="roots" class="gdi-roots"></div>
    <p><button class="gdi-btn gdi-btn-ghost" type="button" id="add">Add drive</button> <button class="gdi-btn gdi-btn-ghost" type="button" id="import">Find from my shared drives</button> <button class="gdi-btn gdi-btn-ghost" type="button" id="import_ids">Import a list of IDs</button></p>
  </section>

  <section class="gdi-admin-card" id="s-site">
    <h2>Site</h2>
    <label class="gdi-field-label" for="siteName">Site name</label>
    <input class="gdi-field-input" id="siteName">
    <label class="gdi-check"><input type="checkbox" id="private"> Require sign-in to see the files (your admin name and password work)</label>
    <label class="gdi-field-label" for="users">More users, one <code>name:password</code> per line</label>
    <textarea class="gdi-field-input" id="users" rows="2" spellcheck="false" autocomplete="off"></textarea>
    <p class="gdi-admin-help" id="user_names"></p>
    <label class="gdi-check" id="remove_users_row"><input type="checkbox" id="remove_users"> Remove all extra users</label>
    <label class="gdi-field-label" for="player">Video player</label>
    <select class="gdi-field-input" id="player"><option value="gdi">GDI Player</option><option value="videojs">Video.js</option><option value="plyr">Plyr</option><option value="dplayer">DPlayer</option></select>
    <label class="gdi-check"><input type="checkbox" id="display_size"> Show file sizes</label>
    <label class="gdi-check"><input type="checkbox" id="display_time"> Show modified time</label>
    <label class="gdi-check"><input type="checkbox" id="disable_video_download"> Hide the download buttons under videos</label>
    <label class="gdi-check"><input type="checkbox" id="display_download"> Show download icons</label>
    <label class="gdi-check"><input type="checkbox" id="file_details"> Details panel on file pages: dates, checksums, camera information</label>
    <label class="gdi-check"><input type="checkbox" id="disable_audio_download"> Hide the download button on audio</label>
    <label class="gdi-check"><input type="checkbox" id="allow_selecting_files"> Allow selecting several files</label>
    <label class="gdi-check"><input type="checkbox" id="search_all_drives"> Search all drives at once</label>
    <label class="gdi-check"><input type="checkbox" id="render_head_md"> Show HEAD.md above folders</label>
    <label class="gdi-check"><input type="checkbox" id="render_readme_md"> Show README.md below folders</label>
    <label class="gdi-check"><input type="checkbox" id="show_quota"> Show the storage usage bar</label>
    <label class="gdi-check"><input type="checkbox" id="hide_footer"> Hide the footer</label>
    <label class="gdi-check"><input type="checkbox" id="cors"> CORS: let players on other sites read file links</label>
    <details><summary>Footer and contact</summary>
      <label class="gdi-field-label" for="company_name">Name in the footer</label>
      <input class="gdi-field-input" id="company_name">
      <label class="gdi-field-label" for="company_link">Footer link</label>
      <input class="gdi-field-input" id="company_link" type="url">
      <label class="gdi-field-label" for="contact_link">Contact link</label>
      <input class="gdi-field-input" id="contact_link" type="url">
    </details>
  </section>

  <section class="gdi-admin-card" id="s-upload">
    <h2>Uploads</h2>
    <p class="gdi-admin-help">Signed in with your admin name, you can always upload into the folder you are in: any file, any size. Uploads need “Require sign-in”.</p>
    <label class="gdi-check"><input type="checkbox" id="upload_users"> Let other signed-in users upload files from their device</label>
    <label class="gdi-check"><input type="checkbox" id="upload_links"> Let other signed-in users upload from a link (the file is fetched for them)</label>
    <label class="gdi-field-label" for="upload_max_mb">Largest file a user may upload, in MB (1024 is 1 GB)</label>
    <input class="gdi-field-input" id="upload_max_mb" type="number" min="1">
    <label class="gdi-field-label" for="upload_chunk_mb">Upload in parts of, in MB (8 to 90)</label>
    <input class="gdi-field-input" id="upload_chunk_mb" type="number" min="8" max="90">
    <p class="gdi-admin-help">Cloudflare takes at most 100 MB in one request on the Free and Pro plans, so files are sent in parts; 32 suits most connections, and a part that fails is retried smaller. Each part is one request of your daily 100,000. Google allows 750 GB of uploads a day. Uploading from a link works only while the page stays open.</p>
  </section>

  <section class="gdi-admin-card" id="s-push">
    <h2>Push notifications</h2>
    <label class="gdi-check"><input type="checkbox" id="push"> Push notifications to visitors</label>
    <p class="gdi-admin-help">Visitors get a bell button to subscribe. Press Process to switch it on: it also sets the Worker's cron job to run every minute. Then write messages under Send a notification, below.</p>
  </section>

  <section class="gdi-admin-card" id="s-telegram">
    <h2>Telegram</h2>
    <label class="gdi-check"><input type="checkbox" id="telegram"> Send reports to Telegram</label>
    <p class="gdi-admin-help">In Telegram, make a bot with <a href="https://t.me/BotFather" target="_blank" rel="noopener">@BotFather</a>, paste its token below, send your new bot any message, then press Find my chat ID. Press Process to switch it on.</p>
    <label class="gdi-field-label" for="telegram_token">Bot token</label>
    <input class="gdi-field-input" id="telegram_token" type="password" autocomplete="off">
    <label class="gdi-field-label" for="telegram_chat_id">Chat ID</label>
    <input class="gdi-field-input" id="telegram_chat_id" inputmode="numeric">
    <p><button class="gdi-btn gdi-btn-ghost" type="button" id="tg_find">Find my chat ID</button> <button class="gdi-btn gdi-btn-ghost" type="button" id="tg_test">Send a test message</button> <button class="gdi-btn gdi-btn-ghost" type="button" id="tg_report">Send a report now</button></p>
    <label class="gdi-check"><input type="checkbox" id="tg_signins"> Sign-ins, refused sign-ins and locked logins</label>
    <label class="gdi-check"><input type="checkbox" id="tg_updates"> Site updated or settings saved</label>
    <label class="gdi-check"><input type="checkbox" id="tg_errors"> Problems: Google limits, lost Google sign-in, errors (at most one an hour each)</label>
    <label class="gdi-check"><input type="checkbox" id="tg_uploads"> Files uploaded to the site</label>
    <label class="gdi-check"><input type="checkbox" id="tg_daily"> Daily report</label>
    <label class="gdi-check"><input type="checkbox" id="tg_contact"> “Message the admin” button for visitors, protected by Turnstile</label>
    <label class="gdi-check"><input type="checkbox" id="tg_chat"> Two-way chat for signed-in users (needs the button above and a site with sign-in): answer with “Reply” in Telegram</label>
  </section>

  <section class="gdi-admin-card" id="s-security">
    <h2>Sign-in and security</h2>
    <label class="gdi-check"><input type="checkbox" id="turnstile"> Bot check on the sign-in pages (Cloudflare Turnstile)</label>
    <p class="gdi-admin-help">Asks visitors and you to pass a Cloudflare check before a password is accepted. Also selectable beside the Process button. Set up for you when you press Process; your API token needs the permission Account → Turnstile → Edit.</p>
    <label class="gdi-check"><input type="checkbox" id="browser_check"> Check the browser before showing the site</label>
    <p class="gdi-admin-help">A short automatic check against scraping scripts, asked once in 30 days. File links are not checked, so players and download managers keep working. If the check gets stuck, visitors can pass with Turnstile instead: press Process so it gets set up (same API token permission as above).</p>
    <label class="gdi-check"><input type="checkbox" id="google_login"> Also offer “Sign in with Google” to visitors</label>
    <p class="gdi-admin-help">Add <code id="google_uri"></code> to the redirect URIs of your OAuth client.</p>
    <label class="gdi-field-label" for="google_emails">Google addresses that may sign in, one per line</label>
    <textarea class="gdi-field-input" id="google_emails" rows="2" spellcheck="false"></textarea>
    <label class="gdi-check"><input type="checkbox" id="single_session"> One sign-in per user at a time</label>
    <label class="gdi-check"><input type="checkbox" id="ip_changed_action"> Sign out when the visitor’s IP address changes</label>
    <label class="gdi-check"><input type="checkbox" id="enable_ip_lock"> Tie file links to the visitor’s IP address</label>
    <label class="gdi-check"><input type="checkbox" id="disable_anonymous_download"> File links need sign-in (breaks external players and download managers)</label>
    <label class="gdi-check"><input type="checkbox" id="direct_link_protection"> Show a page instead of the file when a link is opened directly</label>
    <label class="gdi-check"><input type="checkbox" id="short_links"> Offer short links (/s/…) on file pages</label>
    <p class="gdi-admin-help">One per file, stored in your database. You can see how often each was opened, and delete it, under Short links below. Not offered while file links are tied to the IP address. A short link lasts as long as the days set here.</p>
    <label class="gdi-field-label" for="file_link_expiry">File links expire after (days)</label>
    <input class="gdi-field-input" id="file_link_expiry" type="number" min="1" max="365">
    <label class="gdi-field-label" for="blocked_region">Blocked countries (two-letter codes, e.g. US, CN)</label>
    <input class="gdi-field-input" id="blocked_region">
    <label class="gdi-field-label" for="blocked_asn">Blocked networks (ASN numbers)</label>
    <input class="gdi-field-input" id="blocked_asn">
    <label class="gdi-check"><input type="checkbox" id="enable_password_file_verify"> Ask for a password in folders that hold a .password file</label>
    <label class="gdi-check"><input type="checkbox" id="debug_mode"> Show the debug panel (for finding problems)</label>
  </section>
  <p class="gdi-admin-help">Secrets you saved before stay as they are unless you type a new one.</p>
  <div class="gdi-savebar">
    <label class="gdi-check"><input type="checkbox" id="turnstile_bar"> Bot check on sign-in (Turnstile)</label>
    <button class="gdi-btn gdi-btn-primary gdi-btn-full" type="submit" id="process">Process</button>
  </div>
</form>

<div id="more" hidden>
<section class="gdi-admin-card" id="s-account">
  <h2>Account</h2>
  <p class="gdi-admin-help">Signed in as <b id="admin_name"></b>.</p>
  <p><button class="gdi-btn gdi-btn-ghost" type="button" id="changeaccount">Change username or password</button> <button class="gdi-btn gdi-btn-ghost" type="button" id="unlock">Unlock visitor logins</button></p>
  <p class="gdi-admin-help">5 wrong passwords lock a visitor out for 15 minutes.</p>
  <p class="gdi-admin-help">The Cloudflare API token is the Worker secret <code>CF_API_TOKEN</code>. This site cannot show or change it: edit the secret in the Cloudflare dashboard. For the bot check it also needs the permission Account → Turnstile → Edit.</p>
</section>

<section class="gdi-admin-card" id="s-notify">
  <h2>Send a notification</h2>
  <p class="gdi-admin-help">Subscribers: <b id="push_count">–</b>. Sent 10 a minute, so a large list takes a while.</p>
  <label class="gdi-field-label" for="n_title">Title</label><input class="gdi-field-input" id="n_title" maxlength="100">
  <label class="gdi-field-label" for="n_body">Message</label><textarea class="gdi-field-input" id="n_body" rows="3" maxlength="500"></textarea>
  <label class="gdi-field-label" for="n_url">Opens this link when clicked (https://… or /…)</label><input class="gdi-field-input" id="n_url">
  <label class="gdi-field-label" for="n_picture">Picture (upload)</label><input class="gdi-field-input" id="n_picture" type="file" accept="image/*">
  <label class="gdi-field-label" for="n_image">or the address of a picture</label><input class="gdi-field-input" id="n_image">
  <label class="gdi-field-label" for="n_b1">Button 1: text and link</label><input class="gdi-field-input" id="n_b1" maxlength="30"><input class="gdi-field-input" id="n_b1u" aria-label="Button 1 link">
  <label class="gdi-field-label" for="n_b2">Button 2: text and link</label><input class="gdi-field-input" id="n_b2" maxlength="30"><input class="gdi-field-input" id="n_b2u" aria-label="Button 2 link">
  <label class="gdi-field-label" for="n_at">Send at (empty: now)</label><input class="gdi-field-input" id="n_at" type="datetime-local">
  <label class="gdi-check"><input type="checkbox" id="n_sticky"> Stay on screen until dismissed</label>
  <label class="gdi-check"><input type="checkbox" id="n_silent"> No sound</label>
  <p><button class="gdi-btn gdi-btn-primary" type="button" id="n_send">Send notification</button> <button class="gdi-btn gdi-btn-ghost" type="button" id="n_list">Show sent and scheduled</button></p>
  <div id="pushes" aria-live="polite"></div>
</section>

<section class="gdi-admin-card" id="s-links">
  <h2>Short links</h2>
  <p><button class="gdi-btn gdi-btn-ghost" type="button" id="showlinks">Show short links</button></p>
  <div id="links" aria-live="polite"></div>
</section>

<section class="gdi-admin-card" id="s-backup">
  <h2>Backup</h2>
  <p class="gdi-admin-help">Saves your drives and settings to a file. Passwords, keys and tokens are not in it.</p>
  <p><button class="gdi-btn gdi-btn-ghost" type="button" id="export">Download backup</button> <button class="gdi-btn gdi-btn-ghost" type="button" id="restore">Restore from file</button></p>
  <input type="file" id="restore_file" accept="application/json,.json" hidden>
</section>

<section class="gdi-admin-card" id="s-update">
  <h2>Software update</h2>
  <p class="gdi-admin-help">Version <b id="version"></b>. Once a day the Worker looks for a newer release, writes your settings into it and installs it.</p>
  <label class="gdi-check"><input type="checkbox" id="auto_update" form="f"> Update automatically every day (press Process to apply)</label>
  <p><button class="gdi-btn gdi-btn-ghost" type="button" id="update">Update software</button></p>
  <p class="gdi-admin-help" id="last"></p>
  <details>
    <summary>Roll back to an older version</summary>
    <p class="gdi-admin-help">If a new version gives you trouble. Automatic updates are switched off and stay off until you turn them on; newer features stop until you update again. Versions before 2.6.9 install the newest release when you press Process, so do not press it there until you want it. To come forward, press Update software.</p>
    <label class="gdi-field-label" for="old_version">Version to go back to</label>
    <select class="gdi-field-input" id="old_version"><option value="">Press “Show older versions”</option></select>
    <p><button class="gdi-btn gdi-btn-ghost" type="button" id="versions">Show older versions</button> <button class="gdi-btn gdi-btn-ghost" type="button" id="rollback">Roll back</button></p>
  </details>
</section>
</div>
</div>
</div>

<script>
const $ = id => document.getElementById(id);
const texts = ['siteName', 'client_id', 'player', 'company_name', 'company_link', 'contact_link', 'telegram_chat_id', 'file_link_expiry', 'upload_max_mb', 'upload_chunk_mb', 'google_emails', 'blocked_region', 'blocked_asn'];
const secrets = ['client_secret', 'telegram_token', 'refresh_token', 'service_account_json', 'users'];
const checks = ['private', 'display_size', 'display_time', 'disable_video_download', 'cors', 'auto_update', ${FEATURE_SWITCHES.map(k => `'${k}'`).join(', ')}];
// switched on in a new setup; the others restrict something and start off
const onByDefault = ['private', 'turnstile', 'display_size', 'display_time', 'auto_update', 'search_all_drives', 'display_download', 'file_details', 'allow_selecting_files', 'render_head_md', 'render_readme_md', 'show_quota', 'tg_signins', 'tg_updates', 'tg_errors', 'tg_daily', 'tg_contact', 'tg_chat', 'tg_uploads'];
const sleep = ms => new Promise(done => setTimeout(done, ms));

function say(text, ok) {
  $('msg').textContent = text;
  $('msg').classList.toggle('ok', !!ok);
  $('msg').scrollIntoView({ block: 'nearest' });
}

// Runs a task under the loading screen. A task that leaves the page returns true to keep it up.
async function during(text, task) {
  busy(text);
  let leaving = false;
  try {
    leaving = await task();
  } catch (error) {
    say('Something went wrong: ' + error.message);
  }
  if (leaving !== true) busy();
}

async function api(path, body) {
  const r = await fetch('/admin/api/' + path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({ ok: false, message: 'The server answered ' + r.status }));
  if (r.status === 401) location.reload();
  return data;
}

const rows = () => [...document.querySelectorAll('.gdi-root-row')];
const field = (row, key) => row.querySelector('[data-k="' + key + '"]');
const plural = n => n + (n === 1 ? ' drive' : ' drives');
const matches = (text, wanted) => text.toLowerCase().includes(wanted.trim().toLowerCase());

function addRoot(r) {
  const row = document.createElement('div');
  row.className = 'gdi-root-row';
  row.innerHTML = '<input type="checkbox" class="gdi-root-pick" aria-label="Select drive">'
    + '<input class="gdi-field-input" data-k="name" placeholder="Name shown" aria-label="Drive name">'
    + '<input class="gdi-field-input" data-k="id" placeholder="root or ID" aria-label="Drive or folder ID">'
    + '<select class="gdi-field-input" data-k="type" aria-label="Kind"><option value="shared_drive">Shared drive</option><option value="folder">Folder</option><option value="root">My Drive</option></select>'
    + '<button type="button" class="gdi-btn gdi-btn-ghost" data-act="remove" aria-label="Remove drive">✕</button>'
    + '<div class="gdi-root-extra">'
    + '<label class="gdi-check"><input type="checkbox" data-k="hidden"> Hidden from the site</label>'
    + '<label class="gdi-check"><input type="checkbox" data-k="protect_file_link"> File links need sign-in</label>'
    + '<span class="gdi-root-acts">'
    + '<button type="button" class="gdi-btn gdi-btn-ghost" data-act="top" title="Move to the top">⤒</button>'
    + '<button type="button" class="gdi-btn gdi-btn-ghost" data-act="up" title="Move up">↑</button>'
    + '<button type="button" class="gdi-btn gdi-btn-ghost" data-act="down" title="Move down">↓</button>'
    + '<button type="button" class="gdi-btn gdi-btn-ghost" data-act="copy">Copy ID</button>'
    + '<a class="gdi-btn gdi-btn-ghost" target="_blank" rel="noopener">Open in Drive</a>'
    + '</span></div>';
  row.querySelectorAll('[data-k]').forEach(el => {
    if (el.type === 'checkbox') el.checked = !!r[el.dataset.k];
    else el.value = r[el.dataset.k] || (el.dataset.k === 'type' ? 'shared_drive' : '');
  });
  $('roots').append(row);
}

const roots = () => rows().map(row => Object.fromEntries([...row.querySelectorAll('[data-k]')].map(el => [el.dataset.k, el.type === 'checkbox' ? el.checked : el.value])));

// Applies the drive search and filter, and keeps the counts and marks right
function showDrives() {
  const wanted = $('drive_q').value;
  const view = $('drive_view').value;
  const all = rows();
  const seen = {};
  all.forEach(row => { const id = field(row, 'id').value.trim(); if (id) seen[id] = (seen[id] || 0) + 1; });
  let shown = 0, picked = 0, hidden = 0;
  all.forEach(row => {
    const id = field(row, 'id').value.trim();
    const off = field(row, 'hidden').checked;
    const duplicate = seen[id] > 1;
    const inView = view === 'all' || (view === 'shown' && !off) || (view === 'hidden' && off)
      || (view === 'locked' && field(row, 'protect_file_link').checked) || (view === 'duplicate' && duplicate);
    row.hidden = !(inView && (matches(field(row, 'name').value, wanted) || matches(id, wanted)));
    row.classList.toggle('gdi-root-off', off);
    row.classList.toggle('gdi-root-dup', duplicate);
    row.querySelector('a').href = 'https://drive.google.com/drive/' + (id === 'root' || !id ? 'my-drive' : 'folders/' + encodeURIComponent(id));
    if (off) hidden++;
    if (!row.hidden) { shown++; if (row.querySelector('.gdi-root-pick').checked) picked++; }
  });
  $('drive_all').checked = shown > 0 && picked === shown;
  $('drive_count').textContent = (picked ? picked + ' selected, ' : '') + (shown === all.length ? plural(all.length) : shown + ' of ' + plural(all.length))
    + (hidden ? ', ' + hidden + ' hidden' : '');
  document.querySelectorAll('[data-bulk]').forEach(b => { b.disabled = !picked; });
}
// the drives that are both ticked and visible, so that nothing out of sight changes
const selected = () => rows().filter(row => !row.hidden && row.querySelector('.gdi-root-pick').checked);

// What Process would send. Compared with what was loaded to spot unsaved changes.
function collect() {
  const form = { roots: roots() };
  texts.concat(secrets).forEach(id => { form[id] = $(id).value; });
  checks.concat('remove_users').forEach(id => { form[id] = $(id).checked; });
  return form;
}
let saved_form = '';
let leaving_page = false;
const unsaved = () => saved_form !== '' && JSON.stringify(collect()) !== saved_form;
function changed() {
  showDrives();
  $('turnstile_bar').checked = $('turnstile').checked;
  $('process').textContent = unsaved() ? 'Process — you have unsaved changes' : 'Process';
}
window.addEventListener('beforeunload', e => { if (!leaving_page && unsaved()) e.preventDefault(); });

// ── Choosing from the shared drives. The list is kept in this browser. ──
const CACHE = 'gdi-shared-drives';
const forgetDrives = () => { try { localStorage.removeItem(CACHE); } catch (_) {} };

async function findDrives(refresh) {
  let list;
  try { list = JSON.parse(localStorage.getItem(CACHE)); } catch (_) {}
  if (refresh || !list || list.client !== $('client_id').value) {
    list = null;
    await during('Fetching your shared drives…', async () => {
      const d = await api('drives', {});
      if (!d.ok) return say(d.message);
      list = { client: $('client_id').value, at: Date.now(), drives: d.drives.map(x => ({ id: x.id, name: x.name })) };
      try { localStorage.setItem(CACHE, JSON.stringify(list)); } catch (_) {}
    });
  }
  // opened after the loading screen is gone, so that it can be used
  if (list) pickDrives(list);
}

function pickDrives(list) {
  const have = new Set(roots().map(r => r.id));
  const box = document.createElement('dialog');
  box.className = 'gdi-dialog gdi-picker';
  box.setAttribute('aria-labelledby', 'pick-title');
  box.innerHTML = '<h2 id="pick-title">Your shared drives</h2><p></p>'
    + '<input class="gdi-field-input" type="search" placeholder="Search by name or ID" aria-label="Search shared drives" autocomplete="off">'
    + '<div class="gdi-picker-first"><span>Select first</span><input class="gdi-field-input" type="number" min="1" value="50" aria-label="How many drives to select"><button type="button" class="gdi-btn gdi-btn-ghost" data-do="first">Select</button><button type="button" class="gdi-btn gdi-btn-ghost" data-do="refresh">Refresh list</button></div>'
    + '<label class="gdi-picker-item gdi-picker-all"><input type="checkbox"><span></span></label>'
    + '<div class="gdi-picker-list"></div>'
    + '<div class="gdi-picker-actions"><button type="button" class="gdi-btn gdi-btn-ghost" data-do="cancel">Close</button><button type="button" class="gdi-btn gdi-btn-primary" data-do="add"></button></div>';
  const added = list.drives.filter(d => have.has(d.id)).length;
  box.querySelector('p').textContent = plural(list.drives.length) + ', ' + added + ' already added. Fetched ' + when(list.at) + '.';
  const search = box.querySelector('input[type="search"]');
  const count = box.querySelector('input[type="number"]');
  const all = box.querySelector('.gdi-picker-all input');
  const button = name => box.querySelector('[data-do="' + name + '"]');
  const items = [...list.drives].sort((a, b) => a.name.localeCompare(b.name)).map(drive => {
    const label = document.createElement('label');
    label.className = 'gdi-picker-item';
    const tick = document.createElement('input');
    tick.type = 'checkbox';
    tick.checked = tick.disabled = have.has(drive.id);
    const name = document.createElement('span');
    name.textContent = drive.name;
    const id = document.createElement('small');
    id.textContent = tick.disabled ? 'Added · ' + drive.id : drive.id;
    name.append(id);
    label.append(tick, name);
    box.querySelector('.gdi-picker-list').append(label);
    return { drive, label, tick };
  });
  const open = () => items.filter(i => !i.label.hidden && !i.tick.disabled);
  const ticked = () => items.filter(i => i.tick.checked && !i.tick.disabled);
  // ticks stay when the search hides a drive, so the button counts all of them
  const refresh = () => {
    const visible = open();
    all.checked = visible.length > 0 && visible.every(i => i.tick.checked);
    all.disabled = !visible.length;
    all.nextElementSibling.textContent = visible.length ? 'Select all ' + visible.length + ' shown' : 'Nothing to select here';
    const n = ticked().length;
    button('add').disabled = !n;
    button('add').textContent = n ? 'Add ' + plural(n) : 'Add drives';
  };
  search.oninput = () => {
    items.forEach(i => { i.label.hidden = !(matches(i.drive.name, search.value) || matches(i.drive.id, search.value)); });
    refresh();
  };
  all.onchange = () => { open().forEach(i => { i.tick.checked = all.checked; }); refresh(); };
  box.querySelector('.gdi-picker-list').onchange = refresh;
  button('first').onclick = () => { open().forEach((i, n) => { i.tick.checked = n < Number(count.value); }); refresh(); };
  button('refresh').onclick = () => { box.close(); findDrives(true); };
  button('cancel').onclick = () => box.close();
  button('add').onclick = () => {
    const chosen = ticked();
    chosen.forEach(i => addRoot({ name: i.drive.name, id: i.drive.id, type: 'shared_drive' }));
    box.close();
    changed();
    say(plural(chosen.length) + ' added. Press Process to keep them.', true);
    if (window.gdiDone) gdiDone(plural(chosen.length) + ' added');
  };
  box.onclose = () => box.remove();
  refresh();
  document.body.append(box);
  box.showModal();
  search.focus();
}

// ── Adding drives from a list of IDs or links ──
// Each line is an ID or a Drive link, with an optional name after it ("ID NAME").
// Several IDs on one line, separated by spaces or commas, work too.
function readIds(text) {
  const names = new Map(), bad = [];
  const idOf = word => {
    const link = /(?:folders\\/|[?&]id=)([\\w-]+)/.exec(word);
    const id = (link ? link[1] : word).replace(/^["']+|["']+$/g, '');
    return id === 'root' || /^[\\w-]{8,100}$/.test(id) ? id : '';
  };
  // a long word with digits, or a link, is another ID and not a name
  const another = word => /[\\/?=]/.test(word) || (/^[\\w-]{19,}$/.test(word) && /\\d/.test(word));
  const add = (id, name) => names.set(id, name || names.get(id) || '');
  text.split('\\n').map(line => line.trim()).filter(Boolean).forEach(line => {
    if (/^id[\\s,;]+name$/i.test(line)) return; // a header line
    const [, first, rest] = /^([^\\s,;]+)[\\s,;]*(.*)$/.exec(line) || [];
    if (!first || !idOf(first)) return bad.push(line);
    const words = rest.split(/[\\s,;]+/).filter(Boolean);
    if (words.length && words.every(another)) {
      [first, ...words].forEach(word => (idOf(word) ? add(idOf(word)) : bad.push(word)));
    } else add(idOf(first), rest.replace(/^["']+|["']+$/g, '').trim());
  });
  return { entries: [...names].map(([id, name]) => ({ id, name })), bad };
}

function listIds(text, problems) {
  const box = document.createElement('dialog');
  box.className = 'gdi-dialog gdi-picker';
  box.setAttribute('aria-labelledby', 'ids-title');
  box.innerHTML = '<h2 id="ids-title">Import drive IDs</h2>'
    + '<p>One shared drive or folder ID or link per line. Add a name after it to use your own (ID NAME); otherwise the name is looked up.</p>'
    + '<textarea class="gdi-field-input" rows="8" spellcheck="false" aria-label="Drive IDs or links" placeholder="ID NAME&#10;0AAbc123… Movies&#10;0ADef456…"></textarea>'
    + '<p class="gdi-picker-problems"></p>'
    + '<input type="file" accept=".txt,.csv,text/plain" hidden>'
    + '<div class="gdi-picker-first"><button type="button" class="gdi-btn gdi-btn-ghost">Choose a .txt file</button></div>'
    + '<div class="gdi-picker-actions"><button type="button" class="gdi-btn gdi-btn-ghost">Close</button><button type="button" class="gdi-btn gdi-btn-primary">Find and add</button></div>';
  const area = box.querySelector('textarea');
  const file = box.querySelector('input[type="file"]');
  const [choose, cancel, go] = box.querySelectorAll('button');
  const note = box.querySelector('.gdi-picker-problems');
  area.value = text || '';
  note.textContent = problems || '';
  note.hidden = !problems;
  choose.onclick = () => file.click();
  file.onchange = async () => {
    if (file.files[0]) area.value = (area.value.trim() + '\\n' + await file.files[0].text()).trim();
    file.value = '';
  };
  cancel.onclick = () => box.close();
  go.onclick = () => {
    if (!area.value.trim()) return area.focus();
    box.close();
    importIds(area.value);
  };
  box.onclose = () => box.remove();
  document.body.append(box);
  box.showModal();
  area.focus();
}

async function importIds(text) {
  const { entries, bad } = readIds(text);
  const have = new Map(rows().map(row => [field(row, 'id').value, row]));
  const wanted = entries.filter(e => !have.has(e.id));
  const failed = bad.map(line => ({ line, reason: 'does not start with an ID or a Drive link' }));
  const fail = (entry, reason) => failed.push({ line: (entry.id + ' ' + entry.name).trim(), id: entry.id, reason });
  const found = [];
  await during('Looking up your drives…', async () => {
    const names = new Map();
    if (wanted.length) {
      // the list of shared drives answers for most of them in one go
      const listed = await api('drives', {});
      if (!listed.ok) return say(listed.message);
      listed.drives.forEach(d => names.set(d.id, d.name));
    }
    const others = new Map();
    wanted.forEach(e => {
      if (e.id === 'root') found.push({ id: e.id, name: e.name || 'My Drive', type: 'root' });
      else if (names.has(e.id)) found.push({ id: e.id, name: e.name || names.get(e.id), type: 'shared_drive' });
      else others.set(e.id, e);
    });
    const ids = [...others.keys()];
    for (let i = 0; i < ids.length; i += 20) {
      busy('Looking up ' + Math.min(i + 20, ids.length) + ' of ' + ids.length + '…');
      const d = await api('names', { ids: ids.slice(i, i + 20) });
      if (!d.ok) { ids.slice(i).forEach(id => fail(others.get(id), d.message)); break; }
      d.found.forEach(x => found.push({ ...x, name: others.get(x.id).name || x.name }));
      d.failed.forEach(x => fail(others.get(x.id), x.reason));
    }
    // keep the order of the list that was pasted
    const order = wanted.map(e => e.id);
    found.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)).forEach(addRoot);
    // a name given for a drive that is already there renames it
    let renamed = 0;
    entries.forEach(e => {
      const row = have.get(e.id);
      if (row && e.name && field(row, 'name').value !== e.name) { field(row, 'name').value = e.name; renamed++; }
    });
    changed();
    const kept = entries.length - wanted.length - renamed;
    say(plural(found.length) + ' added' + (renamed ? ', ' + renamed + ' renamed' : '') + (kept ? ', ' + kept + ' already there' : '')
      + (failed.length ? ', ' + failed.length + ' not added' : '') + '.' + (found.length || renamed ? ' Press Process to keep them.' : ''), !failed.length);
  });
  // what could not be added stays in the box, with the reason
  if (failed.length) listIds(failed.map(f => f.line).join('\\n'), failed.map(f => (f.id || f.line) + ': ' + f.reason).join('\\n'));
}

// ── The menu: one part of the settings at a time ──
const TABS = [
  ['drive', 'Google Drive', ['s-connect']],
  ['drives', 'Drives', ['s-drives']],
  ['site', 'Site', ['s-site']],
  ['security', 'Security', ['s-security', 's-links']],
  ['uploads', 'Uploads', ['s-upload']],
  ['push', 'Notifications', ['s-push', 's-notify']],
  ['telegram', 'Telegram', ['s-telegram']],
  ['system', 'Account & system', ['s-account', 's-backup', 's-update']],
];
let tab = 'drive';
try {
  const kept = sessionStorage.getItem('gdi-settings-tab');
  if (TABS.some(x => x[0] === kept)) tab = kept;
} catch (_) {}
TABS.forEach(([id, name, sections]) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.tab = id;
  button.textContent = name;
  button.onclick = () => {
    tab = id;
    try { sessionStorage.setItem('gdi-settings-tab', id); } catch (_) {}
    // choosing from the menu ends a search
    if ($('settings_q').value) {
      $('settings_q').value = '';
      searchSettings();
    } else showSection();
    if ($('menu').getBoundingClientRect().top < 0) $('menu').scrollIntoView();
  };
  $('menu').append(button);
  sections.forEach(section => { $(section).dataset.tab = id; $(section).querySelector('h2').dataset.in = name; });
});

// while searching, every match shows, whichever part it is in
function showSection() {
  const searching = Boolean($('settings_q').value.trim());
  document.body.classList.toggle('gdi-searching', searching);
  document.querySelectorAll('#f section, #more section').forEach(section => {
    section.classList.toggle('gdi-tab-off', !searching && section.dataset.tab !== tab);
  });
  [...$('menu').children].forEach(button => {
    const on = !searching && button.dataset.tab === tab;
    button.setAttribute('aria-current', on ? 'page' : 'false');
    button.classList.toggle('is-empty', searching && !document.querySelector('section[data-tab="' + button.dataset.tab + '"]:not(.gdi-off)'));
    if (on && $('menu').scrollWidth > $('menu').clientWidth) $('menu').scrollLeft = button.offsetLeft - $('menu').offsetLeft - 40;
  });
}

// ── Search across the settings ──
function searchSettings() {
  const wanted = $('settings_q').value.trim().toLowerCase();
  const textOf = el => (el.textContent + ' ' + [el, ...el.querySelectorAll('[id]')].map(x => x.id + ' ' + (x.placeholder || '')).join(' ')).toLowerCase();
  const driveHit = wanted && roots().some(r => matches(r.name, wanted) || matches(r.id, wanted));
  let found = 0;
  document.querySelectorAll('#f section, #more section').forEach(section => {
    const whole = !wanted || textOf(section.querySelector('h2')).includes(wanted) || (section.id === 's-drives' && driveHit);
    // a label and what follows it, up to the next label, is one setting
    const groups = [];
    const walk = parent => [...parent.children].forEach(el => {
      if (el.tagName === 'H2' || el.tagName === 'SUMMARY') return;
      if (el.tagName === 'DETAILS') { groups.push([]); return walk(el); }
      if (!groups.length || el.matches('label.gdi-field-label, label.gdi-check')) groups.push([]);
      groups[groups.length - 1].push(el);
    });
    walk(section);
    let any = whole;
    groups.forEach(group => {
      const hit = whole || group.some(el => textOf(el).includes(wanted));
      group.forEach(el => el.classList.toggle('gdi-off', !hit));
      any = any || hit;
    });
    section.querySelectorAll('details').forEach(details => {
      const visible = [...details.children].some(el => el.tagName !== 'SUMMARY' && !el.classList.contains('gdi-off'));
      details.classList.toggle('gdi-off', !visible);
      if (wanted) details.open = visible;
    });
    section.classList.toggle('gdi-off', !any);
    if (any) found++;
  });
  $('no_match').hidden = !wanted || found > 0;
  showSection();
  if (driveHit || $('drive_q').dataset.from === 'settings') {
    $('drive_q').value = driveHit ? wanted : '';
    $('drive_q').dataset.from = driveHit ? 'settings' : '';
    showDrives();
  }
}

// 27 Dec 2026, 2:13 PM, the same in every browser language
const when = time => {
  const date = new Date(time);
  return date.getDate() + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[date.getMonth()] + ' ' + date.getFullYear()
    + ', ' + date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};

async function load() {
  const d = await api('settings');
  if (!d.ok) return say(d.message);
  $('notoken').hidden = d.has_token;
  $('openindex').hidden = !d.ready;
  if (!d.has_account) { $('accountform').hidden = false; return d; }
  $('f').hidden = $('more').hidden = $('tools').hidden = $('menu').hidden = false;
  showSection();
  $('admin_name').textContent = d.admin_name;
  const s = d.settings;
  const first = !s.roots;
  texts.forEach(id => { $(id).value = [].concat(s[id] || ($(id).tagName === 'SELECT' ? 'gdi' : '')).join('\\n'); }); if ($('player').selectedIndex < 0) $('player').selectedIndex = 0;
  $('file_link_expiry').value = s.file_link_expiry || 7;
  $('upload_max_mb').value = s.upload_max_mb || 2048;
  $('upload_chunk_mb').value = s.upload_chunk_mb || 32;
  $('google_uri').textContent = location.origin + '/google/callback';
  checks.forEach(id => { $(id).checked = s[id] === undefined ? onByDefault.includes(id) : !!s[id]; });
  secrets.forEach(id => { $(id).value = ''; });
  $('remove_users').checked = false;
  Object.entries(d.saved).forEach(([id, saved]) => { if (saved) $(id).placeholder = 'Saved and hidden — type only to replace'; });
  const names = s.user_names || [];
  $('user_names').textContent = names.length ? 'Saved users: ' + names.join(', ') + '. Typing here replaces the whole list.' : '';
  $('remove_users_row').hidden = !names.length;
  $('connected').textContent = d.pending ? 'Applying secrets…' : d.connected ? '✓ Google Drive is connected' : 'Not connected yet';
  $('redirect_uri').textContent = d.redirect_uri;
  $('roots').textContent = '';
  (s.roots || [{ name: 'My Drive', id: 'root', type: 'root' }]).forEach(addRoot);
  $('version').textContent = d.version;
  $('last').textContent = d.last_update ? 'Last check ' + when(d.last_update.at) + ': ' + d.last_update.message : '';
  saved_form = JSON.stringify(collect());
  changed();
  return d;
}

// Cloudflare needs a few seconds to make new secrets and code live
async function waitFor(test) {
  for (let i = 0; i < 20; i++) {
    const d = await api('settings');
    if (d.ok && test(d)) return true;
    await sleep(1500);
  }
  return false;
}

$('f').onsubmit = e => {
  e.preventDefault();
  const form = collect();
  if (form.client_secret || form.refresh_token || form.service_account_json) forgetDrives();
  during('Processing your settings. This takes a few seconds…', async () => {
    const d = await api('process', form);
    if (!d.ok) return say(d.message);
    busy('Waiting for Cloudflare to apply the changes…');
    const live = await waitFor(x => x.applied_rev === d.rev && !x.pending);
    await load();
    say(live ? d.message : d.message + ' It can take another minute to show everywhere.', true);
    if (window.gdiDone) gdiDone('Saved');
  });
};
// a new account signs everyone out as soon as Cloudflare has applied it
$('accountform').onsubmit = e => {
  e.preventDefault();
  during('Saving your account…', async () => {
    const d = await api('account', { username: $('new_username').value, password: $('new_password').value });
    if (!d.ok) return say(d.message);
    leaving_page = true;
    busy('Account saved. Waiting for Cloudflare to apply it…');
    for (let i = 0; i < 30; i++) {
      const r = await fetch('/admin/api/settings');
      if (r.status === 401) break;
      await sleep(1500);
    }
    location.assign('/admin?created=1');
    return true;
  });
};
async function showLinks() {
  const d = await api('links');
  if (!d.ok) return say(d.message);
  const box = $('links');
  box.textContent = d.links.length ? '' : 'No short links yet.';
  d.links.forEach(l => {
    const row = document.createElement('p');
    row.style.cssText = 'display:flex;gap:10px;align-items:center';
    const text = document.createElement('span');
    text.style.cssText = 'flex:1;min-width:0;overflow-wrap:anywhere';
    const day = new Date(l.expires).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    text.textContent = '/s/' + l.code + ' · ' + l.name + ' · opened ' + l.hits + (l.hits === 1 ? ' time' : ' times') + ' · until ' + day;
    const gone = document.createElement('button');
    gone.type = 'button';
    gone.className = 'gdi-btn gdi-btn-ghost';
    gone.textContent = 'Delete';
    gone.onclick = async () => {
      const r = await api('unlink', { code: l.code });
      if (!r.ok) return say(r.message);
      showLinks();
    };
    row.append(text, gone);
    box.append(row);
  });
}
async function telegram(action) {
  const d = await api('telegram', { action: action, token: $('telegram_token').value, chat: $('telegram_chat_id').value });
  if (d.ok && d.chat) {
    $('telegram_chat_id').value = d.chat;
    changed();
  }
  return say(d.message);
}
$('tg_find').onclick = () => during('Asking Telegram…', () => telegram('find'));
$('tg_test').onclick = () => during('Sending…', () => telegram('test'));
$('tg_report').onclick = () => during('Sending…', () => telegram('report'));
// an uploaded picture is made small enough to keep and to show
function smallPicture(file) {
  return new Promise((done, failed) => {
    if (!file) return done('');
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1024 / img.width, 1024 / img.height);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      done(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => failed(new Error('That file is not a picture.'));
    img.src = URL.createObjectURL(file);
  });
}
async function showPushes() {
  const d = await api('push');
  if (!d.ok) return say(d.message);
  $('push_count').textContent = d.subscribers;
  const box = $('pushes');
  box.textContent = d.messages.length ? '' : 'No notifications yet.';
  d.messages.forEach(m => {
    const row = document.createElement('p');
    row.style.cssText = 'display:flex;gap:10px;align-items:center';
    const text = document.createElement('span');
    text.style.cssText = 'flex:1;min-width:0;overflow-wrap:anywhere';
    const when = new Date(m.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
    const state = m.done ? 'sent to ' + m.sent + (m.failed ? ', ' + m.failed + ' failed' : '') : m.at > Date.now() ? 'scheduled' : 'sending, ' + m.sent + ' so far';
    text.textContent = m.title + ' · ' + when + ' · ' + state;
    const gone = document.createElement('button');
    gone.type = 'button';
    gone.className = 'gdi-btn gdi-btn-ghost';
    gone.textContent = m.done ? 'Delete' : 'Cancel';
    gone.onclick = async () => {
      const r = await api('push-delete', { id: m.id });
      if (!r.ok) return say(r.message);
      showPushes();
    };
    row.append(text, gone);
    box.append(row);
  });
}
$('n_list').onclick = () => during('Loading…', showPushes);
$('n_send').onclick = () => during('Sending…', async () => {
  let picture;
  try {
    picture = await smallPicture($('n_picture').files[0]);
  } catch (error) {
    return say(error.message);
  }
  const d = await api('push', {
    title: $('n_title').value, body: $('n_body').value, url: $('n_url').value, image: $('n_image').value, picture: picture,
    buttons: [{ label: $('n_b1').value, url: $('n_b1u').value }, { label: $('n_b2').value, url: $('n_b2u').value }],
    sticky: $('n_sticky').checked, silent: $('n_silent').checked, at: $('n_at').value ? new Date($('n_at').value).getTime() : 0
  });
  if (d.ok) await showPushes();
  return say(d.message, d.ok);
});
$('showlinks').onclick = () => during('Loading the short links…', showLinks);
$('changeaccount').onclick = () => { $('accountform').hidden = false; $('new_username').value = $('admin_name').textContent; $('accountform').scrollIntoView(); };
$('connect').onclick = () => during('Opening Google sign-in…', async () => {
  const d = await api('google', { client_id: $('client_id').value, client_secret: $('client_secret').value });
  if (!d.ok) return say(d.message);
  forgetDrives(); // it may be another Google account
  leaving_page = true;
  location.assign(d.url);
  return true;
});
$('add').onclick = () => {
  addRoot({});
  $('drive_q').value = '';
  $('drive_view').value = 'all';
  changed();
  field(rows().pop(), 'name').focus();
};
$('import').onclick = () => findDrives(false);
$('import_ids').onclick = () => listIds();
$('roots').onclick = e => {
  const button = e.target.closest('[data-act]');
  if (!button) return;
  const row = button.closest('.gdi-root-row');
  const act = button.dataset.act;
  if (act === 'copy') {
    return navigator.clipboard.writeText(field(row, 'id').value).then(() => { if (window.gdiDone) gdiDone('ID copied'); }, () => say('The browser did not allow copying.'));
  }
  if (act === 'remove') row.remove();
  if (act === 'top') $('roots').prepend(row);
  if (act === 'up' && row.previousElementSibling) row.previousElementSibling.before(row);
  if (act === 'down' && row.nextElementSibling) row.nextElementSibling.after(row);
  changed();
};
document.querySelectorAll('[data-bulk]').forEach(button => {
  button.onclick = () => {
    const list = selected();
    const act = button.dataset.bulk;
    if (act === 'remove' && !confirm('Remove ' + plural(list.length) + ' from the list?')) return;
    list.forEach(row => {
      if (act === 'remove') return row.remove();
      if (act === 'hide' || act === 'show') field(row, 'hidden').checked = act === 'hide';
      else field(row, 'protect_file_link').checked = act === 'lock';
    });
    changed();
  };
});
$('sort').onclick = () => {
  rows().sort((a, b) => field(a, 'name').value.localeCompare(field(b, 'name').value)).forEach(row => $('roots').append(row));
  changed();
};
$('drive_all').onchange = () => {
  rows().filter(row => !row.hidden).forEach(row => { row.querySelector('.gdi-root-pick').checked = $('drive_all').checked; });
  showDrives();
};
$('drive_q').oninput = () => { $('drive_q').dataset.from = ''; showDrives(); };
$('drive_view').onchange = showDrives;
$('settings_q').oninput = searchSettings;
// the same switch as in Security, repeated beside Process
$('turnstile_bar').oninput = e => { $('turnstile').checked = e.target.checked; };
// Enter in a search box must not press Process
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.type === 'search') e.preventDefault(); });
['input', 'change'].forEach(type => document.addEventListener(type, e => {
  if (e.target.closest('#f, #s-update') && !['drive_q', 'drive_view', 'drive_all', 'old_version'].includes(e.target.id)) changed();
}));

$('export').onclick = () => {
  const form = collect();
  secrets.concat('remove_users').forEach(id => delete form[id]);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify({ gdi_backup: 1, ...form }, null, 2)], { type: 'application/json' }));
  link.download = 'gdi-settings.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
$('restore').onclick = () => $('restore_file').click();
$('restore_file').onchange = async () => {
  const file = $('restore_file').files[0];
  $('restore_file').value = '';
  if (!file) return;
  let data;
  try { data = JSON.parse(await file.text()); } catch (_) {}
  if (!data || data.gdi_backup !== 1 || !Array.isArray(data.roots)) return say('That file is not a settings backup.');
  texts.forEach(id => { if (typeof data[id] === 'string') $(id).value = data[id]; });
  checks.forEach(id => { if (typeof data[id] === 'boolean') $(id).checked = data[id]; });
  $('roots').textContent = '';
  data.roots.forEach(r => addRoot(r || {}));
  changed();
  say('Backup loaded. Check it, then press Process to keep it.', true);
};
$('unlock').onclick = () => during('Unlocking…', async () => {
  const d = await api('unlock', {});
  say(d.message, d.ok);
});
$('update').onclick = () => during('Checking for a newer version…', async () => {
  const d = await api('update', {});
  const updated = d.ok && /^Updated from .+ to (.+)\\.$/.exec(d.message);
  if (!updated) {
    say(d.message, d.ok);
    if (d.ok && window.gdiDone) gdiDone('Up to date');
    return;
  }
  return installed(updated[1], d.message);
});
// reload only when Cloudflare serves the other code, a few answers in a row
async function installed(version, message) {
  busy('Installing version ' + version + '. The page reloads by itself…');
  let seen = 0;
  for (let i = 0; i < 40 && seen < 3; i++) {
    await sleep(1500);
    const s = await api('settings').catch(() => ({}));
    seen = s.version === version ? seen + 1 : 0;
  }
  const note = seen < 3 ? ' It can take another minute to show; reload then.' : '';
  leaving_page = true;
  location.replace('/admin?ok=' + encodeURIComponent(message + note));
  return true;
}
$('versions').onclick = () => during('Reading the list of versions…', async () => {
  const d = await api('versions');
  if (!d.ok) return say(d.message);
  $('old_version').textContent = '';
  d.versions.forEach(v => $('old_version').add(new Option(v, v)));
  if (!d.versions.length) $('old_version').add(new Option('There is no older version', ''));
});
$('rollback').onclick = () => {
  const version = $('old_version').value;
  if (!version) return say('Press “Show older versions” and choose one first.');
  if (!confirm('Go back to version ' + version + '? Automatic updates will be switched off.')) return;
  during('Rolling back…', async () => {
    const d = await api('rollback', { version: version });
    if (!d.ok) return say(d.message);
    return installed(version, d.message);
  });
};
$('logout').onclick = () => during('Signing out…', async () => { await api('logout', {}); forgetDrives(); location.reload(); return true; });

const q = new URLSearchParams(location.search);
during('Loading your settings…', async () => {
  const d = await load();
  if (q.get('error')) say(q.get('error'));
  if (q.get('ok')) say(q.get('ok'), true);
  if ((q.get('ok') || '').startsWith('Updated') && window.gdiDone) gdiDone('Updated');
  if (d && d.pending) {
    busy('Waiting for Cloudflare to apply the changes…');
    if (await waitFor(x => !x.pending)) await load();
  }
  if (q.size) history.replaceState(null, '', '/admin');
});
</script>`;

// ============================================================================
// ENTRY POINTS
// ============================================================================
async function prepare(env, request) {
  ({ ENV, DB, ADMIN_PASSWORD, CF_API_TOKEN, GDI_SECRETS, GDI_SERVICE_ACCOUNT, GDI_ADMIN } = env);
  ADMIN_USERNAME = env.ADMIN_USERNAME || 'admin';
  uiConfig.copyright_year = new Date().getFullYear(); // there is no clock while the script loads
  await loadSettings();
  // a script with its own credentials and no keys: derive stable ones from the credentials
  if (!crypto_key || !hmac_key) {
    const seed = authConfig.client_secret + authConfig.refresh_token + JSON.stringify(authConfig.service_account_json || '') + (ADMIN_PASSWORD || '');
    const digest = async label => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(label + seed))), b => b.toString(16).padStart(2, '0')).join('');
    crypto_key = crypto_key || (await digest('crypto|')).slice(0, 32);
    hmac_key = hmac_key || await digest('hmac|');
  }
  if (request && (!authConfig.redirect_domain || authConfig.auto_redirect_domain)) {
    authConfig.redirect_domain = new URL(request.url).origin;
    authConfig.auto_redirect_domain = true;
  }
}

export default {
  async fetch(request, env, ctx) {
    try {
      await prepare(env, request);
      return await handleRequest(request, ctx);
    } catch (err) {
      console.error(err.stack);
      ctx.waitUntil(alertAdmin('crash', 'The site hit an error: ' + String(err.message).slice(0, 300)));
      return new Response('Internal Server Error', { status: 500 });
    }
  },
  async scheduled(event, env, ctx) {
    await prepare(env);
    if (event.cron === EVERY_MINUTE) {
      await sendDuePushes();
      const now = new Date(event.scheduledTime);
      if (now.getUTCHours() !== 3 || now.getUTCMinutes() !== 17) return;
    }
    ctx.waitUntil(handleScheduled());
  }
};
