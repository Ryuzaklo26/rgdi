/* exported toggleTheme, onSearchResultItemClick, copyShareUrl */ // used from inline onclick
// v2.5.9 — Classic Design System

// ============================================================================
// FILE TYPE CONSTANTS - Centralized file extension mappings
// ============================================================================
const FILE_TYPES = {
    video:    ['mp4', 'webm', 'avi', 'mpg', 'mpeg', 'mkv', 'rm', 'rmvb', 'mov', 'wmv', 'asf', 'ts', 'flv', '3gp', 'm4v'],
    audio:    ['mp3', 'flac', 'wav', 'ogg', 'm4a', 'aac', 'wma', 'alac'],
    image:    ['bmp', 'jpg', 'jpeg', 'png', 'gif', 'svg', 'tiff', 'ico', 'webp', 'avif'],
    code:     ['php', 'css', 'go', 'java', 'js', 'json', 'txt', 'sh', 'html', 'xml', 'py', 'rb', 'c', 'cpp', 'h', 'hpp'],
    archive:  ['zip', 'rar', 'tar', '7z', 'gz'],
    document: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'],
    markdown: ['md'],
    // shown as text, a table or a safe web page
    text:     ['md', 'csv', 'tsv', 'htm', 'log', 'srt', 'vtt', 'ass', 'ini', 'cfg', 'conf', 'env', 'yml', 'yaml', 'toml', 'nfo', 'sql', 'bat', 'ps1', 'kt', 'swift', 'rs', 'jsx', 'tsx', 'vue', 'scss', 'm3u'],
    sheet:    ['xlsx', 'xls', 'ods']
};

// Google Workspace mimeType → display info + export formats (mirrors worker.js GDOC_EXPORT_FORMATS)
const GDOC_TYPES = {
    'application/vnd.google-apps.document':     { icon: '<i class="bi bi-file-earmark-text gdi-icon-doc"></i>',    name: 'Google Doc',    formats: [{ label: 'PDF', ext: 'pdf' }, { label: 'DOCX', ext: 'docx' }, { label: 'TXT', ext: 'txt' }] },
    'application/vnd.google-apps.spreadsheet':  { icon: '<i class="bi bi-file-earmark-spreadsheet gdi-icon-doc"></i>', name: 'Google Sheet',  formats: [{ label: 'PDF', ext: 'pdf' }, { label: 'XLSX', ext: 'xlsx' }, { label: 'CSV', ext: 'csv' }] },
    'application/vnd.google-apps.presentation': { icon: '<i class="bi bi-file-earmark-slides gdi-icon-doc"></i>',  name: 'Google Slides', formats: [{ label: 'PDF', ext: 'pdf' }, { label: 'PPTX', ext: 'pptx' }] },
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================
function isFileType(ext, type) {
    return FILE_TYPES[type] && FILE_TYPES[type].includes(ext?.toLowerCase());
}

/**
 * Return an inline Bootstrap-Icons element for the given file extension.
 */
function getFileIcon(ext) {
    const e = ext?.toLowerCase();
    if (isFileType(e, 'video'))   return '<i class="bi bi-camera-video-fill gdi-icon-video"></i>';
    if (isFileType(e, 'audio'))   return '<i class="bi bi-music-note-beamed gdi-icon-audio"></i>';
    if (isFileType(e, 'image'))   return '<i class="bi bi-image gdi-icon-image"></i>';
    if (isFileType(e, 'archive')) return '<i class="bi bi-file-earmark-zip-fill gdi-icon-archive"></i>';
    if (isFileType(e, 'markdown'))return '<i class="bi bi-markdown-fill gdi-icon-md"></i>';
    if (e === 'pdf')              return '<i class="bi bi-file-earmark-pdf-fill gdi-icon-pdf"></i>';
    if (isFileType(e, 'code'))    return '<i class="bi bi-code-slash gdi-icon-code"></i>';
    return '<i class="bi bi-file-earmark gdi-icon-file"></i>';
}

/**
 * Generate breadcrumb navigation links for file-view pages.
 * Returns an array of <li> elements as a string for .gdi-bc lists.
 */
function generateBreadcrumb(path) {
    const parts = path.split('/');
    let html = '';
    let built = '';
    for (let i = 0; i < parts.length; i++) {
        let part = parts[i];
        built += (i === 0 ? '' : '/') + part;
        const isLast = (i === parts.length - 1);
        let decoded;
        try { decoded = decodeURIComponent(part); } catch (_) { decoded = part; }
        const rootMatch = decoded.match(/^(\d+):$/);
        const display = rootMatch ? (window.drive_names && window.drive_names[+rootMatch[1]] || decoded) : (decoded || 'Home');
        const label = display.length > 20 ? display.slice(0, 16) + '…' : display;
        if (isLast) {
            html += `<li class="gdi-bc-cur" title="${escHtml(display)}">${escHtml(label)}</li>`;
        } else {
            html += `<li><a href="${built ? built + '/' : '/'}" title="${escHtml(display)}">${escHtml(label)}</a></li><li class="gdi-bc-sep">/</li>`;
        }
    }
    return html;
}

// OS detection
const Os = {
    isWindows: navigator.userAgent.toUpperCase().indexOf('WIN') > -1,
    isMac:     navigator.userAgent.toUpperCase().indexOf('MAC') > -1,
    isMacLike: /(Mac|iPhone|iPod|iPad)/i.test(navigator.userAgent),
    isIos:     /(iPhone|iPod|iPad)/i.test(navigator.userAgent),
    isMobile:  /Android|webOS|iPhone|iPad|iPod|iOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
};

function getDocumentHeight() {
    const D = document;
    return Math.max(
        D.body.scrollHeight, D.documentElement.scrollHeight,
        D.body.offsetHeight, D.documentElement.offsetHeight,
        D.body.clientHeight, D.documentElement.clientHeight
    );
}

function getQueryVariable(variable) {
    const query = window.location.search.substring(1);
    const vars = query.split('&');
    for (let i = 0; i < vars.length; i++) {
        const pair = vars[i].split('=');
        if (pair[0] == variable) return pair.slice(1).join('=');
    }
    return false;
}

// HTML-escape a string for safe injection into innerHTML / template literals.
function escHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;');
}

// ============================================================================
// DEBUG PANEL
// ============================================================================
const GDIDebug = (() => {
    const entries = [];
    let _panelEl = null;

    function _ts() { return new Date().toISOString().slice(11, 23); }

    function _render() {
        if (!_panelEl) _panelEl = document.getElementById('gdi-debug-log');
        if (!_panelEl) return;
        const COLORS = { req: '#da77f2', api: '#69db7c', error: '#ff6b6b', warn: '#ffa94d', info: '#74c0fc' };
        const html = entries.map(e => {
            const color = COLORS[e.type] || '#aaa';
            const dataStr = e.data != null
                ? (typeof e.data === 'string' ? e.data : JSON.stringify(e.data, null, 2))
                : '';
            return `<div class="gdi-dbg-entry">` +
                `<span class="gdi-dbg-ts">${e.ts}</span>` +
                `<span class="gdi-dbg-badge" style="color:${color}">[${e.type.toUpperCase()}]</span>` +
                `<span class="gdi-dbg-msg">${escHtml(e.label)}</span>` +
                (dataStr ? `<pre class="gdi-dbg-pre">${escHtml(dataStr)}</pre>` : '') +
                `</div>`;
        }).join('');
        _panelEl.innerHTML = html || '<span class="gdi-dbg-empty">No entries yet.</span>';
        _panelEl.scrollTop = _panelEl.scrollHeight;
        const badge = document.getElementById('gdi-dbg-count');
        if (badge) badge.textContent = entries.length;
    }

    function log(type, label, data) {
        if (!window.UI?.debug_mode) return;
        entries.push({ ts: _ts(), type, label, data: data !== undefined ? data : null });
        _render();
    }

    function attach() {
        _panelEl = document.getElementById('gdi-debug-log');
        const style = document.createElement('style');
        style.textContent = [
            '.gdi-debug-wrap{width:100%;background:#0d1117;border-top:2px solid #f0883e;font-family:monospace;font-size:12px;}',
            '.gdi-debug-head{display:flex;align-items:center;justify-content:space-between;padding:8px 14px;background:#161b22;cursor:pointer;user-select:none;color:#8b949e;}',
            '.gdi-debug-head:hover{background:#1c2128;}',
            '.gdi-debug-head strong{color:#f0f6fc;display:flex;align-items:center;gap:6px;}',
            '.gdi-dbg-count{background:#1f6feb;color:#fff;border-radius:10px;padding:1px 7px;font-size:11px;margin-left:4px;}',
            '.gdi-debug-actions{display:flex;gap:8px;}',
            '.gdi-debug-actions button{background:none;border:1px solid #30363d;color:#8b949e;border-radius:4px;padding:2px 9px;cursor:pointer;font-size:11px;}',
            '.gdi-debug-actions button:hover{background:#1c2128;color:#f0f6fc;}',
            '#gdi-debug-log{max-height:300px;overflow-y:auto;padding:10px 14px;background:#0d1117;color:#e6edf3;}',
            '#gdi-debug-log.collapsed{display:none;}',
            '.gdi-dbg-entry{padding:3px 0;border-bottom:1px solid #21262d;line-height:1.6;}',
            '.gdi-dbg-ts{color:#484f58;margin-right:6px;}',
            '.gdi-dbg-badge{font-weight:bold;margin-right:6px;}',
            '.gdi-dbg-msg{color:#e6edf3;}',
            '.gdi-dbg-pre{margin:2px 0 2px 20px;padding:4px 8px;background:#161b22;border-left:2px solid #30363d;white-space:pre-wrap;word-break:break-all;color:#8b949e;font-size:11px;}',
            '.gdi-dbg-empty{color:#484f58;}'
        ].join('');
        document.head.appendChild(style);
        if (entries.length > 0) _render();
        log('info', 'Debug attached', {
            path: window.location.pathname,
            search: window.location.search,
            drive: window.current_drive_order,
            version: window.UI?.version,
            model_type: window.MODEL?.root_type
        });
    }

    function clear() {
        entries.length = 0;
        if (_panelEl) _panelEl.innerHTML = '<span class="gdi-dbg-empty">Cleared.</span>';
        const badge = document.getElementById('gdi-dbg-count');
        if (badge) badge.textContent = '0';
    }

    return { log, attach, clear };
})();

// Set up global interceptors when debug_mode is on.
// This runs immediately (before init), so fetch calls during startup are captured.
if (window.UI?.debug_mode) {
    const _origFetch = window.fetch.bind(window);
    window.fetch = async function(input, init) {
        const url = typeof input === 'string' ? input : (input.url || String(input));
        const method = (init?.method || 'GET').toUpperCase();
        let body;
        try { body = init?.body ? JSON.parse(init.body) : undefined; } catch (_) { body = init?.body; }
        GDIDebug.log('req', `\u2192 ${method} ${url}`, body !== undefined ? body : null);
        const t0 = Date.now();
        try {
            const res = await _origFetch(input, init);
            const cloned = res.clone();
            let rb; try { rb = await cloned.json(); } catch (_) { rb = null; }
            GDIDebug.log(res.ok ? 'api' : 'error', `\u2190 ${res.status} ${url} (${Date.now() - t0}ms)`, rb);
            return res;
        } catch (err) {
            GDIDebug.log('error', `\u2717 FETCH FAILED: ${url}`, String(err));
            throw err;
        }
    };

    const _origCE = console.error.bind(console);
    console.error = function(...args) {
        GDIDebug.log('error', args.map(a =>
            a instanceof Error ? (a.stack || a.message) : (typeof a === 'object' ? JSON.stringify(a) : String(a))
        ).join(' '));
        _origCE(...args);
    };

    window.addEventListener('error', e => {
        GDIDebug.log('error', `Uncaught: ${e.message}`, `${e.filename}:${e.lineno}:${e.colno}`);
    });
    window.addEventListener('unhandledrejection', e => {
        GDIDebug.log('error', `UnhandledPromise: ${String(e.reason)}`);
    });
}

// Trim a character from both ends of a string
function trimChar(str, char) {
    if (!char) return str.trim();
    return str.replace(new RegExp('^\\' + char + '+|\\' + char + '+$', 'g'), '');
}

// ============================================================================
// THEME SYSTEM
// ============================================================================
function applyTheme(mode) {
    document.documentElement.setAttribute('data-bs-theme', mode);
    const icon = document.getElementById('theme-icon');
    if (icon) icon.className = mode === 'dark' ? 'bi bi-moon-stars' : 'bi bi-sun';
}

function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-bs-theme') || 'dark';
    const next = cur === 'dark' ? 'light' : 'dark';
    localStorage.setItem('gdi-theme', next);
    applyTheme(next);
}

(function initTheme() {
    const saved = localStorage.getItem('gdi-theme') || 'dark';
    applyTheme(saved);
}());

// Sleep for retry logic (non-blocking, promise-based)
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================================================
// INIT — builds the page skeleton into <body>
// ============================================================================
function init() {
    document.siteName = $('title').html();
    const html = `
<div id="nav"></div>
<div id="content"${UI.fixed_footer ? ' style="padding-bottom:200px;"' : ''}></div>

<!-- Bootstrap Modal for Search Results -->
<div class="modal fade" id="SearchModel" data-bs-backdrop="static" data-bs-keyboard="false" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title" id="SearchModelLabel">Result</h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <div class="modal-body" id="modal-body-space"></div>
      <div class="modal-footer" id="modal-body-space-buttons"></div>
    </div>
  </div>
</div>

<div id="gdi-toast-container"></div>

${UI.show_quota ? `<div id="gdi-quota-bar" style="padding:6px 16px;background:rgba(0,0,0,0.18);font-size:12px;color:var(--gdi-text-muted,#aaa);display:none;">
  <span id="gdi-quota-text"></span>
  <div style="height:4px;background:rgba(255,255,255,0.12);border-radius:2px;margin-top:4px;"><div id="gdi-quota-fill" style="height:4px;border-radius:2px;width:0%;background:#4caf50;transition:width 0.4s;"></div></div>
</div>` : ''}
<footer class="gdi-footer"${UI.hide_footer ? ' style="display:none;"' : ''}>
  <span>&copy; ${UI.copyright_year} <a href="${UI.company_link}" target="_blank">${UI.company_name}</a></span>
</footer>
${UI.debug_mode ? `
<div class="gdi-debug-wrap" id="gdi-debug-wrap">
  <div class="gdi-debug-head" onclick="document.getElementById('gdi-debug-log').classList.toggle('collapsed')">
    <strong><i class="bi bi-bug-fill" style="color:#f0883e;"></i> GDI Debug <span id="gdi-dbg-count" class="gdi-dbg-count">0</span></strong>
    <div class="gdi-debug-actions">
      <button onclick="event.stopPropagation();GDIDebug.clear()">Clear</button>
      <button onclick="event.stopPropagation();document.getElementById('gdi-debug-log').classList.toggle('collapsed')">Toggle</button>
    </div>
  </div>
  <div id="gdi-debug-log" class="collapsed"></div>
</div>` : ''}`;
    $('body').html(html);
}

// ============================================================================
// RENDER TITLE
// ============================================================================
function title(path) {
    path = path.split('/').map(part => { try { return decodeURIComponent(part); } catch (_) { return part; } }).join('/'); // %26 and %23 too
    const cur = window.current_drive_order || 0;
    const drive_name = window.drive_names[cur];
    path = path.replace(`/${cur}:`, '');
    const model = window.MODEL;
    if (model.is_recent_page)
        $('title').html(`${drive_name} - Recently added`);
    else if (model.is_search_page)
        $('title').html(`${drive_name} - Search: ${model.q}`);
    else
        $('title').text(`${drive_name} - ${path}`);
}

// ============================================================================
// NAV BAR
// ============================================================================
function nav(path) {
    const model = window.MODEL;
    const cur = window.current_drive_order || 0;
    const drive_name = window.drive_names[cur] || 'Drive';
    const names = window.drive_names;
    const search_text = model.is_search_page ? (model.q || '') : '';

    // Drive switcher dropdown items
    // on phones the header has no room for another button: it is the first entry here
    let driveItems = `<li class="d-md-none"><a class="dropdown-item" href="/${cur}:recent"><i class="bi bi-clock-history"></i> Recently added</a></li>`;
    names.forEach((name, idx) => {
        driveItems += `<li><a class="dropdown-item${idx === cur ? ' active' : ''}" href="/${idx}:/">
          <i class="bi bi-folder2-open"></i> ${escHtml(name)}</a></li>`;
    });

    const logoHtml = UI.logo_image
        ? `<img src="${UI.logo_link_name}" alt="${UI.company_name}" height="28">`
        : `<span class="gdi-brand gdi-brand-sm" aria-hidden="true"></span> <span class="gdi-logo-text">${UI.logo_link_name}</span>`;

    const searchBar = (model.root_type < 2) ? `
      <div class="gdi-nav-search">
        <form class="gdi-search-form" method="get" action="/${cur}:search">
          <input class="gdi-search-input" name="q" type="search" placeholder="Search…" aria-label="Search files" value="${escHtml(search_text)}">
          <button class="gdi-search-btn" type="submit" aria-label="Search"><i class="bi bi-search"></i></button>
        </form>
      </div>` : '';

    const html = `
<nav class="gdi-nav">
  <div class="gdi-nav-inner">
    <a class="gdi-logo" href="/${cur}:/" aria-label="Home">${logoHtml}</a>
    <div class="gdi-nav-sep"></div>
    ${searchBar}
    <div class="gdi-nav-actions">
      <div class="dropdown">
        <button class="gdi-nav-btn dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false" title="Switch drive" aria-label="Switch drive">
          <i class="bi bi-grid-3x3-gap-fill"></i>
          <span class="d-none d-md-inline gdi-drive-label">${escHtml(drive_name)}</span>
        </button>
        <ul class="dropdown-menu dropdown-menu-end">${driveItems}</ul>
      </div>
      <a class="gdi-nav-btn d-none d-md-inline-flex" href="/${cur}:recent" title="Recently added" aria-label="Recently added"><i class="bi bi-clock-history"></i></a>
      <div class="gdi-nav-sep"></div>
      <button id="theme-toggle" class="gdi-nav-btn" onclick="toggleTheme()" title="Toggle theme" aria-label="Toggle theme">
        <i class="bi bi-moon-stars" id="theme-icon"></i>
      </button>
      ${UI.contact_link ? `<a class="gdi-nav-btn" href="${escHtml(UI.contact_link)}" target="_blank" rel="noopener" title="Contact" aria-label="Contact"><i class="bi bi-envelope"></i></a>` : ''}
      ${UI.settings_link ? '<a class="gdi-nav-btn" href="/admin" title="Settings" aria-label="Settings"><i class="bi bi-gear"></i></a>' : ''}
      ${UI.show_logout_button ? `<a class="gdi-nav-btn" href="/logout" title="Logout" aria-label="Logout"><i class="bi bi-box-arrow-right"></i></a>` : ''}
    </div>
  </div>
</nav>`;

    $('#nav').html(html);
    // Re-apply theme icon after injecting nav
    applyTheme(localStorage.getItem('gdi-theme') || 'dark');
}

// ============================================================================
// MAIN ROUTER
// ============================================================================
function render(path) {
    if (path.indexOf('?') >= 0) path = path.substr(0, path.indexOf('?'));
    title(path);
    nav(path);

    const reg = /\/\d+:$/g;
    if (path.includes('/fallback')) {
        window.scroll_status = { event_bound: false, loading_lock: false };
        const can_preview = getQueryVariable('a');
        const id = decodeURIComponent(getQueryVariable('id') || '');
        if (can_preview) return fallback(id, true);
        else return list(null, id, true);
    } else if (window.MODEL.is_search_page || window.MODEL.is_recent_page) {
        window.scroll_status = { event_bound: false, loading_lock: false };
        render_search_result_list();
    } else if (path.match(reg) || path.slice(-1) == '/') {
        window.scroll_status = { event_bound: false, loading_lock: false };
        list(path);
    } else {
        file(path);
    }
}

// ============================================================================
// API REQUESTS
// ============================================================================
function requestListPath(path, params, resultCallback, _unused, retries = 3, fallback = false) {
    const requestData = {
        id:         params['id'] || '',
        type:       'folder',
        password:   params['password'] || '',
        page_token: params['page_token'] || '',
        page_index: params['page_index'] || 0
    };
    const maxRetries = (retries != null && retries >= 0) ? retries : 3;
    $('#update').show();
    $('#update').html(`<div class="gdi-alert gdi-alert-info">Connecting…</div>`);
    if (fallback) path = '/0:fallback';

    async function performRequest(remainingRetries) {
        try {
            const r = await fetch(fallback ? '/0:fallback' : path, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestData)
            });
            if (!r.ok) throw new Error('Request failed with status ' + r.status);
            const res = await r.json();
            if (res && res.error && res.error.code === 401) {
                $('#update').hide();
                askPassword(path);
            } else if (res && res.data === null) {
                document.getElementById('spinner')?.remove();
                $('#list').html(`<div class="gdi-empty"><i class="bi bi-exclamation-circle"></i><p>Server didn't send any data.</p></div>`);
                $('#update').hide();
            } else if (res && res.data) {
                resultCallback(res, path, requestData);
                $('#update').hide();
            }
        } catch (err) {
            if (remainingRetries > 0) {
                $('#update').html(`<div class="gdi-alert gdi-alert-info">Retrying… (${remainingRetries} left)</div>`);
                await sleep(2000);
                await performRequest(remainingRetries - 1);
            } else {
                $('#update').html(`<div class="gdi-alert gdi-alert-error">Unable to connect. Please try again.</div>`);
                $('#list').html(`<div class="gdi-empty"><i class="bi bi-wifi-off"></i><p>${escHtml(String(err))}</p></div>`);
                $('#update').hide();
            }
        }
    }
    performRequest(maxRetries);
}

function requestSearch(params, resultCallback, retries = 3) {
    const p = {
        q:          params['q'] || null,
        page_token: params['page_token'] || null,
        page_index: params['page_index'] || 0,
        ...searchFilters()
    };

    async function performRequest(remainingRetries) {
        try {
            const r = await fetch(`/${window.current_drive_order}:${window.MODEL.is_recent_page ? 'recent' : 'search'}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(p)
            });
            if (!r.ok) throw new Error('Request failed with status ' + r.status);
            const res = await r.json();
            if (res && res.data === null) {
                $('#spinner').remove();
                $('#list').html(`<div class="gdi-empty"><i class="bi bi-search"></i><p>No results found.</p></div>`);
                $('#update').remove();
            } else if (res && res.data) {
                if (resultCallback) resultCallback(res, p);
                $('#update').remove();
            }
        } catch (err) {
            if (remainingRetries > 0) {
                $('#update').html(`<div class="gdi-alert gdi-alert-info">Retrying… (${remainingRetries} left)</div>`);
                await sleep(2000);
                await performRequest(remainingRetries - 1);
            } else {
                $('#update').html(`<div class="gdi-alert gdi-alert-error">Unable to connect after ${retries} attempts.</div>`);
                $('#list').html(`<div class="gdi-empty"><i class="bi bi-wifi-off"></i><p>Connection failed.</p></div>`);
                $('#spinner').remove();
            }
        }
    }

    $('#update').html(`<div class="gdi-alert gdi-alert-info">Searching…</div>`);
    performRequest(retries);
}

// ============================================================================
// FILE LIST VIEW
// ============================================================================
function list(path, id = '', fallback = false) {
    const navfulllink = window.location.pathname;
    const navarray = trimChar(navfulllink, '/').split('/');
    let currentPath = '/';

    // Build breadcrumb
    let bcItems = `<li><a href="/">Home</a></li><li class="gdi-bc-sep">/</li>`;
    if (navarray[0]) {
        for (const i in navarray) {
            const pathPart = navarray[i];
            let decodedPart;
            try { decodedPart = decodeURIComponent(pathPart); } catch (_) { decodedPart = pathPart; }
            decodedPart = decodedPart.replace(/\//g, '%2F');
            const rootMatchL = decodedPart.match(/^(\d+):$/);
            const displayPart = rootMatchL ? (window.drive_names && window.drive_names[+rootMatchL[1]] || decodedPart) : decodedPart;
            const isLast = (Number(i) === navarray.length - 1);
            const label = !isLast && displayPart.length > 18 ? displayPart.slice(0, 14) + '…' : displayPart;
            currentPath += pathPart + '/';
            if (!label) break;
            if (isLast) {
                bcItems += `<li class="gdi-bc-cur" title="${escHtml(displayPart)}">${escHtml(label)}</li>`;
            } else {
                bcItems += `<li><a href="${currentPath}" title="${escHtml(displayPart)}">${escHtml(label)}</a></li><li class="gdi-bc-sep">/</li>`;
            }
        }
    }

    const containerContent = `
<div class="gdi-wrap">
  <div id="update"></div>
  <div id="head_md" class="gdi-panel gdi-markdown" style="display:none;"></div>
  <div class="gdi-breadcrumb-wrap">
    <ol class="gdi-bc" id="folderne">${bcItems}</ol>
  </div>
  <div class="gdi-panel">
    <div id="select_items" class="gdi-select-bar" style="display:none;">
      <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
        <input type="checkbox" id="select-all-checkboxes"> Select all
      </label>
      <button id="handle-multiple-items-copy" class="gdi-btn gdi-btn-ghost">
        <i class="bi bi-clipboard"></i> Copy selected
      </button>
    </div>
    <div class="gdi-toolbar">
      <input id="folder-filter" class="gdi-filter-input" type="search" placeholder="Filter files…" aria-label="Filter files" autocomplete="off">
      <div class="gdi-view-switch" role="group" aria-label="View">
        <button type="button" data-view="list" title="List" aria-label="List view"><i class="bi bi-list-ul"></i></button>
        <button type="button" data-view="grid" title="Gallery" aria-label="Gallery view"><i class="bi bi-grid"></i></button>
      </div>
    </div>
    <div class="gdi-list-header" id="list-header">
      <span class="gdi-col-name gdi-sort-header" data-sort="name">Name</span>
      <span class="gdi-col-size gdi-sort-header" data-sort="size">Size</span>
      <span class="gdi-col-date gdi-sort-header" data-sort="date">Modified</span>
      <span class="gdi-col-acts"></span>
    </div>
    <div id="list"></div>
    <div id="count" class="gdi-count-bar"></div>
  </div>
  <div id="readme_md" class="gdi-panel gdi-markdown" style="display:none;"></div>
</div>`;

    $('#content').html(containerContent);
    initGallery();
    if (window.UI?.uploads) addUploadButton();

    const password = localStorage.getItem('password' + path);

    $('#list').html(`<div class="gdi-spinner-wrap gdi-with-rows" id="spinner"><div class="gdi-spinner"></div><div class="gdi-skeleton" aria-hidden="true">${'<i></i>'.repeat(5)}</div></div>`);
    $('#readme_md').hide().html('');
    $('#head_md').hide().html('');

    function handleSuccessResult(res, path, prevReqParams) {
        $('#list')
            .data('nextPageToken', res['nextPageToken'])
            .data('curPageIndex', res['curPageIndex']);
        $('#spinner').remove();

        if (res['nextPageToken'] === null) {
            $(window).off('scroll');
            window.scroll_status.event_bound = false;
            window.scroll_status.loading_lock = false;
            if (fallback) append_files_to_fallback_list(path, res['data']['files']);
            else          append_files_to_list(path, res['data']['files']);
        } else {
            if (fallback) append_files_to_fallback_list(path, res['data']['files']);
            else          append_files_to_list(path, res['data']['files']);
            if (window.scroll_status.event_bound !== true) {
                $(window).on('scroll', function() {
                    if ($(this).scrollTop() + $(this).height() > getDocumentHeight() - (Os.isMobile ? 130 : 80)) {
                        if (window.scroll_status.loading_lock === true) return;
                        window.scroll_status.loading_lock = true;
                        $(`<div id="spinner" class="gdi-spinner-wrap"><div class="gdi-spinner"></div></div>`).insertBefore('#readme_md');
                        const $list = $('#list');
                        if (fallback) {
                            requestListPath(path, {
                                id, password: prevReqParams['password'],
                                page_token: $list.data('nextPageToken'),
                                page_index: $list.data('curPageIndex') + 1
                            }, handleSuccessResult, null, 5, true);
                        } else {
                            requestListPath(path, {
                                password: prevReqParams['password'],
                                page_token: $list.data('nextPageToken'),
                                page_index: $list.data('curPageIndex') + 1
                            }, handleSuccessResult, null);
                        }
                    }
                });
                window.scroll_status.event_bound = true;
            }
        }
        if (window.scroll_status.loading_lock === true) window.scroll_status.loading_lock = false;
    }

    if (fallback) {
        requestListPath(path, { id, password }, handleSuccessResult, null, 3, true);
    } else {
        requestListPath(path, { password }, handleSuccessResult, null);
    }

    // Bulk copy handler
    const copyBtn = document.getElementById('handle-multiple-items-copy');
    if (copyBtn) {
        copyBtn.addEventListener('click', () => {
            const checked = document.querySelectorAll('input.gdi-row-check:checked');
            if (!checked.length) { alert('No items selected!'); return; }
            const data = Array.from(checked).map(c => c.value).join('\n');
            navigator.clipboard.writeText(data).catch(() => {
                const ta = document.createElement('textarea');
                ta.value = data;
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
            });
            showToast(`${checked.length} link${checked.length > 1 ? 's' : ''} copied`);
        });
    }
}

function askPassword(path) {
    $('#spinner').remove();
    const box = document.createElement('dialog');
    box.className = 'gdi-dialog';
    box.innerHTML = `<form method="dialog">
  <h2><i class="bi bi-lock-fill"></i> Locked folder</h2>
  <p>Enter the password to open it.</p>
  <input class="gdi-field-input" type="password" aria-label="Folder password" autocomplete="off" required>
  <div><button class="gdi-btn gdi-btn-ghost" type="button" data-back>Go back</button><button class="gdi-btn gdi-btn-primary" value="open">Open</button></div>
</form>`;
    document.body.appendChild(box);
    box.querySelector('[data-back]').onclick = () => box.close('cancel');
    box.addEventListener('close', () => {
        const pw = box.querySelector('input').value;
        const open = box.returnValue === 'open' && pw !== '';
        box.remove();
        if (!open) return history.go(-1);
        localStorage.setItem('password' + path, pw);
        list(path);
    });
    box.showModal();
}

// ============================================================================
// FOLDER FILTER & COLUMN SORT
// ============================================================================
let _folderFilterBound = false;
function initFolderFilter() {
    const input = document.getElementById('folder-filter');
    if (!input || _folderFilterBound) return;
    _folderFilterBound = true;
    input.addEventListener('input', function() {
        const q = this.value.toLowerCase();
        document.querySelectorAll('#list .gdi-row').forEach(el => {
            const name = (el.dataset.name || el.textContent).toLowerCase();
            el.style.display = (!q || name.includes(q)) ? '' : 'none';
        });
    });
}

let _sortState = { col: null, dir: 1 };
function initColumnSort() {
    const headers = document.querySelectorAll('#list-header .gdi-sort-header');
    headers.forEach(header => {
        header.addEventListener('click', function() {
            const col = this.dataset.sort;
            if (_sortState.col === col) _sortState.dir *= -1;
            else { _sortState.col = col; _sortState.dir = 1; }
            headers.forEach(h => h.classList.remove('asc', 'desc'));
            this.classList.add(_sortState.dir === 1 ? 'asc' : 'desc');
            sessionStorage.setItem('gdi-sort', JSON.stringify(_sortState));
            sortFileList(col, _sortState.dir);
        });
    });
    try {
        const saved = JSON.parse(sessionStorage.getItem('gdi-sort'));
        if (saved && saved.col) _sortState = saved;
    } catch (_) {}
}

function sortFileList(col, dir) {
    const $list = $('#list');
    const items = $list.children('.gdi-row').toArray();
    items.sort((a, b) => {
        if (col === 'size') return dir * ((parseFloat($(a).data('bytes')) || 0) - (parseFloat($(b).data('bytes')) || 0));
        if (col === 'date') return dir * (new Date($(a).data('date')) - new Date($(b).data('date')));
        const av = ($(a).data('name') || '').toLowerCase();
        const bv = ($(b).data('name') || '').toLowerCase();
        return dir * av.localeCompare(bv);
    });
    items.forEach(el => $list.append(el));
}

// ============================================================================
// GALLERY VIEW
// ============================================================================
const hasThumbnail = file => ['video', 'image'].some(t => isFileType(file.fileExtension, t)) || isFileType(file.fileExtension, 'document');

function initGallery() {
    const bar = document.querySelector('.gdi-toolbar .gdi-view-switch');
    if (!bar) return;
    bar.addEventListener('click', e => {
        const b = e.target.closest('[data-view]');
        if (!b) return;
        localStorage.setItem('gdi-files-view', b.dataset.view);
        paintGallery();
    });
    paintGallery();
}

// pictures are asked for only in the gallery, and only when their tile comes near
function paintGallery() {
    const list = document.getElementById('list');
    if (!list) return;
    const grid = localStorage.getItem('gdi-files-view') === 'grid';
    list.closest('.gdi-panel').classList.toggle('gdi-gallery', grid);
    document.querySelectorAll('.gdi-toolbar [data-view]').forEach(b => {
        const on = (b.dataset.view === 'grid') === grid;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on);
    });
    if (!grid) return;
    list.querySelectorAll('.gdi-row-icon[data-thumb]:not(.has-thumb)').forEach(icon => {
        const img = new Image();
        icon.classList.add('has-thumb');
        img.alt = '';
        img.loading = 'lazy';
        img.onerror = () => img.remove();
        img.src = icon.dataset.thumb;
        icon.appendChild(img);
    });
}

// ============================================================================
// PICTURE SLIDER — a folder's pictures, one after another; other files are skipped
// ============================================================================
const PICTURE_EXT = ['bmp', 'jpg', 'jpeg', 'png', 'gif', 'svg', 'ico', 'webp', 'avif'];
const isPicture = item => PICTURE_EXT.includes(String(item.fileExtension || '').toLowerCase());
const fileLink = item => UI.second_domain_for_dl ? UI.downloaddomain + item.link : window.location.origin + item.link;
// on a row's icon: what makes it open the slider
// file links are paths (/f/…/name): the first extra starts the query
const withQuery = (url, extra) => url + (url.includes('?') ? '&' : '?') + extra;
const pictureThumb = item => hasThumbnail(item) ? withQuery(fileLink(item), 'thumb=1') : '';
const pictureAttrs = item => isPicture(item) ? ` data-picture="${escHtml(fileLink(item))}" data-bytes="${Number(item.size) || ''}" data-preview="${escHtml(pictureThumb(item))}" role="button" tabindex="0" aria-label="View picture"` : '';

// the pictures of the list on screen, in the order and with the filter it has now
const listPictures = () => Array.from(document.querySelectorAll('#list .gdi-row'))
    .filter(row => row.style.display !== 'none' && row.querySelector('[data-picture]'))
    .map(row => {
        const { picture, preview, bytes } = row.querySelector('[data-picture]').dataset;
        return { src: picture, preview, bytes, name: row.querySelector('.gdi-row-name').textContent };
    });

// load() returns the pictures there are now; more() asks for the next page and says
// whether there is one. The pictures go round: after the last comes the first.
function openSlider(src, load, more) {
    if (document.querySelector('.gdi-slider')) return;
    let items = load();
    let at = Math.max(0, items.findIndex(i => i.src === src));
    if (!items.length) return;
    const box = document.createElement('dialog');
    box.className = 'gdi-slider';
    box.tabIndex = -1;
    box.setAttribute('aria-label', 'Picture viewer');
    box.innerHTML = `<div class="gdi-slider-bar"><span class="gdi-slider-name"></span><span class="gdi-slider-count" aria-live="polite"></span>
  <a class="gdi-slider-btn" data-s="save" title="Download" aria-label="Download" download><i class="bi bi-download"></i></a>
  <button type="button" class="gdi-slider-btn" data-s="close" title="Close" aria-label="Close"><i class="bi bi-x-lg"></i></button></div>
<img class="gdi-slider-preview" alt="" hidden><img class="gdi-slider-picture" alt=""><div class="gdi-slider-wait"></div>
<button type="button" class="gdi-slider-btn gdi-slider-prev" data-s="prev" title="Previous picture" aria-label="Previous picture"><i class="bi bi-chevron-left"></i></button>
<button type="button" class="gdi-slider-btn gdi-slider-next" data-s="next" title="Next picture" aria-label="Next picture"><i class="bi bi-chevron-right"></i></button>`;
    const img = box.querySelector('.gdi-slider-picture');
    const preview = box.querySelector('.gdi-slider-preview'), wait = box.querySelector('.gdi-slider-wait');
    preview.onerror = () => { preview.hidden = true; };
    // the photos on both sides are fetched once the one on screen has arrived
    const fetchAround = () => [1, -1].forEach(by => {
        const n = items[(at + by + items.length) % items.length];
        loadPicture(n.src, n.bytes);
    });
    const part = name => box.querySelector(`[data-s="${name}"]`);
    // a picture comes in once it has loaded: it grows when the viewer opens (from = 0),
    // and slides in from the side it was asked from (1 = next, -1 = previous)
    function enter(from) {
        img.style.opacity = '';
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const start = still ? 'none' : from ? `translateX(${from * 14}%) scale(.94) rotate(${from * 1.5}deg)` : 'translateY(24px) scale(.82)';
        img.animate([{ opacity: 0, transform: start, filter: still ? 'none' : 'blur(8px)' }, { opacity: 1, transform: 'none', filter: 'none' }],
            { duration: still ? 160 : from ? 460 : 560, easing: 'cubic-bezier(.2, .9, .25, 1.08)' });
    }
    function show(from = 0) {
        const item = items[at];
        if (img.dataset.wanted !== item.src) {
            img.style.opacity = '0';
            preview.hidden = !item.preview;
            if (item.preview) preview.src = item.preview;
            wait.innerHTML = loadingHtml('Loading the photo…', item.bytes);
            showPicture(img, item.src, item.bytes, wait, () => {
                wait.innerHTML = '';
                preview.hidden = true;
                enter(from);
                if (items.length > 1) fetchAround();
            }, () => { wait.innerHTML = '<p class="gdi-slider-failed">This photo could not be loaded.</p>'; });
        }
        img.alt = item.name;
        box.querySelector('.gdi-slider-name').textContent = item.name;
        box.querySelector('.gdi-slider-count').textContent = items.length > 1 ? `${at + 1} / ${items.length}` : '';
        part('save').href = item.src;
        part('save').hidden = !UI.display_download;
        part('prev').hidden = part('next').hidden = items.length < 2;
        // a button that goes away must not take the arrow keys with it
        const focused = box.ownerDocument.activeElement;
        if (box.open && (!box.contains(focused) || focused.hidden)) box.focus();
        if (at >= items.length - 2 && more) more();
    }
    // more pictures may arrive while the slider is open
    function refresh() {
        const now = load();
        const here = now.findIndex(i => i.src === items[at].src);
        if (here < 0) return;
        items = now; at = here; show();
    }
    const step = by => {
        if (items.length < 2) return;
        // at the end of what is loaded, wait for the next page before going round
        if (by > 0 && at === items.length - 1 && more && more()) return;
        at = (at + by + items.length) % items.length;
        show(by);
    };
    box.addEventListener('click', e => {
        const b = e.target.closest('[data-s]');
        if (!b) { if (e.target === box) box.close(); return; }
        if (b.dataset.s === 'prev') step(-1);
        if (b.dataset.s === 'next') step(1);
        if (b.dataset.s === 'close') box.close();
    });
    box.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
    });
    let from = null;
    box.addEventListener('pointerdown', e => { from = e.target.closest('[data-s]') ? null : e.clientX; });
    box.addEventListener('pointerup', e => {
        if (from !== null && Math.abs(e.clientX - from) > 50) step(e.clientX < from ? 1 : -1);
        from = null;
    });
    const list = document.getElementById('list');
    const watch = list && new MutationObserver(refresh);
    if (watch) watch.observe(list, { childList: true });
    box.addEventListener('close', () => { if (watch) watch.disconnect(); box.remove(); });
    box.refresh = refresh;
    document.body.appendChild(box);
    box.showModal();
    show();
}

function openListSlider(icon) {
    openSlider(icon.dataset.picture, listPictures, () => {
        // the list loads its next page when it is scrolled to the end
        if (!$('#list').data('nextPageToken')) return false;
        window.scrollTo(0, document.documentElement.scrollHeight);
        return true;
    });
}
['click', 'keydown'].forEach(type => document.addEventListener(type, e => {
    if (type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    const icon = e.target.closest && e.target.closest('#list .gdi-row-icon[data-picture]');
    if (!icon) return;
    e.preventDefault();
    openListSlider(icon);
}));

// every page of a folder's listing, not only the first
async function folderFiles(folder) {
    const files = [];
    let token = '';
    for (let page = 0; page <= 20; page++) {
        const res = await (await fetch(folder, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: '', type: 'folder', password: localStorage.getItem('password' + folder) || '', page_token: token, page_index: page })
        })).json();
        if (!res.data) break;
        files.push(...res.data.files);
        token = res.nextPageToken;
        if (!token) break;
    }
    return files;
}

// on a picture's own page the rest of its folder is fetched when the picture is opened
function openPageSlider(src, name, bytes, thumb) {
    const found = [{ src, name, bytes, preview: thumb }];
    openSlider(src, () => found.slice());
    const path = window.location.pathname;
    const folder = path.slice(0, path.lastIndexOf('/') + 1);
    if (!/^\/\d+:\//.test(folder)) return;
    const here = decodeURIComponent(path.slice(folder.length));
    folderFiles(folder).then(files => {
        const all = files.filter(f => f.link && isPicture(f)).map(f => ({ src: f.name === here ? src : fileLink(f), name: f.name, bytes: f.size, preview: pictureThumb(f) }));
        if (!all.some(i => i.src === src)) return;
        found.splice(0, found.length, ...all);
        const box = document.querySelector('.gdi-slider');
        if (box) box.refresh();
    }).catch(() => {}); // without the list there is still the one picture
}

// ============================================================================
// APPEND FILES TO LIST
// ============================================================================
function append_files_to_list(path, files) {
    const $list = $('#list');
    const is_lastpage_loaded = null === $list.data('nextPageToken');

    let html = '';
    let totalsize = 0;
    let is_file = false;

    for (const i in files) {
        const item = files[i];
        const ep = encodeURIComponent(item.name).replace(/\//g, '%2F') + '/';
        const p  = path + ep.replace(/#/g, '%23').replace(/\?/g, '%3F');
        item['modifiedTime'] = utc2delhi(item['modifiedTime']);

        if (item['mimeType'] == 'application/vnd.google-apps.folder') {
            html += `<a href="${p}" class="gdi-row countitems" data-name="${escHtml(item.name.toLowerCase())}" data-date="${item['modifiedTime'] || ''}">
  <span class="gdi-row-icon"><i class="bi bi-folder-fill gdi-icon-folder"></i></span>
  <span class="gdi-row-name">${escHtml(item.name)}</span>
  <span class="gdi-row-size"></span>
  <span class="gdi-row-date">${UI.display_time ? item['modifiedTime'] : ''}</span>
  <span class="gdi-row-acts"></span>
</a>`;
        } else {
            const rawSize = Number(item.size);
            totalsize += rawSize;
            item['size'] = formatFileSize(item['size']);
            is_file = true;
            const ext = item.fileExtension;
            const link = UI.second_domain_for_dl ? UI.downloaddomain + item.link : window.location.origin + item.link;
            const encodedName = encodeURIComponent(item.name);
            let pn = path + encodedName + '?a=view';

            const rawFilePath = path + encodedName;
            if (is_lastpage_loaded && item.name == 'README.md' && UI.render_readme_md) {
                get_file(rawFilePath, item, function(data) {
                    markdown('#readme_md', data);
                    $('img').addClass('img-fluid');
                });
            }
            if (item.name == 'HEAD.md' && UI.render_head_md) {
                get_file(rawFilePath, item, function(data) {
                    markdown('#head_md', data);
                    $('img').addClass('img-fluid');
                });
            }

            const gdocType = GDOC_TYPES[item.mimeType];
            const rowIcon = gdocType ? gdocType.icon : getFileIcon(ext);
            const exportLinks = gdocType && UI.display_download
                ? gdocType.formats.map(f => `<a class="gdi-act-btn" href="${withQuery(link, 'fmt=' + f.ext)}" title="Export as ${f.label}" aria-label="Export as ${f.label}" download><span style="font-size:10px;font-weight:600;">${f.label}</span></a>`).join('')
                : '';

            html += `<div class="gdi-row countitems size_items" data-name="${escHtml(item.name.toLowerCase())}" data-bytes="${rawSize}" data-date="${item['modifiedTime'] || ''}">
  ${UI.allow_selecting_files ? `<input class="gdi-row-check" type="checkbox" aria-label="Select" value="${link}">` : ''}
  <span class="gdi-row-icon"${hasThumbnail(item) && !gdocType ? ` data-thumb="${escHtml(withQuery(item.link, 'thumb=1'))}"` : ''}${pictureAttrs(item)}>${rowIcon}</span>
  <a class="gdi-row-name" href="${pn}" title="${escHtml(item.name)}" data-size="${UI.display_size ? item['size'] : ''}">${escHtml(item.name)}</a>
  <span class="gdi-row-size">${UI.display_size ? item['size'] : ''}</span>
  <span class="gdi-row-date">${UI.display_time ? item['modifiedTime'] : ''}</span>
  <span class="gdi-row-acts">
    ${UI.allow_selecting_files ? `<button class="gdi-act-btn" onclick="copyShareUrl(this.closest('.gdi-row').querySelector('.gdi-row-name').href)" title="Copy link" aria-label="Copy link"><i class="bi bi-link-45deg"></i></button>` : ''}
    ${gdocType ? exportLinks : (UI.display_download ? `<a class="gdi-act-btn" href="${link}" title="Download" aria-label="Download"><i class="bi bi-download"></i></a>` : '')}
  </span>
</div>`;
        }
    }

    if (is_file && UI.allow_selecting_files) {
        document.getElementById('select_items').style.display = 'flex';
    }

    $list.html(($list.data('curPageIndex') == '0' ? '' : $list.html()) + html);
    paintGallery();
    _folderFilterBound = false;
    initFolderFilter();
    initColumnSort();

    if (is_lastpage_loaded) {
        const total_size  = formatFileSize(totalsize) || '0 Bytes';
        const total_items = $list.find('.countitems').length;
        const total_files = $list.find('.size_items').length;
        const itemText = total_items === 0 ? 'Empty folder' : `${total_items} item${total_items === 1 ? '' : 's'}`;
        const sizeText = total_files > 0 ? ` &middot; ${total_files} file${total_files === 1 ? '' : 's'}, ${total_size}` : '';
        $('#count').addClass('show').html(itemText + sizeText);
    }
}

// ============================================================================
// FALLBACK LIST (same design)
// ============================================================================
function append_files_to_fallback_list(path, files) {
    try {
        const $list = $('#list');
        const is_lastpage_loaded = null === $list.data('nextPageToken');

        let html = '';
        let totalsize = 0;
        let is_file = false;

        for (const i in files) {
            const item = files[i];
            const p = '/fallback?id=' + encodeURIComponent(item.id);
            item['modifiedTime'] = utc2delhi(item['modifiedTime']);

            if (item['mimeType'] == 'application/vnd.google-apps.folder') {
                html += `<a href="${p}" class="gdi-row countitems" data-name="${escHtml(item.name.toLowerCase())}" data-date="${item['modifiedTime'] || ''}">
  <span class="gdi-row-icon"><i class="bi bi-folder-fill gdi-icon-folder"></i></span>
  <span class="gdi-row-name">${escHtml(item.name)}</span>
  <span class="gdi-row-size"></span>
  <span class="gdi-row-date">${UI.display_time ? item['modifiedTime'] : ''}</span>
  <span class="gdi-row-acts"></span>
</a>`;
            } else {
                const rawSize = Number(item.size);
                totalsize += rawSize;
                item['size'] = formatFileSize(item['size']);
                is_file = true;
                const ext = item.fileExtension;
                const link = UI.second_domain_for_dl ? UI.downloaddomain + item.link : window.location.origin + item.link;
                const pn = p + '&a=view';

                if (is_lastpage_loaded && item.name == 'README.md' && UI.render_readme_md) {
                    get_file(p, item, function(data) {
                        markdown('#readme_md', data);
                        $('img').addClass('img-fluid');
                    });
                }
                if (item.name == 'HEAD.md' && UI.render_head_md) {
                    get_file(p, item, function(data) {
                        markdown('#head_md', data);
                        $('img').addClass('img-fluid');
                    });
                }

                html += `<div class="gdi-row countitems size_items" data-name="${escHtml(item.name.toLowerCase())}" data-bytes="${rawSize}" data-date="${item['modifiedTime'] || ''}">
  ${UI.allow_selecting_files ? `<input class="gdi-row-check" type="checkbox" aria-label="Select" value="${link}">` : ''}
  <span class="gdi-row-icon"${pictureAttrs(item)}>${getFileIcon(ext)}</span>
  <a class="gdi-row-name" href="${pn}" title="${escHtml(item.name)}" data-size="${UI.display_size ? item['size'] : ''}">${escHtml(item.name)}</a>
  <span class="gdi-row-size">${UI.display_size ? item['size'] : ''}</span>
  <span class="gdi-row-date">${UI.display_time ? item['modifiedTime'] : ''}</span>
  <span class="gdi-row-acts">
    ${UI.allow_selecting_files ? `<button class="gdi-act-btn" onclick="copyShareUrl(this.closest('.gdi-row').querySelector('.gdi-row-name').href)" title="Copy link" aria-label="Copy link"><i class="bi bi-link-45deg"></i></button>` : ''}
    ${UI.display_download ? `<a class="gdi-act-btn" href="${link}" title="Download" aria-label="Download"><i class="bi bi-download"></i></a>` : ''}
  </span>
</div>`;
            }
        }

        if (is_file && UI.allow_selecting_files) {
            document.getElementById('select_items').style.display = 'flex';
        }

        $list.html(($list.data('curPageIndex') == '0' ? '' : $list.html()) + html);

        if (is_lastpage_loaded) {
            const total_size  = formatFileSize(totalsize) || '0 Bytes';
            const total_items = $list.find('.countitems').length;
            const total_files = $list.find('.size_items').length;
            const itemText = total_items === 0 ? 'Empty folder' : `${total_items} item${total_items === 1 ? '' : 's'}`;
            const sizeText = total_files > 0 ? ` &middot; ${total_files} file${total_files === 1 ? '' : 's'}, ${total_size}` : '';
            $('#count').addClass('show').html(itemText + sizeText);
        }
    } catch (e) { console.error(e); }
}

// ============================================================================
// SEARCH RESULTS
// ============================================================================
// The choices of the results page live in its address, so Back and sharing keep them
const SEARCH_CHOICES = {
    type: [['', 'All'], ['folder', 'Folders'], ['video', 'Videos'], ['audio', 'Audio'], ['image', 'Images'], ['pdf', 'PDF'], ['document', 'Documents'], ['sheet', 'Spreadsheets'], ['slides', 'Slides'], ['archive', 'Archives']],
    time: [['', 'Any time'], ['day', 'Past day'], ['week', 'Past week'], ['month', 'Past month'], ['year', 'Past year']],
    sort: [['', 'Name'], ['new', 'Newest first'], ['old', 'Oldest first'], ['big', 'Largest first']]
};

function searchFilters() {
    const at = new URLSearchParams(window.location.search);
    return { type: at.get('type') || '', time: at.get('time') || '', sort: at.get('sort') || '', inside: at.get('inside') === '1' };
}

function searchAddress(change) {
    const at = new URLSearchParams(window.location.search);
    Object.entries(change).forEach(([key, value]) => value ? at.set(key, value) : at.delete(key));
    return window.location.pathname + '?' + at;
}

function searchFilterBar() {
    const now = searchFilters();
    const chips = SEARCH_CHOICES.type.map(([value, label]) =>
        `<a class="gdi-filter-chip${now.type === value ? ' is-on' : ''}" href="${escHtml(searchAddress({ type: value }))}"${now.type === value ? ' aria-current="true"' : ''}>${label}</a>`).join('');
    const choice = (key, label) => `<label>${label}<select class="gdi-field-input" data-filter="${key}"${key === 'sort' && now.inside ? ' disabled title="Google sorts by relevance when searching inside files"' : ''}>${SEARCH_CHOICES[key].map(([value, text]) =>
        `<option value="${value}"${now[key] === value ? ' selected' : ''}>${text}</option>`).join('')}</select></label>`;
    return `<div class="gdi-filters">
  <nav class="gdi-filter-chips" aria-label="File type">${chips}</nav>
  <div class="gdi-filters-more">${choice('time', 'Modified')}${choice('sort', 'Sort by')}
    <label class="gdi-filters-inside"><input type="checkbox" data-filter="inside"${now.inside ? ' checked' : ''}> Search inside files too</label>
  </div>
</div>`;
}

function render_search_result_list() {
    // the "Recently added" page is the same list, newest upload first, without a search
    const recent = !!window.MODEL.is_recent_page;
    const q = window.MODEL.q || '';
    const content = `
<div class="gdi-wrap">
  <div id="update"></div>
  <div class="gdi-search-header">
    ${recent ? 'Recently added' : `Search results for <span class="gdi-search-query">"${escHtml(q)}"</span>`}
  </div>
  ${recent ? '' : searchFilterBar()}
  <div class="gdi-panel">
    <div id="select_items" class="gdi-select-bar" style="display:none;">
      <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
        <input type="checkbox" id="select-all-checkboxes"> Select all
      </label>
      <button id="handle-multiple-items-copy" class="gdi-btn gdi-btn-ghost">
        <i class="bi bi-clipboard"></i> Copy selected
      </button>
    </div>
    <div id="list"></div>
    <div id="count" class="gdi-count-bar"></div>
  </div>
  <div id="readme_md" style="display:none;"></div>
</div>`;
    $('#content').html(content);
    $('.gdi-filters').on('change', '[data-filter]', function() {
        const value = this.type === 'checkbox' ? (this.checked ? '1' : '') : this.value;
        const url = searchAddress({ [this.dataset.filter]: value });
        if (window.gdiGo) window.gdiGo(url); else window.location.assign(url);
    });
    $('#list').html(`<div class="gdi-spinner-wrap gdi-with-rows" id="spinner"><div class="gdi-spinner"></div><div class="gdi-skeleton" aria-hidden="true">${'<i></i>'.repeat(5)}</div></div>`);

    function searchSuccessCallback(res, prevReqParams) {
        $('#list').data('nextPageToken', res['nextPageToken']).data('curPageIndex', res['curPageIndex']);
        $('#spinner').remove();

        if (res['nextPageToken'] === null) {
            $(window).off('scroll');
            window.scroll_status.event_bound = false;
            window.scroll_status.loading_lock = false;
            append_search_result_to_list(res['data']['files']);
        } else {
            append_search_result_to_list(res['data']['files']);
            if (window.scroll_status.event_bound !== true) {
                $(window).on('scroll', function() {
                    if ($(this).scrollTop() + $(this).height() > getDocumentHeight() - (Os.isMobile ? 130 : 80)) {
                        if (window.scroll_status.loading_lock === true) return;
                        window.scroll_status.loading_lock = true;
                        $(`<div id="spinner" class="gdi-spinner-wrap"><div class="gdi-spinner"></div></div>`).insertBefore('#count');
                        const $list = $('#list');
                        requestSearch({
                            q,
                            page_token: $list.data('nextPageToken'),
                            page_index: $list.data('curPageIndex') + 1
                        }, searchSuccessCallback);
                    }
                });
                window.scroll_status.event_bound = true;
            }
        }
        if (window.scroll_status.loading_lock === true) window.scroll_status.loading_lock = false;
    }

    requestSearch({ q }, searchSuccessCallback);

    const copyBtn = document.getElementById('handle-multiple-items-copy');
    if (copyBtn) {
        copyBtn.addEventListener('click', () => {
            const checked = document.querySelectorAll('input.gdi-row-check:checked');
            if (!checked.length) { alert('No items selected!'); return; }
            const data = Array.from(checked).map(c => c.value).join('\n');
            navigator.clipboard.writeText(data).catch(() => {
                const ta = document.createElement('textarea');
                ta.value = data;
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
            });
            showToast(`${checked.length} link${checked.length > 1 ? 's' : ''} copied`);
        });
    }
}

function append_search_result_to_list(files) {
    try {
        const $list = $('#list');
        const is_lastpage_loaded = null === $list.data('nextPageToken');

        let html = '';
        let totalsize = 0;
        let is_file = false;

        for (const i in files) {
            const item = files[i];
            if (item['size'] == undefined) item['size'] = '';
            item['modifiedTime'] = utc2delhi((window.MODEL.is_recent_page && item['createdTime']) || item['modifiedTime']);

            const itemRootIdx = (typeof item['rootIdx'] === 'number') ? item['rootIdx'] : -1;
            if (item['mimeType'] == 'application/vnd.google-apps.folder') {
                html += `<a style="cursor:pointer;" onclick="onSearchResultItemClick('${escHtml(item['id'])}', false, ${itemRootIdx})" data-bs-toggle="modal" data-bs-target="#SearchModel"
  class="gdi-row countitems" data-name="${escHtml(item.name.toLowerCase())}" data-date="${item['modifiedTime'] || ''}">
  <span class="gdi-row-icon"><i class="bi bi-folder-fill gdi-icon-folder"></i></span>
  <span class="gdi-row-name">${escHtml(item.name)}</span>
  <span class="gdi-row-size"></span>
  <span class="gdi-row-date">${UI.display_time ? item['modifiedTime'] : ''}</span>
  <span class="gdi-row-acts"></span>
</a>`;
            } else {
                is_file = true;
                const rawSize = Number(item.size);
                totalsize += rawSize;
                item['size'] = formatFileSize(item['size']);
                const ext = item.fileExtension;
                const link = UI.second_domain_for_dl ? UI.downloaddomain + item.link : window.location.origin + item.link;

                html += `<div class="gdi-row countitems size_items" data-name="${escHtml(item.name.toLowerCase())}" data-bytes="${rawSize}" data-date="${item['modifiedTime'] || ''}">
  ${UI.allow_selecting_files ? `<input class="gdi-row-check" type="checkbox" aria-label="Select" value="${link}">` : ''}
  <span class="gdi-row-icon"${pictureAttrs(item)}>${getFileIcon(ext)}</span>
  <span class="gdi-row-name" onclick="onSearchResultItemClick('${escHtml(item['id'])}', true, ${itemRootIdx})" data-bs-toggle="modal" data-bs-target="#SearchModel" style="cursor:pointer;" data-size="${UI.display_size ? item['size'] : ''}">${escHtml(item.name)}</span>
  <span class="gdi-row-size">${UI.display_size ? item['size'] : ''}</span>
  <span class="gdi-row-date">${UI.display_time ? item['modifiedTime'] : ''}</span>
  <span class="gdi-row-acts">
    ${UI.display_download ? `<a class="gdi-act-btn" href="${link}" title="Download" aria-label="Download"><i class="bi bi-download"></i></a>` : ''}
  </span>
</div>`;
            }
        }

        if (is_file && UI.allow_selecting_files) {
            document.getElementById('select_items').style.display = 'flex';
        }

        $list.html(($list.data('curPageIndex') == '0' ? '' : $list.html()) + html);

        if (is_lastpage_loaded) {
            const total_size  = formatFileSize(totalsize) || '0 Bytes';
            const total_items = $list.find('.countitems').length;
            const total_files = $list.find('.size_items').length;
            if (total_items === 0) {
                $('#count').addClass('show').html('No results found');
            } else {
                const itemText = `${total_items} result${total_items === 1 ? '' : 's'}`;
                const sizeText = total_files > 0 ? ` &middot; ${total_size}` : '';
                $('#count').addClass('show').html(itemText + sizeText);
            }
        }
    } catch (e) { console.error(e); }
}

// ============================================================================
// SEARCH RESULT CLICK → PATH RESOLUTION
// ============================================================================
// rootIdx values from worker:
//  >= 0  driveId matches roots[rootIdx] — call that drive's id2path directly
//  -1    My Drive file (no driveId) — call drive 0's id2path to walk folder-root chain
//  -2    in a shared drive that is NOT in roots — skip id2path, go straight to fallback
function onSearchResultItemClick(file_id, can_preview, rootIdx) {
    const fallbackUrl = `/fallback?id=${encodeURIComponent(file_id)}${can_preview ? '&a=view' : ''}`;

    function goFallback() {
        const modalEl = document.getElementById('SearchModel');
        const bsModal = modalEl && window.bootstrap?.Modal?.getInstance(modalEl);
        if (bsModal) bsModal.hide();
        window.location.href = fallbackUrl;
    }

    // rootIdx -2: file is in a shared drive not in roots — no point calling id2path
    if (rootIdx === -2) { goFallback(); return; }

    $('#SearchModelLabel').html('Loading…');
    $('#modal-body-space').html(`<div class="gdi-spinner-wrap"><div class="gdi-spinner"></div></div>`);

    // rootIdx >= 0: use that specific drive; -1: drive 0 walks parent chain for folder roots
    const primaryDrive = rootIdx >= 0 ? rootIdx : 0;

    async function tryResolve() {
        try {
            const r = await fetch(`/${primaryDrive}:id2path`, {
                method: 'POST',
                body: JSON.stringify({ id: file_id }),
                headers: { 'Content-Type': 'application/json' }
            });
            if (r.ok) {
                const obj = await r.json();
                if (obj.path) {
                    const href = obj.path.replace(/#/g, '%23').replace(/\?/g, '%3F');
                    $('#SearchModelLabel').html('Open file');
                    $('#modal-body-space').html(`
                      <a class="gdi-btn gdi-btn-primary me-2" href="${href}${can_preview ? '?a=view' : ''}">Open</a>
                      <a class="gdi-btn gdi-btn-ghost" href="${href}${can_preview ? '?a=view' : ''}" target="_blank">Open in new tab</a>`);
                    return;
                }
            }
        } catch (_) {}

        // Parent chain found no configured root — navigate directly to fallback
        goFallback();
    }

    tryResolve();
}

// ============================================================================
// GET FILE CONTENT (for README/HEAD)
// ============================================================================
function get_file(path, file, callback) {
    const key = 'file_path_' + path + file['modifiedTime'];
    const data = localStorage.getItem(key);
    if (data != undefined) return callback(data);
    $.get(path, function(d) {
        localStorage.setItem(key, d);
        callback(d);
    });
}

// ============================================================================
// FALLBACK FILE VIEW
// ============================================================================
async function fallback(id, type) {
    if (type) {
        const cookie_folder_id = await getCookie('root_id') || '';
        $('#content').html(`<div class="gdi-wrap"><div class="gdi-spinner-wrap" style="height:150px;" id="spinner"><div class="gdi-spinner"></div></div></div>`);
        fetch('/0:fallback', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id }),
        })
        .then(r => { if (!r.ok) throw new Error('Request failed'); return r.json(); })
        .then(obj => dispatchFileView(obj, cookie_folder_id))
        .catch(err => { $('#content').html(renderErrorCard(err)); });
    } else {
        return list(id, true);
    }
}

// ============================================================================
// FILE VIEW (?a=view)
// ============================================================================
async function file(path) {
    const cookie_folder_id = await getCookie('root_id') || '';
    $('#content').html(`<div class="gdi-wrap"><div class="gdi-spinner-wrap" style="height:150px;" id="spinner"><div class="gdi-spinner"></div></div></div>`);
    fetch('', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path }),
    })
    .then(r => { if (!r.ok) throw new Error('Request failed'); return r.json(); })
    .then(obj => dispatchFileView(obj, cookie_folder_id))
    .catch(err => { $('#content').html(renderErrorCard(err)); });
}

function dispatchFileView(obj, cookie_folder_id) {
    showFileView(obj, cookie_folder_id);
    addDetailsPanel(obj);
    addShortLinkButton(obj);
}

// with short links switched on, a button beside Download makes one
function addShortLinkButton(obj) {
    const actions = document.querySelector('#content .gdi-viewer-footer .gdi-dl-actions');
    if (!UI.short_links || !actions || !obj.id) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gdi-btn gdi-btn-ghost gdi-short';
    button.innerHTML = '<i class="bi bi-link-45deg" aria-hidden="true"></i> Short link';
    actions.insertBefore(button, actions.querySelector('.gdi-share'));
    button.addEventListener('click', () => {
        button.disabled = true;
        fetch('/0:shorten', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: obj.id }),
        })
        .then(r => { if (!r.ok) throw new Error('Request failed'); return r.json(); })
        .then(res => {
            const short = window.location.origin + res.url;
            // from now on the address shown, copied and shared is the short one
            const shown = document.getElementById('dlurl');
            if (shown) {
                shown.textContent = shown.title = short;
                shown.parentElement.querySelector('button').onclick = () => copyShareUrl(short);
            }
            const share = actions.querySelector('.gdi-share');
            if (share) share.outerHTML = shareButton(short, obj.name, obj.size ? formatFileSize(obj.size) : '');
            copyText(short, 'Short link copied!');
        })
        .catch(() => showToast('The short link could not be made'))
        .finally(() => { button.disabled = false; });
    });
}

function showFileView(obj, cookie_folder_id) {
    const mimeType = obj.mimeType;
    const ext = obj.fileExtension;
    if (mimeType === 'application/vnd.google-apps.folder') {
        window.location.href = window.location.pathname + '/';
        return;
    }
    if (!ext && !mimeType) return;
    const name         = obj.name;
    const encoded_name = encodeURIComponent(name);
    const size         = formatFileSize(obj.size);
    const url          = UI.second_domain_for_dl ? UI.downloaddomain + obj.link : window.location.origin + obj.link;
    const file_id      = obj.id;

    if (mimeType && GDOC_TYPES[mimeType]) {
        file_workspace(name, size, mimeType, url);
    } else if (FILE_TYPES.video.includes(ext) || (mimeType && mimeType.includes('video'))) {
        const poster = obj.thumbnailLink ? obj.thumbnailLink.replace('s220', 's0') : UI.poster;
        file_video(name, encoded_name, size, poster, url, mimeType, file_id, cookie_folder_id);
    } else if (FILE_TYPES.audio.includes(ext) || (mimeType && mimeType.includes('audio'))) {
        file_audio(name, encoded_name, size, url, file_id, cookie_folder_id);
    } else if (FILE_TYPES.image.includes(ext) || (mimeType && mimeType.includes('image'))) {
        file_image(name, encoded_name, size, url, obj.size, obj.thumbnailLink ? withQuery(url, 'thumb=1') : '');
    } else if (ext === 'pdf' || (mimeType && mimeType.includes('pdf'))) {
        file_pdf(name, encoded_name, size, url, file_id, cookie_folder_id);
    } else if (isFileType(ext, 'code') || isFileType(ext, 'text') || (mimeType && mimeType.startsWith('text/'))) {
        file_text(name, encoded_name, size, obj.size, url, ext);
    } else if (isFileType(ext, 'sheet')) {
        file_sheet(name, encoded_name, size, obj.size, url);
    } else if ((ext || '').toLowerCase() === 'pptx') {
        file_pptx(name, encoded_name, size, obj.size, url);
    } else if ((ext || '').toLowerCase() === 'docx') {
        file_docx(name, encoded_name, size, obj.size, url);
    } else {
        file_others(name, encoded_name, size, url, file_id, cookie_folder_id);
    }
}

// ============================================================================
// FILE DETAILS: closed until asked for, and only then fetched
// ============================================================================
function addDetailsPanel(obj) {
    const card = document.querySelector('#content .gdi-viewer-card');
    if (!UI.file_details || !card || !obj.id || obj.mimeType === 'application/vnd.google-apps.folder') return;
    const panel = document.createElement('details');
    panel.className = 'gdi-details';
    panel.innerHTML = `<summary><i class="bi bi-info-circle" aria-hidden="true"></i><span>Details</span><i class="bi bi-chevron-down gdi-details-arrow" aria-hidden="true"></i></summary>
      <div class="gdi-details-body" aria-live="polite"></div>`;
    card.insertBefore(panel, card.querySelector(':scope > .gdi-viewer-footer'));
    const body = panel.querySelector('.gdi-details-body');
    let asked = false;
    panel.addEventListener('toggle', () => {
        if (!panel.open || asked) return;
        asked = true;
        body.innerHTML = '<div class="gdi-spinner-wrap"><div class="gdi-spinner"></div></div>';
        fetch('/0:details', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: obj.id }),
        })
        .then(r => { if (!r.ok) throw new Error('Request failed'); return r.json(); })
        .then(info => { body.innerHTML = detailRows(info); })
        .catch(() => {
            asked = false; // closing and opening tries again
            body.innerHTML = '<p class="gdi-details-note">The details could not be loaded.</p>';
        });
    });
    body.addEventListener('click', event => {
        const button = event.target.closest('[data-copy]');
        if (button) copyText(button.dataset.copy, 'Copied!');
    });
}

function detailRows(info) {
    const image = info.imageMediaMetadata || {};
    const video = info.videoMediaMetadata || {};
    const turned = image.rotation % 2 === 1;
    const width = video.width || (turned ? image.height : image.width);
    const height = video.height || (turned ? image.width : image.height);
    const seconds = Math.round(Number(video.durationMillis || 0) / 1000);
    const two = n => String(n).padStart(2, '0');
    const duration = seconds ? (seconds >= 3600 ? `${Math.floor(seconds / 3600)}:${two(Math.floor(seconds / 60) % 60)}` : Math.floor(seconds / 60)) + `:${two(seconds % 60)}` : '';
    const exposure = image.exposureTime ? (image.exposureTime < 1 ? `1/${Math.round(1 / image.exposureTime)} s` : `${image.exposureTime} s`) : '';
    const camera = [image.cameraMake, image.cameraModel].filter(Boolean).join(' ');
    // 27 Dec 2026, 1:17 pm
    const when = iso => iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }) : '';
    const rows = [
        ['Type', info.mimeType],
        ['Size', info.size ? `${formatFileSize(info.size)} (${Number(info.size).toLocaleString('en-GB')} bytes)` : ''],
        ['Created', when(info.createdTime)],
        ['Modified', when(info.modifiedTime)],
        ['Dimensions', width && height ? `${width} × ${height} pixels` : ''],
        ['Duration', duration],
        ['Taken', /^\d{4}:\d\d:\d\d /.test(image.time) ? when(image.time.replace(/^(\d+):(\d+):(\d+) /, '$1-$2-$3T')) : image.time],
        ['Camera', camera],
        ['Lens', image.lens],
        ['Exposure', [exposure, image.aperture ? `f/${+image.aperture.toFixed(1)}` : '', image.isoSpeed ? `ISO ${image.isoSpeed}` : '', image.focalLength ? `${+image.focalLength.toFixed(1)} mm` : ''].filter(Boolean).join(' · ')],
        ['Description', info.description],
    ].filter(row => row[1]).map(([label, value]) => `<dt>${label}</dt><dd>${escHtml(String(value))}</dd>`);
    [['MD5', info.md5Checksum], ['SHA-1', info.sha1Checksum], ['SHA-256', info.sha256Checksum]].forEach(([label, value]) => {
        if (value) rows.push(`<dt>${label}</dt><dd class="gdi-hash"><code>${escHtml(value)}</code><button type="button" class="gdi-btn gdi-btn-ghost gdi-btn-icon" data-copy="${escHtml(value)}" title="Copy ${label}" aria-label="Copy ${label}"><i class="bi bi-clipboard"></i></button></dd>`);
    });
    return `<dl>${rows.join('')}</dl>`;
}

// ============================================================================
// SHARED UI HELPERS
// ============================================================================
function renderErrorCard(error) {
    return `<div class="gdi-wrap">
  <div class="gdi-viewer">
    <div class="gdi-viewer-card">
      <div class="gdi-file-header">
        <span class="gdi-file-header-icon"><i class="bi bi-exclamation-triangle-fill" style="color:#dc2626;"></i></span>
        <div class="gdi-file-header-info">
          <div class="gdi-file-header-name">Unable to load file</div>
          <div class="gdi-file-header-meta">${escHtml(String(error))}</div>
        </div>
      </div>
      <div class="gdi-viewer-footer">
        <a href="/" class="gdi-btn gdi-btn-primary"><i class="bi bi-house"></i> Home</a>
        <a href="javascript:history.back()" class="gdi-btn gdi-btn-ghost ms-2"><i class="bi bi-arrow-left"></i> Back</a>
      </div>
    </div>
  </div>
</div>`;
}

// Share on WhatsApp: the name, the size, an empty line and the link
function shareButton(url, name, size) {
    const text = [name, size].filter(Boolean).join('\n') + '\n\n' + url;
    return `<a class="gdi-btn gdi-btn-ghost gdi-btn-icon gdi-share" href="https://wa.me/?text=${encodeURIComponent(text)}" target="_blank" rel="noopener noreferrer" title="Share on WhatsApp" aria-label="Share on WhatsApp"><i class="bi bi-share"></i></a>`;
}

/**
 * Render the download URL bar + download/open-in-app buttons.
 */
function renderDownloadButtons(url, encoded_name, opts = {}) {
    const url_base64 = btoa(url);
    const mediaItems = opts.showMedia ? `
      <li><a class="dropdown-item" href="iina://weblink?url=${url}"><i class="bi bi-play-circle me-2"></i>IINA</a></li>
      <li><a class="dropdown-item" href="potplayer://${url}"><i class="bi bi-play-circle me-2"></i>PotPlayer</a></li>
      <li><a class="dropdown-item" href="vlc://${url}"><i class="bi bi-play-circle me-2"></i>VLC Mobile</a></li>
      <li><a class="dropdown-item" href="${url}"><i class="bi bi-play-circle me-2"></i>VLC Desktop</a></li>
      <li><a class="dropdown-item" href="nplayer-${url}"><i class="bi bi-play-circle me-2"></i>nPlayer</a></li>
      <li><a class="dropdown-item" href="intent://${url}#Intent;type=video/any;package=is.xyz.mpv;scheme=https;end;"><i class="bi bi-play-circle me-2"></i>mpv Android</a></li>
      <li><a class="dropdown-item" href="mpv://${url_base64}"><i class="bi bi-play-circle me-2"></i>mpv x64</a></li>
      <li><a class="dropdown-item" href="intent:${url}#Intent;package=com.mxtech.videoplayer.ad;S.title=${encoded_name};end"><i class="bi bi-play-circle me-2"></i>MX Player (Free)</a></li>
      <li><a class="dropdown-item" href="intent:${url}#Intent;package=com.mxtech.videoplayer.pro;S.title=${encoded_name};end"><i class="bi bi-play-circle me-2"></i>MX Player (Pro)</a></li>
      <li><hr class="dropdown-divider"></li>` : '';

    return `<div class="gdi-dl-wrap">
  <div class="gdi-dl-url-row">
    <span class="gdi-dl-url-text" id="dlurl" title="${escHtml(url)}">${escHtml(url)}</span>
    <button class="gdi-btn gdi-btn-ghost gdi-btn-icon" type="button" onclick="copyShareUrl(${escHtml(JSON.stringify(url))})" title="Copy URL" aria-label="Copy URL"><i class="bi bi-clipboard"></i></button>
  </div>
  <div class="gdi-dl-actions">
    <a href="${url}" class="gdi-btn gdi-btn-primary"><i class="bi bi-download"></i> Download</a>
    ${shareButton(url, decodeURIComponent(encoded_name), opts.size)}
    <div class="dropdown">
      <button type="button" class="gdi-btn gdi-btn-ghost gdi-btn-icon dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" title="More options" aria-label="More options"><i class="bi bi-three-dots-vertical"></i></button>
      <ul class="dropdown-menu">
        ${mediaItems}
        <li><a class="dropdown-item" href="intent:${url}#Intent;component=idm.internet.download.manager/idm.internet.download.manager.Downloader;S.title=${encoded_name};end"><i class="bi bi-cloud-download me-2"></i>1DM Free</a></li>
        <li><a class="dropdown-item" href="intent:${url}#Intent;component=idm.internet.download.manager.adm.lite/idm.internet.download.manager.Downloader;S.title=${encoded_name};end"><i class="bi bi-cloud-download me-2"></i>1DM Lite</a></li>
        <li><a class="dropdown-item" href="intent:${url}#Intent;component=idm.internet.download.manager.plus/idm.internet.download.manager.Downloader;S.title=${encoded_name};end"><i class="bi bi-cloud-download me-2"></i>1DM+ Plus</a></li>
      </ul>
    </div>
  </div>
</div>`;
}

// ============================================================================
// COPY + TOAST
// ============================================================================
function copyText(text, done) {
    navigator.clipboard.writeText(text)
        .then(() => showToast(done))
        .catch(() => {
            const ta = document.createElement('textarea');
            ta.value = text;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            showToast(done);
        });
}

function copyShareUrl(url) {
    copyText(url, 'Link copied!');
}

function showToast(message) {
    let container = document.getElementById('gdi-toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'gdi-toast-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'gdi-toast';
    toast.innerHTML = `<i class="bi bi-check-circle-fill"></i> ${message}`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('gdi-toast-out');
        setTimeout(() => toast.remove(), 200);
    }, 2400);
}

// ============================================================================
// FILE VIEWER — viewer card helper
// ============================================================================
function _viewerBreadcrumb() {
    return generateBreadcrumb(window.location.pathname);
}

function _viewerCard(iconHtml, name, size, bodyHtml, footerHtml) {
    return `<div class="gdi-wrap">
  <div class="gdi-viewer">
    <div class="gdi-breadcrumb-wrap">
      <ol class="gdi-bc">${_viewerBreadcrumb()}</ol>
    </div>
    <div class="gdi-viewer-card">
      <div class="gdi-file-header">
        <span class="gdi-file-header-icon">${iconHtml}</span>
        <div class="gdi-file-header-info">
          <div class="gdi-file-header-name">${escHtml(name)}</div>
          <div class="gdi-file-header-meta">${escHtml(size)}</div>
        </div>
      </div>
      <div class="gdi-viewer-body">${bodyHtml}</div>
      ${footerHtml ? `<div class="gdi-viewer-footer">${footerHtml}</div>` : ''}
    </div>
  </div>
</div>`;
}

// ============================================================================
// FILE VIEWER — Generic
// ============================================================================
function file_others(name, encoded_name, size, url, file_id, cookie_folder_id) {
    const icon = getFileIcon(name.split('.').pop());
    $('#content').html(_viewerCard(
        icon, name, size,
        `<p class="mb-3" style="color:var(--gdi-text-muted);font-size:13px;">No preview available for this file type.</p>`,
        renderDownloadButtons(url, encoded_name, { size })
    ));
}

// ============================================================================
// FILE VIEWER — Google Workspace (Docs / Sheets / Slides)
// ============================================================================
function file_workspace(name, size, mimeType, baseLink) {
    const gdoc = GDOC_TYPES[mimeType];
    const icon = gdoc ? gdoc.icon : '<i class="bi bi-file-earmark-text"></i>';
    const typeName = gdoc ? gdoc.name : 'Workspace File';
    const formats = gdoc ? gdoc.formats : [];

    const btns = formats.map(f =>
        `<a class="gdi-btn gdi-btn-ghost" href="${withQuery(baseLink, 'fmt=' + f.ext)}" download="${escHtml(name)}.${f.ext}"><i class="bi bi-download"></i> ${f.label}</a>`
    ).join('');
    const footer = `<div class="gdi-dl-actions gdi-export">${btns}${shareButton(baseLink, name, '')}</div>`;

    // Sheets are shown as a table, everything that can become a PDF in the PDF viewer
    if (mimeType === 'application/vnd.google-apps.spreadsheet') return file_sheet(name, encodeURIComponent(name), size, 0, withQuery(baseLink, 'fmt=xlsx'), footer);
    if (formats.some(f => f.ext === 'pdf')) return file_pdf(name, encodeURIComponent(name), size, withQuery(baseLink, 'fmt=pdf'), '', '', footer);

    const bodyHtml = `<p style="color:var(--gdi-text-muted);font-size:13px;margin-bottom:12px;">This is a <strong>${escHtml(typeName)}</strong>. It cannot be shown here: choose a format to download.</p>`;
    $('#content').html(_viewerCard(icon, name, size, bodyHtml, footer));
}

// ============================================================================
// FILE VIEWER — shared parts
// ============================================================================
// the browser check's pass ran out while the page was open: loading again checks again
const plainFetch = window.fetch.bind(window);
window.fetch = async (...args) => {
    const response = await plainFetch(...args);
    if (response.status === 403 && response.headers.get('X-GDI-Check')) window.location.reload();
    return response;
};

function loadScript(src, integrity) {
    window._gdiScripts = window._gdiScripts || {};
    if (!window._gdiScripts[src]) {
        window._gdiScripts[src] = new Promise((done, failed) => {
            const s = document.createElement('script');
            s.src = src;
            if (integrity) { s.integrity = integrity; s.crossOrigin = 'anonymous'; }
            s.onload = done;
            s.onerror = () => { delete window._gdiScripts[src]; failed(new Error('The viewer could not be loaded')); };
            document.head.appendChild(s);
        });
    }
    return window._gdiScripts[src];
}

// What shows while something is on its way: what it is, and how far it has come
function loadingHtml(label, bytes) {
    const size = Number(bytes) > 0 ? formatFileSize(bytes) : '';
    return `<div class="gdi-loading" role="status"><div class="gdi-spinner"></div><p>${escHtml(label)}</p>`
        + `<div class="gdi-progress is-unknown" aria-hidden="true"><i></i></div><small>${size}</small></div>`;
}

function showProgress(root, loaded, total) {
    const bar = root && root.querySelector('.gdi-progress');
    if (!bar) return;
    const part = total ? Math.min(1, loaded / total) : 0;
    bar.classList.toggle('is-unknown', !total);
    bar.firstElementChild.style.width = total ? part * 100 + '%' : '';
    bar.nextElementSibling.textContent = total ? `${formatFileSize(loaded)} of ${formatFileSize(total)} · ${Math.floor(part * 100)}%` : formatFileSize(loaded);
}

// reads an answer piece by piece, so that how far it has come can be shown
async function readWithProgress(response, bytes, report) {
    const type = response.headers.get('content-type') || '';
    if (!response.body || !response.body.getReader) return response.blob();
    const total = Number(response.headers.get('content-length')) || Number(bytes) || 0;
    const reader = response.body.getReader();
    const parts = [];
    let loaded = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        loaded += value.length;
        report(loaded, total);
    }
    return new Blob(parts, { type });
}

// Photos already asked for, the latest few. A photo is read by the page itself to know how
// far it has come; when that is not allowed, or it is not a plain photo (an SVG must never
// become an address of this site), the picture tag loads it from its own address.
const pictureStore = new Map();
function loadPicture(src, bytes) {
    let entry = pictureStore.get(src);
    if (entry) return entry;
    entry = { loaded: 0, total: Number(bytes) || 0, listen: null };
    entry.ready = fetch(src).then(async r => {
        if (!r.ok || !/^image\/(jpeg|png|gif|webp|avif|bmp)/i.test(r.headers.get('content-type') || '')) {
            if (r.body) r.body.cancel();
            return src;
        }
        const blob = await readWithProgress(r, entry.total, (loaded, total) => {
            Object.assign(entry, { loaded, total });
            if (entry.listen) entry.listen(loaded, total);
        });
        return URL.createObjectURL(blob);
    }).catch(() => src);
    pictureStore.set(src, entry);
    if (pictureStore.size > 8) {
        const [oldest, old] = pictureStore.entries().next().value;
        pictureStore.delete(oldest);
        old.ready.then(address => { if (address !== oldest) URL.revokeObjectURL(address); });
    }
    return entry;
}

// puts a photo into an <img>, saying how far it is until it has arrived
function showPicture(img, src, bytes, loading, done, failed) {
    img.dataset.wanted = src;
    const entry = loadPicture(src, bytes);
    entry.listen = (loaded, total) => { if (img.dataset.wanted === src) showProgress(loading, loaded, total); };
    if (entry.loaded) showProgress(loading, entry.loaded, entry.total);
    entry.ready.then(address => {
        if (img.dataset.wanted !== src) return; // another photo was asked for meanwhile
        img.onload = done;
        img.onerror = () => {
            pictureStore.delete(src);
            if (img.getAttribute('src') !== src) img.src = src;
            else failed();
        };
        img.src = address;
    });
}

async function fetchFile(url, bytes, limitMb) {
    if (Number(bytes) > limitMb * 1048576) throw new Error(`Too large to show here (over ${limitMb} MB). Download it instead.`);
    const r = await fetch(url);
    if (!r.ok) throw new Error('The file could not be read');
    const box = document.querySelector('#content .gdi-view');
    const blob = await readWithProgress(r, bytes, (loaded, total) => showProgress(box, loaded, total));
    const label = box && box.querySelector('.gdi-loading p');
    if (label) label.textContent = 'Preparing the preview…';
    return new Response(blob);
}

function viewerError(box, err) {
    box.innerHTML = `<div class="gdi-view-note"><i class="bi bi-eye-slash"></i><p>${escHtml(err && err.message || 'This file could not be shown.')}</p></div>`;
}

function viewerSpinner(label) {
    return loadingHtml(label || 'Loading the file…');
}

// A page from the drive is shown with scripts, forms and links switched off, and nothing
// loaded from other sites
function safeFrame(box, html, title) {
    const frame = document.createElement('iframe');
    frame.className = 'gdi-safe-frame';
    frame.title = title;
    frame.setAttribute('sandbox', '');
    frame.setAttribute('referrerpolicy', 'no-referrer');
    frame.srcdoc = `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; media-src data:; font-src data:"><base target="_blank">` + html;
    box.innerHTML = '';
    box.appendChild(frame);
}

const DOC_STYLE = '<style>html{background:#fff;color:#1b2330}body{font:16px/1.65 system-ui,-apple-system,"Segoe UI",sans-serif;max-width:760px;margin:0 auto;padding:24px;overflow-wrap:anywhere}img{max-width:100%;height:auto}table{border-collapse:collapse;max-width:100%}td,th{border:1px solid #d4dbe6;padding:6px 10px;vertical-align:top}</style>';

function tableHtml(rows) {
    const shown = rows.slice(0, 1000);
    const width = Math.min(60, shown.reduce((n, r) => Math.max(n, r.length), 0));
    const cells = (r, tag) => Array.from({ length: width }, (_, i) => `<${tag}>${escHtml(String(r[i] ?? ''))}</${tag}>`).join('');
    if (!width) return '<div class="gdi-view-note"><p>This sheet is empty.</p></div>';
    return `<table class="gdi-table"><thead><tr><th class="gdi-table-num">#</th>${cells(shown[0], 'th')}</tr></thead><tbody>`
        + shown.slice(1).map((r, i) => `<tr><th class="gdi-table-num">${i + 2}</th>${cells(r, 'td')}</tr>`).join('')
        + `</tbody></table>${rows.length > shown.length ? '<p class="gdi-view-more">Only the first 1,000 rows are shown.</p>' : ''}`;
}

function parseCsv(text, sep) {
    const rows = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length && rows.length <= 1000; i++) {
        const c = text[i];
        if (quoted) {
            if (c !== '"') cell += c;
            else if (text[i + 1] === '"') { cell += '"'; i++; }
            else quoted = false;
        } else if (c === '"' && !cell) quoted = true;
        else if (c === sep) { row.push(cell); cell = ''; }
        else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
        else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
}

// Toolbar with a tab for each way of looking at the file
function viewerShell(tabs, extra) {
    return `<div class="gdi-view-bar">
  <div class="gdi-view-tabs">${tabs.map((t, i) => `<button type="button" class="gdi-view-tab${i ? '' : ' is-on'}" data-tab="${i}" aria-pressed="${!i}">${escHtml(t)}</button>`).join('')}</div>
  <div class="gdi-view-tools">${extra || ''}<button type="button" class="gdi-btn gdi-btn-ghost gdi-btn-icon" data-do="full" title="Full screen" aria-label="Full screen"><i class="bi bi-arrows-fullscreen"></i></button></div>
</div>
<div class="gdi-view" tabindex="0">${viewerSpinner()}</div>`;
}

function wireViewer(show, onTool) {
    const root = document.querySelector('.gdi-viewer-body');
    root.addEventListener('click', e => {
        const tab = e.target.closest('[data-tab]');
        if (tab) {
            root.querySelectorAll('[data-tab]').forEach(t => { t.classList.toggle('is-on', t === tab); t.setAttribute('aria-pressed', t === tab); });
            return show(Number(tab.dataset.tab));
        }
        const tool = e.target.closest('[data-do]');
        if (!tool) return;
        if (tool.dataset.do === 'full') {
            if (document.fullscreenElement) document.exitFullscreen();
            else if (root.requestFullscreen) root.requestFullscreen();
        } else if (onTool) onTool(tool.dataset.do, tool);
    });
    return root.querySelector('.gdi-view');
}

// ============================================================================
// FILE VIEWER — text, code, Markdown, tables and web pages
// ============================================================================
function file_text(name, encoded_name, size, bytes, url, ext) {
    const e = (ext || '').toLowerCase();
    const kind = e === 'html' || e === 'htm' ? 'html' : e === 'md' ? 'md' : e === 'csv' || e === 'tsv' ? 'csv' : 'text';
    const tabs = { html: ['Safe preview', 'Source'], md: ['Formatted', 'Source'], csv: ['Table', 'Source'], text: ['Text'] }[kind];
    const tools = '<button type="button" class="gdi-btn gdi-btn-ghost gdi-btn-icon" data-do="wrap" title="Wrap long lines" aria-label="Wrap long lines"><i class="bi bi-text-wrap"></i></button>'
        + '<button type="button" class="gdi-btn gdi-btn-ghost gdi-btn-icon" data-do="copy" title="Copy text" aria-label="Copy text"><i class="bi bi-clipboard"></i></button>';

    $('#content').html(_viewerCard(getFileIcon(e), name, size, viewerShell(tabs, tools), renderDownloadButtons(url, encoded_name, { size })));

    let text = '', wrap = false, tab = 0;
    const box = wireViewer(i => { tab = i; show(); }, what => {
        if (what === 'wrap') { wrap = !wrap; show(); }
        if (what === 'copy') copyText(text, 'Text copied!');
    });

    function source() {
        let body = text;
        if (e === 'json') { try { body = JSON.stringify(JSON.parse(text), null, 2); } catch (_) { /* shown as it is */ } }
        box.innerHTML = `<pre class="gdi-source${wrap ? ' is-wrap' : ''}"><code></code></pre>`;
        box.querySelector('code').textContent = body;
    }
    function show() {
        if (tab === 1 || kind === 'text') return source();
        if (kind === 'html') return safeFrame(box, text, 'Safe preview of ' + name);
        if (kind === 'csv') { box.innerHTML = tableHtml(parseCsv(text, e === 'tsv' ? '\t' : ',')); return; }
        box.innerHTML = '<div class="gdi-markdown gdi-view-doc"></div>';
        if (window.marked && window.DOMPurify) box.firstChild.innerHTML = DOMPurify.sanitize(marked.parse(text), { FORBID_TAGS: ['style', 'form', 'input', 'button'] });
        else box.firstChild.textContent = text;
    }

    fetchFile(url, bytes, 2).then(r => r.text()).then(t => { text = t; show(); }).catch(err => viewerError(box, err));
}

// ============================================================================
// FILE VIEWER — Word documents and spreadsheets (read in the browser)
// ============================================================================
function file_docx(name, encoded_name, size, bytes, url) {
    $('#content').html(_viewerCard('<i class="bi bi-file-earmark-word-fill gdi-icon-doc"></i>', name, size, viewerShell(['Document']), renderDownloadButtons(url, encoded_name, { size })));
    const box = wireViewer(() => {});
    Promise.all([
        fetchFile(url, bytes, 15).then(r => r.arrayBuffer()),
        loadScript('https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js', 'sha384-/cXAMbzovUIKbBERjPmR3SnPTh8siWr5lsvFYj1Uq4XP0yaJUZJmsh0YXyGv5P0y')
    ]).then(([data]) => window.mammoth.convertToHtml({ arrayBuffer: data }, { styleMap: ["p[style-name='Title'] => h1.title:fresh", "p[style-name='Subtitle'] => h2:fresh"] }))
        .then(res => safeFrame(box, DOC_STYLE + res.value, name))
        .catch(err => viewerError(box, err));
}

function file_sheet(name, encoded_name, size, bytes, url, footer) {
    $('#content').html(_viewerCard('<i class="bi bi-file-earmark-spreadsheet-fill gdi-icon-sheet"></i>', name, size, viewerShell([]), footer || renderDownloadButtons(url.split(/[?&]fmt=/)[0], encoded_name, { size })));
    let book = null;
    const sheet = i => { box.innerHTML = tableHtml(window.XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[i]], { header: 1, raw: false, defval: '' })); };
    const box = wireViewer(i => sheet(i));
    Promise.all([
        fetchFile(url, bytes, 10).then(r => r.arrayBuffer()),
        loadScript('https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js', 'sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT')
    ]).then(([data]) => {
        book = window.XLSX.read(data, { type: 'array', sheetRows: 1001 });
        document.querySelector('.gdi-view-tabs').innerHTML = book.SheetNames.map((n, i) => `<button type="button" class="gdi-view-tab${i ? '' : ' is-on'}" data-tab="${i}" aria-pressed="${!i}">${escHtml(n)}</button>`).join('');
        sheet(0);
    }).catch(err => viewerError(box, err));
}

// ============================================================================
// FILE VIEWER — PowerPoint
// The slide library writes what is in the file straight into its page, so it runs in a
// sandbox of its own: no way to reach this site, and no network beyond loading itself.
// ============================================================================
function file_pptx(name, encoded_name, size, bytes, url) {
    $('#content').html(_viewerCard('<i class="bi bi-file-earmark-slides-fill gdi-icon-doc"></i>', name, size, viewerShell(['Slides']), renderDownloadButtons(url, encoded_name, { size })));
    const box = wireViewer(() => {});
    const inside = `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src https://cdn.jsdelivr.net 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data: blob:">
<style>html,body{margin:0;height:100%;background:#1b2130}#slides>div{margin:0 auto;overflow-x:hidden!important;background:transparent!important}*{scrollbar-width:thin;scrollbar-color:#46577d transparent}</style><div id="slides"></div>
<script src="https://cdn.jsdelivr.net/npm/pptx-preview@1.0.7/dist/pptx-preview.umd.js" integrity="sha384-CwntHHT2FbwZXuCmbf6K93YaEB9xRVVLaqFJ7pdMykeQABb/3MA0sbt2lGbgi1Mr" crossorigin="anonymous"></script>
<script>
addEventListener('message', function (e) {
  if (e.source !== parent) return;
  var el = document.getElementById('slides'), fail = function () { parent.postMessage({ gdiSlides: 'failed' }, '*'); };
  // the library titles an untitled chart with a Chinese placeholder: blank it
  new MutationObserver(function () {
    el.querySelectorAll('text').forEach(function (t) { if (t.textContent === '\\u56fe\\u8868\\u6807\\u9898') t.textContent = ''; });
  }).observe(el, { childList: true, subtree: true });
  try {
    pptxPreview.init(el, { width: innerWidth - 12, height: innerHeight }).preview(e.data).then(function () { parent.postMessage({ gdiSlides: 'shown' }, '*'); }, fail);
  } catch (error) { fail(); }
});
parent.postMessage({ gdiSlides: window.pptxPreview ? 'ready' : 'failed' }, '*');
</script>`;

    fetchFile(url, bytes, 30).then(r => r.arrayBuffer()).then(data => {
        const frame = document.createElement('iframe');
        frame.className = 'gdi-safe-frame';
        frame.title = 'Slides of ' + name;
        frame.setAttribute('sandbox', 'allow-scripts'); // never allow-same-origin with it
        frame.setAttribute('referrerpolicy', 'no-referrer');
        window.addEventListener('message', function heard(e) {
            if (e.source !== frame.contentWindow || !e.data) return;
            if (e.data.gdiSlides === 'ready') frame.contentWindow.postMessage(data, '*');
            if (e.data.gdiSlides === 'shown') { const cover = box.querySelector('.gdi-loading'); if (cover) cover.remove(); }
            if (e.data.gdiSlides === 'failed') { window.removeEventListener('message', heard); viewerError(box, new Error('These slides could not be shown. Download the file instead.')); }
        });
        frame.srcdoc = inside;
        box.innerHTML = loadingHtml('Drawing the slides…');
        box.prepend(frame);
    }).catch(err => viewerError(box, err));
}

// ============================================================================
// FILE VIEWER — PDF: all pages in one scroll, each drawn only when it comes near
// ============================================================================
function file_pdf(name, encoded_name, size, url, file_id, cookie_folder_id, footer) {
    const btn = (what, icon, label) => `<button type="button" class="gdi-btn gdi-btn-ghost gdi-btn-icon" data-do="${what}" title="${label}" aria-label="${label}"><i class="bi ${icon}"></i></button>`;
    const body = `<div class="gdi-view-bar">
  <div class="gdi-view-tools">${btn('prev', 'bi-chevron-up', 'Previous page')}
    <label class="gdi-pdf-page-no"><input type="number" id="pdf-page" min="1" value="1" aria-label="Page number"> / <span id="pdf-count">…</span></label>
    ${btn('next', 'bi-chevron-down', 'Next page')}</div>
  <div class="gdi-view-tools">${btn('out', 'bi-zoom-out', 'Zoom out')}<span id="pdf-zoom" class="gdi-pdf-zoom">100%</span>${btn('in', 'bi-zoom-in', 'Zoom in')}${btn('full', 'bi-arrows-fullscreen', 'Full screen')}</div>
</div>
<div class="gdi-view gdi-pdf" tabindex="0">${viewerSpinner('Opening the PDF…')}</div>`;

    $('#content').html(_viewerCard('<i class="bi bi-file-earmark-pdf-fill gdi-icon-pdf"></i>', name, size, body, footer || renderDownloadButtons(url, encoded_name, { size })));

    let pdf = null, zoom = 1, current = 1, pages = [], watcher = null;
    const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/';
    const box = wireViewer(() => {}, what => {
        if (!pdf) return;
        if (what === 'prev' || what === 'next') go(current + (what === 'next' ? 1 : -1));
        if (what === 'in' || what === 'out') { zoom = Math.min(3, Math.max(0.5, zoom + (what === 'in' ? 0.25 : -0.25))); layout(); }
    });
    const input = document.getElementById('pdf-page');

    function go(n) {
        if (!pdf) return;
        n = Math.min(pdf.numPages, Math.max(1, n || 1));
        box.scrollTop = pages[n - 1].el.offsetTop - 12;
        input.value = current = n;
    }

    // page 1 gives the size of the placeholders; a page of another size corrects itself when drawn
    function place(p, view) {
        const width = Math.max(200, box.clientWidth - 24) * zoom;
        p.el.style.width = width + 'px';
        p.el.style.height = width * view.height / view.width + 'px';
    }

    async function draw(p) {
        if (p.busy || p.drawn) return;
        p.busy = true;
        const mine = p.turn;
        try {
            const page = await pdf.getPage(p.number);
            const view = page.getViewport({ scale: 1 });
            place(p, view);
            const width = parseFloat(p.el.style.width);
            const sharp = Math.min(window.devicePixelRatio || 1, 2);
            const port = page.getViewport({ scale: Math.min(width / view.width * sharp, Math.sqrt(8e6 / (view.width * view.height))) });
            const canvas = document.createElement('canvas');
            canvas.width = port.width;
            canvas.height = port.height;
            await page.render({ canvasContext: canvas.getContext('2d'), viewport: port }).promise;
            if (mine === p.turn) { p.el.replaceChildren(canvas); p.drawn = true; }
        } catch (_) {
            if (mine === p.turn) p.el.textContent = 'Page ' + p.number + ' could not be drawn';
        }
        p.busy = false;
        if (mine !== p.turn && p.near) draw(p);
    }

    function clearPage(p) {
        p.turn++;
        p.drawn = false;
        p.el.textContent = p.number;
    }

    async function layout() {
        const first = (await pdf.getPage(1)).getViewport({ scale: 1 });
        document.getElementById('pdf-zoom').textContent = Math.round(zoom * 100) + '%';
        const keep = current;
        if (watcher) watcher.disconnect();
        watcher = new IntersectionObserver(list => list.forEach(entry => {
            const p = pages[entry.target.dataset.page - 1];
            p.near = entry.isIntersecting;
            if (p.near) draw(p);
            else if (p.drawn) clearPage(p); // far away: give the memory back
        }), { root: box, rootMargin: '800px 0px' });
        pages.forEach(p => { clearPage(p); place(p, first); watcher.observe(p.el); });
        go(keep);
    }

    box.addEventListener('scroll', () => {
        const line = box.scrollTop + box.clientHeight / 3;
        let n = 1;
        while (n < pages.length && pages[n].el.offsetTop <= line) n++;
        current = n;
        if (document.activeElement !== input) input.value = n;
    }, { passive: true });
    input.addEventListener('change', () => go(Number(input.value)));

    let width = window.innerWidth;
    window.addEventListener('resize', () => { if (pdf && window.innerWidth !== width) { width = window.innerWidth; layout(); } });
    document.addEventListener('fullscreenchange', () => { if (pdf) setTimeout(layout, 120); });

    loadScript(PDFJS + 'pdf.min.js').then(() => {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js';
        // only the parts of the file that are being read are fetched
        return window.pdfjsLib.getDocument({ url, isEvalSupported: false, disableAutoFetch: true, disableStream: true, rangeChunkSize: 262144 }).promise;
    }).then(doc => {
        pdf = doc;
        document.getElementById('pdf-count').textContent = doc.numPages;
        input.max = doc.numPages;
        box.innerHTML = '';
        pages = Array.from({ length: doc.numPages }, (_, i) => {
            const el = document.createElement('div');
            el.className = 'gdi-pdf-page';
            el.dataset.page = i + 1;
            box.appendChild(el);
            return { number: i + 1, el, turn: 0 };
        });
        layout();
    }).catch(err => viewerError(box, new Error('This PDF could not be shown: ' + err.message)));
}

// ============================================================================
// FILE VIEWER — Video
// ============================================================================
function file_video(name, encoded_name, size, poster, url, mimeType, file_id, cookie_folder_id, subtitles) {
    subtitles = subtitles || [];
    const isHLS = url.includes('.m3u8') || mimeType === 'application/x-mpegURL';
    let playerHtml = '';
    let player_js = '';
    let player_css = '';

    if (!UI.disable_player) {
        if (player_config.player === 'gdi') {
            // Self-hosted GDI Player, in a frame so its styles and scripts stay apart from the page
            const p = new URLSearchParams({ embed: '1', v: new URL(url, window.location.origin).href, n: name, k: name + '|' + size });
            if (subtitles.length) p.set('sub', new URL(subtitles[0].url, window.location.origin).href);
            playerHtml = `<iframe src="/player#${p}" title="Video player" style="display:block;width:100%;aspect-ratio:16/9;min-height:220px;border:0" allow="autoplay; fullscreen; picture-in-picture; screen-wake-lock" allowfullscreen></iframe>`;
        } else if (player_config.player === 'plyr') {
            playerHtml = `<video id="player" playsinline controls data-poster="${poster}">
              <source src="${url}" type="${isHLS ? 'application/x-mpegURL' : 'video/mp4'}">
              ${subtitles.map(s => `<track kind="subtitles" src="${escHtml(s.url)}" label="${escHtml(s.label)}" default>`).join('')}
            </video>`;
            player_js  = 'https://cdn.plyr.io/' + player_config.plyr_io_version + '/plyr.polyfilled.js';
            player_css = 'https://cdn.plyr.io/' + player_config.plyr_io_version + '/plyr.css';
        } else if (player_config.player === 'videojs') {
            playerHtml = `<video id="vplayer" poster="${poster}" class="video-js vjs-default-skin vjs-big-play-centered" controls preload="auto" width="100%" height="100%" data-setup='{"fluid":true}'>
              <source src="${url}" type="${isHLS ? 'application/x-mpegURL' : 'video/mp4'}">
              <source src="${url}" type="video/webm">
              ${subtitles.map(s => `<track kind="subtitles" src="${escHtml(s.url)}" label="${escHtml(s.label)}" default>`).join('')}
            </video>`;
            player_js  = 'https://vjs.zencdn.net/' + player_config.videojs_version + '/video.js';
            player_css = 'https://vjs.zencdn.net/' + player_config.videojs_version + '/video-js.css';
        } else if (player_config.player === 'dplayer') {
            playerHtml = `<div id="player-container"></div>`;
            player_js  = 'https://cdn.jsdelivr.net/npm/dplayer@1.27.1/dist/DPlayer.min.js';
            player_css = 'https://cdn.jsdelivr.net/npm/dplayer@1.27.1/dist/DPlayer.min.css';

        }
    }

    const bodyHtml = `<div class="gdi-player-wrap">${playerHtml}</div>`;
    const footerHtml = UI.disable_video_download ? '' : renderDownloadButtons(url, encoded_name, { showMedia: true, size });

    $('#content').html(_viewerCard(
        '<i class="bi bi-camera-video-fill gdi-icon-video"></i>',
        name, size, bodyHtml, footerHtml
    ));
    coverUntilReady(document.querySelector('#content .gdi-player-wrap'));

    if (player_css) {
        const link = document.createElement('link');
        link.rel = 'stylesheet'; link.href = player_css;
        document.head.appendChild(link);
    }
    if (player_js) {
        const script = document.createElement('script');
        script.src = player_js;
        script.onload = function() {
            if (player_config.player === 'plyr') {
                new Plyr('#player', { keyboard: { focused: true, global: true } });
            } else if (player_config.player === 'videojs') {
                const vjs = videojs('vplayer', {
                    playbackRates: [0.5, 0.75, 1, 1.25, 1.5, 2],
                    controlBar: { pictureInPictureToggle: true }
                });
                vjs.ready(function() {
                    this.el().addEventListener('keydown', function(e) {
                        if (e.target.tagName === 'INPUT') return;
                        if (e.key === ' ')          { e.preventDefault(); vjs.paused() ? vjs.play() : vjs.pause(); }
                        else if (e.key === 'f')     vjs.isFullscreen() ? vjs.exitFullscreen() : vjs.requestFullscreen();
                        else if (e.key === 'm')     vjs.muted(!vjs.muted());
                        else if (e.key === 'ArrowRight') vjs.currentTime(vjs.currentTime() + 10);
                        else if (e.key === 'ArrowLeft')  vjs.currentTime(Math.max(0, vjs.currentTime() - 10));
                        else if (e.key === 'ArrowUp')    vjs.volume(Math.min(1, vjs.volume() + 0.1));
                        else if (e.key === 'ArrowDown')  vjs.volume(Math.max(0, vjs.volume() - 0.1));
                    });
                });
            } else if (player_config.player === 'dplayer') {
                new DPlayer({
                    container: document.getElementById('player-container'),
                    screenshot: true,
                    video: { url, pic: poster, type: isHLS ? 'hls' : 'auto' },
                    subtitle: subtitles.length ? { url: subtitles[0].url, type: 'webvtt' } : undefined,
                });

            }
        };
        document.head.appendChild(script);
    }
}

// a loading screen over the player until the player, or the video in it, is there
function coverUntilReady(wrap) {
    if (!wrap || !wrap.firstElementChild) return;
    wrap.insertAdjacentHTML('beforeend', loadingHtml('Loading the video…'));
    const cover = wrap.lastElementChild;
    const done = () => cover.remove();
    const frame = wrap.querySelector('iframe');
    if (frame) frame.addEventListener('load', done, { once: true });
    else ['loadedmetadata', 'canplay', 'error'].forEach(what => wrap.addEventListener(what, done, { capture: true, once: true }));
    setTimeout(done, 15000); // never left covering a player that says nothing
}

// ============================================================================
// FILE VIEWER — Audio
// ============================================================================
function file_audio(name, encoded_name, size, url, file_id, cookie_folder_id) {
    const footerHtml = UI.disable_audio_download ? '' : renderDownloadButtons(url, encoded_name, { showMedia: true, size });
    $('#content').html(_viewerCard(
        '<i class="bi bi-music-note-beamed gdi-icon-audio"></i>',
        name, size, UI.disable_player ? '' : '<div id="gdi-player"></div>', footerHtml
    ));
    if (UI.disable_player) return;

    const player = audioPlayer(document.getElementById('gdi-player'), [{ name, url }]);

    // the other songs of the folder join the list
    const parentPath = window.location.pathname.split('/').slice(0, -1).join('/') + '/';
    folderFiles(parentPath).then(files => {
        const songs = files.filter(f => f.link && isFileType(f.fileExtension, 'audio')).map(f => ({
            name: f.name,
            url: UI.second_domain_for_dl ? UI.downloaddomain + f.link : window.location.origin + f.link,
        }));
        const at = songs.findIndex(s => s.name === name);
        if (songs.length > 1 && at >= 0) player.setList(songs, at);
    }).catch(() => {}); // without the list there is still the one song
}

function audioTime(s) {
    if (!isFinite(s) || s < 0) return '0:00';
    s = Math.floor(s);
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, pad = n => String(n).padStart(2, '0');
    return (h ? h + ':' + pad(m) : m) + ':' + pad(s % 60);
}

function audioPlayer(box, list) {
    const btn = (what, icon, label, cls) => `<button type="button" class="gdi-audio-btn ${cls || ''}" data-do="${what}" title="${label}" aria-label="${label}"><i class="bi ${icon}"></i></button>`;
    const title = n => n.replace(/\.[^.]+$/, '');
    box.className = 'gdi-audio';
    box.innerHTML = `<div class="gdi-audio-top">
  <div class="gdi-audio-art"><i class="bi bi-music-note-beamed" aria-hidden="true"></i><img src="${escHtml(UI.audioposter)}" alt="" onerror="this.remove()"><span class="gdi-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></div>
  <div class="gdi-audio-main">
    <b class="gdi-audio-title"></b><small class="gdi-audio-sub"></small>
    <input type="range" class="gdi-range gdi-audio-seek" min="0" max="1000" value="0" aria-label="Seek">
    <div class="gdi-audio-times"><span class="gdi-audio-now">0:00</span><span class="gdi-audio-len">0:00</span></div>
    <div class="gdi-audio-ctrls">${btn('shuffle', 'bi-shuffle', 'Shuffle')}${btn('prev', 'bi-skip-start-fill', 'Previous song')}${btn('play', 'bi-play-fill', 'Play', 'gdi-audio-play')}${btn('next', 'bi-skip-end-fill', 'Next song')}${btn('repeat', 'bi-repeat', 'Repeat all')}</div>
    <div class="gdi-audio-extra">${btn('back', 'bi-arrow-counterclockwise', 'Back 10 seconds')}${btn('ahead', 'bi-arrow-clockwise', 'Forward 10 seconds')}
      <button type="button" class="gdi-audio-btn gdi-audio-speed" data-do="speed" title="Speed" aria-label="Speed">1×</button>
      ${btn('mute', 'bi-volume-up', 'Mute')}<input type="range" class="gdi-range gdi-audio-volume" min="0" max="100" aria-label="Volume"></div>
  </div>
</div>
<ol class="gdi-audio-list" hidden></ol>
<audio id="gdi-audio" preload="metadata"></audio>`;

    const $b = s => box.querySelector(s);
    const audio = $b('audio'), seek = $b('.gdi-audio-seek'), volume = $b('.gdi-audio-volume');
    let index = 0, shuffle = false, repeat = 'all', seeking = false;

    const stored = Number(localStorage.getItem('gdi-volume'));
    audio.volume = localStorage.getItem('gdi-volume') !== null && stored >= 0 && stored <= 1 ? stored : 0.8;
    volume.value = audio.volume * 100;

    const paint = (range, part) => range.style.setProperty('--fill', (part * 100) + '%');
    paint(volume, audio.volume);

    function icon(what, name_) {
        $b(`[data-do="${what}"] i`).className = 'bi ' + name_;
    }
    function label() {
        const song = list[index];
        $b('.gdi-audio-title').textContent = title(song.name);
        $b('.gdi-audio-sub').textContent = list.length > 1 ? `Song ${index + 1} of ${list.length}` : (song.name.split('.').pop() || '').toUpperCase();
        box.querySelectorAll('.gdi-audio-list button').forEach((b, i) => {
            b.classList.toggle('is-on', i === index);
            if (i === index) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
        });
        if ('mediaSession' in navigator && window.MediaMetadata) {
            navigator.mediaSession.metadata = new MediaMetadata({ title: title(song.name), artwork: [{ src: UI.audioposter }] });
        }
    }
    function load(i, play) {
        index = (i + list.length) % list.length;
        audio.src = list[index].url;
        label();
        if (play) audio.play().catch(() => {});
    }
    function step(way, ended) {
        if (shuffle && list.length > 1) {
            let n = index;
            while (n === index) n = Math.floor(Math.random() * list.length);
            return load(n, true);
        }
        if (ended && repeat === 'off' && index === list.length - 1) return;
        load(index + way, true);
    }
    const toggle = () => audio.paused ? audio.play().catch(() => {}) : audio.pause();
    const jump = by => { audio.currentTime = Math.max(0, Math.min(audio.duration || 0, audio.currentTime + by)); };

    const actions = {
        play: toggle,
        prev: () => audio.currentTime > 4 || list.length < 2 ? (audio.currentTime = 0) : step(-1),
        next: () => step(1),
        back: () => jump(-10),
        ahead: () => jump(10),
        shuffle: b => { shuffle = !shuffle; b.classList.toggle('is-on', shuffle); b.setAttribute('aria-pressed', shuffle); },
        repeat: b => {
            repeat = repeat === 'all' ? 'one' : repeat === 'one' ? 'off' : 'all';
            icon('repeat', repeat === 'one' ? 'bi-repeat-1' : 'bi-repeat');
            b.classList.toggle('is-on', repeat !== 'off');
            b.title = 'Repeat ' + repeat;
            b.setAttribute('aria-label', b.title);
        },
        speed: b => {
            const speeds = [1, 1.25, 1.5, 2, 0.75];
            const rate = speeds[(speeds.indexOf(audio.playbackRate) + 1) % speeds.length];
            audio.defaultPlaybackRate = audio.playbackRate = rate;
            b.textContent = rate + '×';
        },
        mute: () => { audio.muted = !audio.muted; },
    };
    $b('[data-do="repeat"]').classList.add('is-on');

    box.addEventListener('click', e => {
        const song = e.target.closest('[data-song]');
        if (song) return Number(song.dataset.song) === index ? toggle() : load(Number(song.dataset.song), true);
        const b = e.target.closest('[data-do]');
        if (b) actions[b.dataset.do](b);
    });
    box.addEventListener('keydown', e => {
        if (e.target.tagName === 'INPUT') return;
        if (e.key === 'ArrowRight') { e.preventDefault(); jump(5); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); jump(-5); }
        else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); toggle(); }
    });

    seek.addEventListener('input', () => {
        seeking = true;
        paint(seek, seek.value / 1000);
        $b('.gdi-audio-now').textContent = audioTime((audio.duration || 0) * seek.value / 1000);
    });
    seek.addEventListener('change', () => { seeking = false; if (audio.duration) audio.currentTime = audio.duration * seek.value / 1000; });
    volume.addEventListener('input', () => {
        audio.volume = volume.value / 100;
        audio.muted = false;
        localStorage.setItem('gdi-volume', audio.volume);
    });

    audio.addEventListener('volumechange', () => {
        paint(volume, audio.muted ? 0 : audio.volume);
        icon('mute', audio.muted || !audio.volume ? 'bi-volume-mute' : 'bi-volume-up');
    });
    audio.addEventListener('timeupdate', () => {
        if (seeking) return;
        const part = audio.duration ? audio.currentTime / audio.duration : 0;
        seek.value = part * 1000;
        paint(seek, part);
        $b('.gdi-audio-now').textContent = audioTime(audio.currentTime);
    });
    audio.addEventListener('durationchange', () => { $b('.gdi-audio-len').textContent = audioTime(audio.duration); });
    const state = () => {
        box.classList.toggle('is-playing', !audio.paused);
        icon('play', audio.paused ? 'bi-play-fill' : 'bi-pause-fill');
        const play = $b('[data-do="play"]');
        play.title = audio.paused ? 'Play' : 'Pause';
        play.setAttribute('aria-label', play.title);
    };
    const busy = on => () => box.classList.toggle('is-loading', on);
    ['loadstart', 'waiting'].forEach(what => audio.addEventListener(what, busy(true)));
    ['loadedmetadata', 'canplay', 'playing', 'error'].forEach(what => audio.addEventListener(what, busy(false)));
    audio.addEventListener('play', state);
    audio.addEventListener('pause', state);
    audio.addEventListener('error', () => { $b('.gdi-audio-sub').textContent = 'This song could not be played here. Download it instead.'; });
    audio.addEventListener('ended', () => {
        if (repeat === 'one') { audio.currentTime = 0; audio.play(); } else step(1, true);
    });

    if ('mediaSession' in navigator) {
        const set = (what, fn) => { try { navigator.mediaSession.setActionHandler(what, fn); } catch (_) { /* not offered here */ } };
        set('previoustrack', actions.prev);
        set('nexttrack', actions.next);
        set('seekbackward', actions.back);
        set('seekforward', actions.ahead);
    }

    // used by the small bar that stays while other pages are open
    window.gdiAudio = { audio, title: () => title(list[index].name), cover: UI.audioposter, prev: actions.prev, next: actions.next };

    load(0, false);

    return {
        setList(songs, at) {
            // the song already playing keeps playing: only the list around it changes
            list = songs;
            index = at;
            const ol = $b('.gdi-audio-list');
            ol.innerHTML = list.map((s, i) => `<li><button type="button" data-song="${i}"><span class="gdi-audio-no">${i + 1}</span><span class="gdi-audio-song">${escHtml(title(s.name))}</span><i class="bi bi-volume-up-fill" aria-hidden="true"></i></button></li>`).join('');
            ol.hidden = false;
            label();
        }
    };
}

// ============================================================================
// FILE VIEWER — Image
// ============================================================================
function file_image(name, encoded_name, size, url, bytes, thumb) {
    const cardHtml = `<div class="gdi-wrap">
  <div class="gdi-viewer">
    <div class="gdi-breadcrumb-wrap"><ol class="gdi-bc">${_viewerBreadcrumb()}</ol></div>
    <div class="gdi-viewer-card">
      <div class="gdi-file-header">
        <span class="gdi-file-header-icon"><i class="bi bi-image gdi-icon-image"></i></span>
        <div class="gdi-file-header-info">
          <div class="gdi-file-header-name">${escHtml(name)}</div>
          <div class="gdi-file-header-meta">${escHtml(size)}</div>
        </div>
      </div>
      <div class="gdi-viewer-body no-pad">
        <div class="gdi-img-wrap is-loading">
          ${thumb ? `<img class="gdi-img-preview" src="${escHtml(thumb)}" alt="" onerror="this.remove()">` : ''}
          <button type="button" class="gdi-img-open" title="View larger, with the folder's other pictures"><img alt="${escHtml(name)}"></button>
          ${loadingHtml('Loading the photo…', bytes)}
        </div>
      </div>
      <div class="gdi-viewer-footer">${renderDownloadButtons(url, encoded_name, { size })}</div>
    </div>
  </div>
</div>`;
    $('#content').html(cardHtml);
    const wrap = document.querySelector('#content .gdi-img-wrap');
    const extras = () => wrap.querySelectorAll('.gdi-img-preview, .gdi-loading');
    wrap.querySelector('.gdi-img-open').addEventListener('click', () => openPageSlider(url, name, bytes, thumb));
    showPicture(wrap.querySelector('.gdi-img-open img'), url, bytes, wrap, () => {
        extras().forEach(el => el.remove());
        wrap.classList.remove('is-loading');
    }, () => { wrap.querySelector('.gdi-loading p').textContent = 'This photo could not be loaded. Download it instead.'; });
}

// ============================================================================
// UTILITIES
// ============================================================================
function formatDateTime(utc_datetime) {
    if (!utc_datetime) return '';
    return new Date(utc_datetime).toLocaleString();
}
const utc2delhi = formatDateTime;

function formatFileSize(bytes) {
    const n = Number(bytes);
    if (isNaN(n) || n < 0)     return '';
    if (n >= 1099511627776)    return (n / 1099511627776).toFixed(2) + ' TB';
    if (n >= 1073741824)       return (n / 1073741824).toFixed(2) + ' GB';
    if (n >= 1048576)          return (n / 1048576).toFixed(2) + ' MB';
    if (n >= 1024)             return (n / 1024).toFixed(2) + ' KB';
    if (n > 1)                 return n + ' bytes';
    if (n === 1)               return '1 byte';
    return '0 bytes';
}

function markdown(el, data) {
    const html = DOMPurify.sanitize(marked.parse(data));
    $(el).show().html(html);
}

async function getCookie(name) {
    const nameEQ = name + '=';
    const ca = document.cookie.split(';');
    for (let i = 0; i < ca.length; i++) {
        let c = ca[i];
        while (c.charAt(0) == ' ') c = c.substring(1);
        if (c.indexOf(nameEQ) == 0) return c.substring(nameEQ.length);
    }
    return null;
}

// Copy file to user's drive

// Checkbox select-all via event delegation (single listener, no MutationObserver needed)
document.addEventListener('change', function(e) {
    if (e.target && e.target.id === 'select-all-checkboxes') {
        const checkboxes = document.querySelectorAll('input.gdi-row-check');
        checkboxes.forEach(cb => { cb.checked = e.target.checked; });
    }
});

// Pop-state for back/forward navigation
window.onpopstate = function() {
    render(window.location.pathname);
};

// ============================================================================
// QUOTA DISPLAY
// ============================================================================
function fetchQuota() {
    const cur = window.current_drive_order || 0;
    fetch(`/${cur}:quota`)
        .then(r => { if (!r.ok) throw new Error('quota fetch failed'); return r.json(); })
        .then(data => {
            const q = data.storageQuota;
            if (!q) return;
            const used = Number(q.usage || 0);
            const total = Number(q.limit || 0);
            const bar = document.getElementById('gdi-quota-bar');
            const text = document.getElementById('gdi-quota-text');
            const fill = document.getElementById('gdi-quota-fill');
            if (!bar || !text || !fill) return;
            const pct = total > 0 ? Math.min(100, (used / total) * 100) : 0;
            const color = pct > 90 ? '#f44336' : pct > 70 ? '#ff9800' : '#4caf50';
            text.textContent = total > 0
                ? `${formatFileSize(used)} used of ${formatFileSize(total)} (${pct.toFixed(1)}%)`
                : `${formatFileSize(used)} used`;
            fill.style.width = pct + '%';
            fill.style.background = color;
            bar.style.display = 'block';
        })
        .catch(() => {});
}

// ============================================================================
// RESUME: videos in the other players and long recordings go on where they stopped
// (GDI Player does this on its own)
// ============================================================================
(function resumePlayback() {
    const saved = () => { try { return JSON.parse(localStorage.getItem('gdi-resume')) || {}; } catch (_) { return {}; } };
    const keep = (key, at) => {
        const all = saved();
        delete all[key];
        if (at) all[key] = at;
        Object.keys(all).slice(0, -100).forEach(old => delete all[old]);
        localStorage.setItem('gdi-resume', JSON.stringify(all));
    };
    // long enough to be worth remembering: videos over a minute, sound over ten
    const keyOf = m => {
        if (!m || !(m.duration > (m.tagName === 'AUDIO' ? 600 : 60)) || !isFinite(m.duration)) return null;
        const name = m.tagName === 'AUDIO' && window.gdiAudio ? window.gdiAudio.title() : decodeURIComponent(window.location.pathname.split('/').pop());
        return name + '|' + Math.round(m.duration);
    };
    document.addEventListener('loadedmetadata', e => {
        const key = keyOf(e.target), at = key && saved()[key];
        if (at && e.target.currentTime < 3) {
            e.target.currentTime = at;
            showToast('Continuing from ' + audioTime(at));
        }
    }, true);
    const written = new WeakMap();
    document.addEventListener('timeupdate', e => {
        const m = e.target, key = keyOf(m);
        if (!key || m.currentTime < 5 || Math.abs(m.currentTime - (written.get(m) || 0)) < 5) return;
        written.set(m, m.currentTime);
        keep(key, m.currentTime > m.duration - 30 ? 0 : Math.floor(m.currentTime));
    }, true);
})();

// ============================================================================
// MESSAGE THE ADMIN: a button, and a box holding the /contact page
// ============================================================================
function addContactButton() {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gdi-contact';
    button.title = 'Message the admin';
    button.setAttribute('aria-label', 'Message the admin');
    button.innerHTML = '<i class="bi bi-chat-dots-fill" aria-hidden="true"></i>';
    document.body.appendChild(button);
    const chat = window.UI.chat;
    if (chat) watchReplies(button);
    button.addEventListener('click', () => {
        button.classList.remove('has-unread');
        const box = document.createElement('dialog');
        box.className = 'gdi-contact-box';
        box.setAttribute('aria-label', 'Message the admin');
        box.innerHTML = '<button type="button" class="gdi-contact-close" title="Close" aria-label="Close"><i class="bi bi-x-lg" aria-hidden="true"></i></button><iframe src="/contact" title="Message the admin"></iframe>';
        if (chat) box.querySelector('iframe').src = '/chat';
        box.querySelector('button').addEventListener('click', () => box.close());
        box.addEventListener('click', e => { if (e.target === box) box.close(); });
        box.addEventListener('close', () => box.remove());
        document.body.appendChild(box);
        box.showModal();
    });
}

// a dot on the button when the admin has answered
function watchReplies(button) {
    const look = async () => {
        if (document.hidden || document.querySelector('.gdi-contact-box')) return;
        try {
            const seen = Number(localStorage.getItem('gdi-chat-seen')) || 0;
            const res = await fetch('/chat/messages?after=' + seen);
            const unread = res.ok && (await res.json()).messages.some(m => m.from_admin);
            button.classList.toggle('has-unread', Boolean(unread));
            button.title = unread ? 'The admin has answered' : 'Message the admin';
            button.setAttribute('aria-label', button.title);
        } catch (_) { /* offline: try again later */ }
    };
    look();
    setInterval(look, 60000);
}

// ============================================================================
// UPLOADS: from the device or from a link, in parts
// ============================================================================
let uploadRights = null;
const uploads = { box: null, items: [], done: false };

async function addUploadButton() {
    try {
        uploadRights = uploadRights || await fetch('/upload/can').then(r => r.ok ? r.json() : null);
    } catch (_) {
        return;
    }
    const toolbar = document.querySelector('.gdi-toolbar');
    if (!toolbar || toolbar.querySelector('.gdi-upload-open') || !(uploadRights?.file || uploadRights?.link)) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gdi-btn gdi-btn-primary gdi-upload-open';
    button.innerHTML = '<i class="bi bi-upload" aria-hidden="true"></i> Upload';
    button.addEventListener('click', openUploadBox);
    toolbar.appendChild(button);
}

function openUploadBox() {
    if (!uploads.box) {
        const box = document.createElement('dialog');
        box.className = 'gdi-upload-box';
        box.setAttribute('aria-labelledby', 'gdi-upload-title');
        box.innerHTML = `
<div class="gdi-upload-head"><h2 id="gdi-upload-title">Upload</h2><button type="button" class="gdi-upload-close" title="Close" aria-label="Close"><i class="bi bi-x-lg" aria-hidden="true"></i></button></div>
<p class="gdi-upload-where"></p>
${uploadRights.file ? '<label class="gdi-upload-drop"><i class="bi bi-cloud-arrow-up" aria-hidden="true"></i><span>Choose files, or drop them here</span><input type="file" multiple></label>' : ''}
${uploadRights.link ? '<div class="gdi-upload-link"><textarea rows="2" placeholder="Or paste links, one per line" aria-label="Links to files, one per line"></textarea><button type="button" class="gdi-btn gdi-btn-ghost">Fetch</button></div>' : ''}
${uploadRights.max ? `<p class="gdi-upload-note">Up to ${formatFileSize(uploadRights.max)} a file.</p>` : ''}
<ul class="gdi-upload-list" aria-live="polite"></ul>`;
        document.body.appendChild(box);
        uploads.box = box;
        box.querySelector('.gdi-upload-close').addEventListener('click', () => box.close());
        // the new files appear once the box is closed and nothing is still going
        box.addEventListener('close', () => {
            if (uploads.done && !uploads.items.some(i => i.busy)) window.location.reload();
        });
        const input = box.querySelector('input[type=file]');
        input?.addEventListener('change', () => {
            queueUploads([...input.files]);
            input.value = '';
        });
        box.addEventListener('dragover', e => e.preventDefault());
        box.addEventListener('drop', e => {
            e.preventDefault();
            if (uploadRights.file) queueUploads([...e.dataTransfer.files]);
        });
        const links = box.querySelector('textarea');
        box.querySelector('.gdi-upload-link button')?.addEventListener('click', () => {
            queueUploads(links.value.split(/\s+/).filter(Boolean));
            links.value = '';
        });
        window.addEventListener('beforeunload', e => {
            if (uploads.items.some(i => i.busy)) e.preventDefault();
        });
    }
    uploads.box.querySelector('.gdi-upload-where').textContent = 'Into ' + decodeURIComponent(window.location.pathname.replace(/^\/\d+:/, ''));
    uploads.box.showModal();
}

// one after another: parallel uploads only share the same connection
let uploadChain = Promise.resolve();

function queueUploads(sources) {
    const at = window.location.pathname;
    for (const source of sources) {
        const row = document.createElement('li');
        row.innerHTML = '<div class="gdi-upload-row"><span class="gdi-upload-name"></span><button type="button"></button></div><progress max="1" value="0"></progress><span class="gdi-upload-state">Waiting…</span>';
        const item = { source, at, row, busy: true, stopped: false, offset: 0, name: source.name || source };
        const name = row.querySelector('.gdi-upload-name');
        name.textContent = item.name;
        const button = row.querySelector('button');
        button.textContent = 'Cancel';
        button.addEventListener('click', () => {
            if (item.busy) {
                item.stopped = true;
                item.xhr?.abort();
                return;
            }
            item.busy = true;
            item.stopped = false;
            button.textContent = 'Cancel';
            uploadState(item, 'Waiting…');
            uploadChain = uploadChain.then(() => runUpload(item));
        });
        uploads.items.push(item);
        uploads.box.querySelector('.gdi-upload-list').appendChild(row);
        uploadChain = uploadChain.then(() => runUpload(item));
    }
}

function uploadState(item, text, offset = item.offset) {
    item.row.querySelector('.gdi-upload-state').textContent = text;
    if (item.size) item.row.querySelector('progress').value = offset / item.size;
}

async function uploadCall(url, body) {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({ message: 'The server answered ' + res.status }));
    if (!data.ok) throw Object.assign(new Error(data.message || 'Upload failed'), { status: res.status });
    return data;
}

// XMLHttpRequest, because only it says how much of a part has gone
function uploadPart(item, end) {
    return new Promise((done, failed) => {
        const xhr = item.xhr = new XMLHttpRequest();
        xhr.open('PUT', '/upload/chunk');
        xhr.setRequestHeader('X-GDI-Upload', item.ticket);
        xhr.setRequestHeader('Content-Range', `bytes ${item.offset}-${end - 1}/${item.size}`);
        xhr.upload.onprogress = e => uploadState(item, `${formatFileSize(item.offset + e.loaded)} of ${formatFileSize(item.size)}`, item.offset + e.loaded);
        xhr.onload = () => {
            let data = {};
            try { data = JSON.parse(xhr.responseText); } catch (_) { /* not from the worker */ }
            if (data.ok) done(data);
            else failed(Object.assign(new Error(data.message || 'The server answered ' + xhr.status), { status: xhr.status }));
        };
        xhr.onerror = xhr.onabort = () => failed(new Error('The connection was lost'));
        xhr.send(item.source.slice(item.offset, end));
    });
}

async function runUpload(item) {
    const fromLink = typeof item.source === 'string';
    const button = item.row.querySelector('button');
    let tries = 0;
    try {
        if (item.stopped) throw new Error('Cancelled');
        if (!item.ticket) {
            const path = item.at.replace(/^\/\d+:/, '');
            const started = await uploadCall(item.at.match(/^\/\d+:/)[0] + 'upload', {
                path, password: localStorage.getItem('password' + item.at) || '',
                ...(fromLink ? { url: item.source } : { name: item.source.name, size: item.source.size }),
            });
            Object.assign(item, { ticket: started.ticket, size: started.size ?? started.offset, chunk: started.chunk, offset: started.offset, name: started.name, done: started.done });
            item.row.querySelector('.gdi-upload-name').textContent = item.name;
        }
        while (!item.done) {
            if (item.stopped) throw new Error('Cancelled');
            try {
                if (fromLink) uploadState(item, `Fetching… ${formatFileSize(item.offset)} of ${formatFileSize(item.size)}`);
                const state = fromLink
                    ? await uploadCall('/upload/pull', { ticket: item.ticket, from: item.offset, chunk: item.chunk })
                    : await uploadPart(item, Math.min(item.offset + item.chunk, item.size));
                if (state.offset > item.offset) tries = 0;
                else if (++tries > 4) throw Object.assign(new Error('Nothing more is arriving'), { status: 410 });
                item.offset = state.offset;
                item.done = state.done;
            } catch (error) {
                // refused, not just interrupted: trying again cannot help
                if (item.stopped || [401, 403, 410, 413].includes(error.status) || ++tries > 4) throw error;
                // a smaller part gets through where a large one timed out
                item.chunk = Math.max(8 * 1048576, Math.floor(item.chunk / 2097152) * 1048576);
                uploadState(item, `${error.message}. Trying again…`);
                await new Promise(r => setTimeout(r, 2000 * tries));
                const state = await uploadCall('/upload/status', { ticket: item.ticket }).catch(() => null);
                if (state) {
                    item.offset = state.offset;
                    item.done = state.done;
                }
            }
        }
        uploads.done = true;
        item.offset = item.size;
        uploadState(item, 'Uploaded');
        item.row.querySelector('progress').value = 1;
        item.row.classList.add('is-done');
        button.remove();
    } catch (error) {
        uploadState(item, item.stopped ? 'Cancelled' : error.message);
        // an expired session starts over; anything else goes on from where it was
        if (error.status === 410) Object.assign(item, { ticket: null, offset: 0 });
        button.textContent = 'Retry';
    }
    item.busy = false;
}

// ============================================================================
// PUSH NOTIFICATIONS: a bell to subscribe, and to stop again
// ============================================================================
async function addBellButton() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;
    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    const button = document.createElement('button');
    button.type = 'button';
    const paint = () => {
        const on = Boolean(subscription);
        button.className = 'gdi-contact gdi-bell' + (window.UI.contact_admin ? ' is-raised' : '') + (on ? ' is-on' : '');
        button.title = on ? 'Stop notifications' : 'Get notifications';
        button.setAttribute('aria-label', button.title);
        button.setAttribute('aria-pressed', on);
        button.innerHTML = `<i class="bi ${on ? 'bi-bell-fill' : 'bi-bell'}" aria-hidden="true"></i>`;
    };
    paint();
    document.body.appendChild(button);
    const tell = (path, body) => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(r => { if (!r.ok) throw new Error('Request failed'); });
    button.addEventListener('click', async () => {
        button.disabled = true;
        try {
            if (subscription) {
                await tell('/push/unsubscribe', subscription.toJSON());
                await subscription.unsubscribe();
                subscription = null;
                showToast('Notifications stopped');
            } else if (await Notification.requestPermission() !== 'granted') {
                showToast('Notifications are blocked for this site in your browser');
            } else {
                const key = window.UI.push_key.replace(/-/g, '+').replace(/_/g, '/');
                const made = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(key), c => c.charCodeAt(0)) });
                await tell('/push/subscribe', made.toJSON());
                subscription = made;
                showToast('You will get notifications');
            }
        } catch (_) {
            showToast('Notifications could not be changed');
        }
        button.disabled = false;
        paint();
    });
}

// ============================================================================
// ENTRY POINT
// ============================================================================
$(function() {
    init();
    if (window.UI?.debug_mode) GDIDebug.attach();
    if (window.UI?.show_quota) fetchQuota();
    if (window.UI?.contact_admin && window === window.top) addContactButton();
    if (window.UI?.push_key && window === window.top) addBellButton();
    if (new URLSearchParams(window.location.search).get('embed') === '1') {
        document.body.classList.add('embed-mode');
    }
    render(window.location.pathname);
});
