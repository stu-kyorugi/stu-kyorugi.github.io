/**
 * STU Landslagsledning (Kyorugi) – Återanvändbar FAQ-widget (?)
 * Visar frågor kopplade till aktuell URL från Supabase (stu_landslag.faq)
 * med stöd för wildcard-mönster, t.ex. "/Anmälan/*" eller "*".
 * Inkluderar snabb nedladdning av JSON samt länk till fullständig FAQ och Admin.
 */
(function () {
  if (window.__STU_FAQ_WIDGET_LOADED__) return;
  window.__STU_FAQ_WIDGET_LOADED__ = true;

  const SUPABASE_URL = 'https://herpjzolhsbeuirhyhqx.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_joBK4EOxHkbQ6hAZMe-p6w_f2Nddras';
  const SCHEMA = 'stu_landslag';
  const FAQ_PAGE_URL = 'https://stu-kyorugi.github.io/faq.html';
  const ADMIN_FAQ_URL = 'https://stu-kyorugi.github.io/Landslagsledning/Admin/#faq';

  let cachedItems = null;
  let loadError = null;
  let isOpen = false;
  let closeTimer = null;

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function currentPath() {
    try {
      return decodeURIComponent(window.location.pathname || '/');
    } catch (e) {
      return window.location.pathname || '/';
    }
  }

  function wildcardToRegex(pattern) {
    const p = String(pattern || '').trim();
    if (!p) return null;
    if (p === '*') return /^.*$/i;
    const escaped = p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    return new RegExp('^' + escaped + '$', 'i');
  }

  function matchesPath(item, path) {
    const pages = Array.isArray(item.pages) ? item.pages : [];
    if (pages.length === 0) return false;
    const normPath = path || '/';
    return pages.some(pat => {
      const raw = String(pat || '').trim();
      if (!raw) return false;
      if (raw.includes('*')) {
        const re = wildcardToRegex(raw);
        return re ? re.test(normPath) : false;
      }
      if (raw.endsWith('/')) {
        return normPath.toLowerCase().startsWith(raw.toLowerCase());
      }
      return normPath.toLowerCase() === raw.toLowerCase();
    });
  }

  async function fetchFaqs() {
    if (cachedItems !== null) return cachedItems;
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/faq?select=id,question,answer,pages,sort_order&order=sort_order.asc,question.asc`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            'Accept-Profile': SCHEMA
          }
        }
      );
      if (!res.ok) throw new Error('HTTP ' + res.status);
      cachedItems = await res.json();
      loadError = null;
      return cachedItems;
    } catch (err) {
      loadError = err.message || 'Kunde inte hämta FAQ';
      return [];
    }
  }

  function downloadJson(items) {
    const payload = {
      schema: 'stu-faq-v1',
      exportedAt: new Date().toISOString(),
      items: (items || []).map(it => ({
        id: it.id,
        question: it.question,
        answer: it.answer,
        pages: Array.isArray(it.pages) ? it.pages : [],
        sort_order: Number(it.sort_order || 0)
      }))
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stu-faq-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }


  async function getMyRole() {
    try {
      const ref = 'herpjzolhsbeuirhyhqx';
      const authKey = 'sb-' + ref + '-auth-token';
      const raw = localStorage.getItem(authKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      let session = (parsed && parsed.currentSession) ? parsed.currentSession : parsed;
      if (!session) return null;
      const refresh = async (rt) => {
        if (!rt) return null;
        const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
          method: 'POST',
          headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: rt })
        });
        if (!r.ok) return null;
        const d = await r.json();
        if (!d || !d.access_token) return null;
        if (!d.expires_at && d.expires_in) {
          d.expires_at = Math.floor(Date.now() / 1000) + Number(d.expires_in);
        }
        localStorage.setItem(authKey, JSON.stringify(d));
        return d;
      };
      const callRole = (tok) => fetch(`${SUPABASE_URL}/rest/v1/rpc/get_my_role`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: 'Bearer ' + tok,
          'Content-Profile': SCHEMA,
          'Content-Type': 'application/json'
        },
        body: '{}'
      });
      const now = Math.floor(Date.now() / 1000);
      if (!session.access_token || (session.expires_at && session.expires_at < now + 60)) {
        session = await refresh(session.refresh_token);
        if (!session || !session.access_token) return null;
      }
      let res = await callRole(session.access_token);
      if (res.status === 401 && session.refresh_token) {
        session = await refresh(session.refresh_token);
        if (!session || !session.access_token) return null;
        res = await callRole(session.access_token);
      }
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    }
  }

  function injectStyles() {
    if (document.getElementById('stu-faq-widget-style')) return;
    const style = document.createElement('style');
    style.id = 'stu-faq-widget-style';
    style.textContent = `
      .stu-faq-fab {
        position: fixed;
        top: 14px;
        right: 14px;
        z-index: 9998;
        width: 36px;
        height: 36px;
        border-radius: 50%;
        border: 2px solid #fecc00;
        background: #002b5c;
        color: #ffffff;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
        font-size: 1.05rem;
        font-weight: 800;
        line-height: 1;
        cursor: pointer;
        box-shadow: 0 4px 14px rgba(0, 43, 92, 0.28);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.15s ease, background 0.15s ease;
      }
      .stu-faq-fab:hover, .stu-faq-fab[aria-expanded="true"] {
        background: #004b8d;
        transform: scale(1.06);
      }
      .stu-faq-popover {
        position: fixed;
        top: 58px;
        right: 14px;
        z-index: 9999;
        width: min(370px, calc(100vw - 28px));
        max-height: min(74vh, 520px);
        display: flex;
        flex-direction: column;
        background: #ffffff;
        border: 1px solid #cbd5e1;
        border-top: 4px solid #fecc00;
        border-radius: 12px;
        box-shadow: 0 18px 42px rgba(15, 23, 42, 0.24);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
        color: #1e293b;
        opacity: 0;
        pointer-events: none;
        transform: translateY(-6px);
        transition: opacity 0.16s ease, transform 0.16s ease;
      }
      .stu-faq-popover.open {
        opacity: 1;
        pointer-events: auto;
        transform: translateY(0);
      }
      .stu-faq-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0.7rem 0.9rem;
        border-bottom: 1px solid #e2e8f0;
        background: #f8fafc;
        border-radius: 8px 8px 0 0;
      }
      .stu-faq-head strong {
        color: #002b5c;
        font-size: 0.92rem;
      }
      .stu-faq-close {
        border: none;
        background: transparent;
        color: #64748b;
        font-size: 1.15rem;
        cursor: pointer;
        padding: 0.1rem 0.35rem;
        line-height: 1;
      }
      .stu-faq-close:hover { color: #0f172a; }
      .stu-faq-body {
        padding: 0.75rem 0.9rem;
        overflow-y: auto;
        flex: 1 1 auto;
      }
      .stu-faq-item {
        padding: 0.6rem 0;
        border-bottom: 1px solid #e2e8f0;
      }
      .stu-faq-item:last-child { border-bottom: none; padding-bottom: 0.2rem; }
      .stu-faq-q {
        font-weight: 700;
        font-size: 0.88rem;
        color: #002b5c;
        margin-bottom: 0.25rem;
      }
      .stu-faq-a {
        font-size: 0.83rem;
        color: #334155;
        line-height: 1.48;
        white-space: pre-line;
      }
      .stu-faq-empty {
        font-size: 0.84rem;
        color: #64748b;
        margin: 0.3rem 0;
        line-height: 1.45;
      }
      .stu-faq-foot {
        padding: 0.6rem 0.9rem;
        border-top: 1px solid #e2e8f0;
        background: #f8fafc;
        border-radius: 0 0 12px 12px;
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem;
        align-items: center;
        justify-content: space-between;
      }
      .stu-faq-link {
        color: #004b8d;
        font-size: 0.78rem;
        font-weight: 600;
        text-decoration: none;
      }
      .stu-faq-link:hover { text-decoration: underline; }
      .stu-faq-actions {
        display: flex;
        gap: 0.35rem;
        align-items: center;
        flex-wrap: wrap;
      }
      .stu-faq-btn {
        font-family: inherit;
        font-size: 0.73rem;
        font-weight: 600;
        padding: 0.26rem 0.5rem;
        border-radius: 6px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #1e293b;
        cursor: pointer;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 0.2rem;
      }
      .stu-faq-btn:hover { background: #eef4fb; border-color: #93c5fd; }
      .stu-faq-status {
        width: 100%;
        font-size: 0.74rem;
        color: #0f766e;
        margin-top: 0.15rem;
        display: none;
      }
      .stu-faq-status.err { color: #b91c1c; }
    `;
    document.head.appendChild(style);
  }

  async function init() {
    const path = currentPath();
    const initialItems = await fetchFaqs();
    if (loadError) return;
    const initialMatched = initialItems.filter(it => matchesPath(it, path));
    if (initialMatched.length === 0) return;

    injectStyles();

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stu-faq-fab';
    btn.setAttribute('aria-label', 'Vanliga frågor (FAQ) för denna sida');
    btn.setAttribute('aria-expanded', 'false');
    btn.title = 'Vanliga frågor (FAQ)';
    btn.textContent = '?';

    const pop = document.createElement('div');
    pop.className = 'stu-faq-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'FAQ för denna sida');
    pop.innerHTML = `
      <div class="stu-faq-head">
        <strong>Vanliga frågor (FAQ)</strong>
        <button type="button" class="stu-faq-close" aria-label="Stäng FAQ">✕</button>
      </div>
      <div class="stu-faq-body"><p class="stu-faq-empty">Laddar frågor…</p></div>
      <div class="stu-faq-foot">
        <a class="stu-faq-link" href="${FAQ_PAGE_URL}?page=${encodeURIComponent(path)}">Alla FAQ →</a>
        <div class="stu-faq-actions" data-faq-actions></div>
        <div class="stu-faq-status"></div>
      </div>
    `;

    document.body.appendChild(btn);
    document.body.appendChild(pop);

    const bodyEl = pop.querySelector('.stu-faq-body');
    const closeBtn = pop.querySelector('.stu-faq-close');
    const actionsEl = pop.querySelector('[data-faq-actions]');
    let currentRole = null;
    getMyRole().then(role => {
      currentRole = role;
      if (!actionsEl) return;
      if (role === 'SuperAdmin') {
        const dlBtn = document.createElement('button');
        dlBtn.type = 'button';
        dlBtn.className = 'stu-faq-btn';
        dlBtn.title = 'Ladda ner hela FAQ som JSON';
        dlBtn.textContent = '⬇ JSON';
        dlBtn.addEventListener('click', async () => {
          if (currentRole !== 'SuperAdmin') return;
          const items = await fetchFaqs();
          if (loadError) {
            setStatus('Kunde inte hämta JSON: ' + loadError, true);
            return;
          }
          downloadJson(items);
          setStatus(`Laddade ner ${items.length} frågor som JSON.`, false);
        });
        actionsEl.appendChild(dlBtn);
      }
      if (role === 'Editor' || role === 'Admin' || role === 'SuperAdmin') {
        const adminBtn = document.createElement('a');
        adminBtn.className = 'stu-faq-btn';
        adminBtn.href = ADMIN_FAQ_URL;
        adminBtn.title = 'Redigera eller pusha ny FAQ JSON i Admin';
        adminBtn.textContent = '✎ Admin / Pusha JSON';
        actionsEl.appendChild(adminBtn);
      }
    });
    const statusEl = pop.querySelector('.stu-faq-status');

    function setStatus(msg, isErr) {
      statusEl.textContent = msg;
      statusEl.className = 'stu-faq-status' + (isErr ? ' err' : '');
      statusEl.style.display = msg ? 'block' : 'none';
    }

    async function renderBody() {
      const items = await fetchFaqs();
      if (loadError) {
        bodyEl.innerHTML = `<p class="stu-faq-empty">Kunde inte ladda FAQ (${esc(loadError)}).</p>`;
        return;
      }
      const matched = items.filter(it => matchesPath(it, path));
      if (matched.length === 0) {
        bodyEl.innerHTML = `<p class="stu-faq-empty">Det finns inga specifika frågor kopplade till denna sida ännu.</p>`;
        return;
      }
      bodyEl.innerHTML = matched
        .map(
          it => `
          <div class="stu-faq-item">
            <div class="stu-faq-q">${esc(it.question)}</div>
            <div class="stu-faq-a">${esc(it.answer)}</div>
          </div>`
        )
        .join('');
    }

    function openPop() {
      clearTimeout(closeTimer);
      if (isOpen) return;
      isOpen = true;
      pop.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
      renderBody();
    }

    function scheduleClose() {
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => {
        isOpen = false;
        pop.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }, 220);
    }

    function closeNow() {
      clearTimeout(closeTimer);
      isOpen = false;
      pop.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    }

    btn.addEventListener('mouseenter', openPop);
    btn.addEventListener('mouseleave', scheduleClose);
    pop.addEventListener('mouseenter', () => clearTimeout(closeTimer));
    pop.addEventListener('mouseleave', scheduleClose);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isOpen) closeNow();
      else openPop();
    });
    closeBtn.addEventListener('click', closeNow);
    document.addEventListener('click', (e) => {
      if (isOpen && !pop.contains(e.target) && e.target !== btn) closeNow();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen) closeNow();
    });


  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
