/**
 * STU Landslagsledning (Kyorugi) – Återanvändbar Hamburger-meny (☰)
 * Visas ENDAST för inloggade användare med rollen Editor, Admin eller SuperAdmin.
 * Fast knapp (även i desktop-läge) bredvid ?-knappen uppe till höger.
 */
(function () {
  if (window.__STU_NAV_MENU_LOADED__) return;
  window.__STU_NAV_MENU_LOADED__ = true;

  const SUPABASE_URL = 'https://herpjzolhsbeuirhyhqx.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_joBK4EOxHkbQ6hAZMe-p6w_f2Nddras';
  const SCHEMA = 'stu_landslag';
  const PROJECT_REF = 'herpjzolhsbeuirhyhqx';
  const ORIGIN = 'https://stu-kyorugi.github.io';

  const MENU_GROUPS = [
    {
      title: 'Publikt',
      items: [
        { label: 'Startsida (Publik)', url: `${ORIGIN}/` },
        { label: 'Uttagna tävlingar 2027 (Events)', url: `${ORIGIN}/Events/2027/` },
        { label: 'Anmälan 2027 – Översikt', url: `${ORIGIN}/Anmälan/2027/` },
        { label: 'Vanliga frågor (FAQ)', url: `${ORIGIN}/faq.html` },
      ]
    },
    {
      title: 'Admin',
      items: [
        { label: 'Sitemap / Landslagsledning', url: `${ORIGIN}/Landslagsledning/` },
        { label: 'Admin – Användare & Roller', url: `${ORIGIN}/Landslagsledning/Admin/`, role: 'admin' },
        { label: 'Admin – Formulärsvar', url: `${ORIGIN}/Landslagsledning/Admin/formular.html`, role: 'admin' },
        { label: 'Admin – Jobb & Status', url: `${ORIGIN}/Landslagsledning/Admin/jobb.html`, role: 'admin', jobTrigger: 'update-events-2027.yml' },
        { label: 'Resultat – taekwondo.tv (Editor+)', url: `${ORIGIN}/Landslagsledning/Admin/jobb.html` },
        { label: 'Admin – FAQ', url: `${ORIGIN}/Landslagsledning/Admin/faq.html` },
      ]
    },
    {
      title: 'Ranking 2026 → 2027',
      items: [
        { label: 'Ranking – Miniorer', url: `${ORIGIN}/Landslagsledning/2027/Ranking-2026-miniorer.html` },
        { label: 'Ranking – Kadetter', url: `${ORIGIN}/Landslagsledning/2027/Ranking-2026-kadetter.html` },
        { label: 'Ranking – Juniorer', url: `${ORIGIN}/Landslagsledning/2027/Ranking-2026-juniorer.html` },
        { label: 'Ranking – Seniorer', url: `${ORIGIN}/Landslagsledning/2027/Ranking-2026-seniorer.html` },
      ]
    },
    {
      title: 'Dokument 2027',
      items: [
        { label: '2027 – Mappöversikt', url: `${ORIGIN}/Landslagsledning/2027/index.html` },
        { label: 'Uttagningskriterier 2027', url: `${ORIGIN}/Landslagsledning/2027/Uttagningskriterier-2027.html` },
        { label: 'Uttagningskriterier 2027 (Copy & paste)', url: `${ORIGIN}/Landslagsledning/2027/Uttagningskriterier-2027-kopiera.html` },
        { label: 'Kadett-VM 2027 (Read-only)', url: `${ORIGIN}/Landslagsledning/2027/Kadett-vm-2027.html` },
        { label: 'Senior-VM & Hösten 2027 (Read-only)', url: `${ORIGIN}/Landslagsledning/2027/Senior-host-2027.html` },
        { label: 'Reglemente Art. 7 (WIP)', url: `${ORIGIN}/Landslagsledning/2027/Reglemente-artikel-7-2027.html` },
      ]
    },
    {
      title: 'Formulär 2027',
      items: [
        { label: 'Kadett-VM – 1:a & 2:a', url: `${ORIGIN}/Anmälan/2027/kadett-vm-1-2.html`, badge: 'Öppen' },
        { label: 'Kadett-VM – Allmän', url: `${ORIGIN}/Anmälan/2027/kadett-vm-allman.html`, badge: 'Öppen' },
        { label: 'Senior-VM – 1:a & 2:a', url: `${ORIGIN}/Anmälan/2027/senior-vm-1-2.html`, badge: 'Ej aktiv' },
        { label: 'Senior-VM – Allmän', url: `${ORIGIN}/Anmälan/2027/senior-vm-allman.html`, badge: 'Ej aktiv' },
        { label: 'Junior-EM – 1:a & 2:a', url: `${ORIGIN}/Anmälan/2027/junior-em-1-2.html`, badge: 'Ej aktiv' },
        { label: 'Junior-EM – Allmän', url: `${ORIGIN}/Anmälan/2027/junior-em-allman.html`, badge: 'Ej aktiv' },
        { label: 'U21-EM – 1:a & 2:a', url: `${ORIGIN}/Anmälan/2027/u21-em-1-2.html`, badge: 'Ej aktiv' },
        { label: 'U21-EM – Allmän', url: `${ORIGIN}/Anmälan/2027/u21-em-allman.html`, badge: 'Ej aktiv' },
        { label: 'U21-VM – 1:a & 2:a', url: `${ORIGIN}/Anmälan/2027/u21-vm-1-2.html`, badge: 'Ej aktiv' },
        { label: 'U21-VM – Allmän', url: `${ORIGIN}/Anmälan/2027/u21-vm-allman.html`, badge: 'Ej aktiv' },
        { label: 'Kadett-EM – 1:a & 2:a', url: `${ORIGIN}/Anmälan/2027/kadett-em-1-2.html`, badge: 'Ej aktiv' },
        { label: 'Kadett-EM – Allmän', url: `${ORIGIN}/Anmälan/2027/kadett-em-allman.html`, badge: 'Ej aktiv' },
        { label: 'Landslagsläger 2027 – Intresseanmälan', url: `${ORIGIN}/Anmälan/2027/landslagslager.html`, badge: 'Ej aktiv' },
      ]
    },
    {
      title: 'Protokoll 2026 & 2025',
      items: [
        { label: 'Protokoll 2026 – Översikt', url: `${ORIGIN}/Landslagsledning/2026/protokoll/index.html` },
        { label: '2026-12-21 LL-möte Beslut 2027', url: `${ORIGIN}/Landslagsledning/2026/protokoll/20261221-llmote-beslut-2027.html` },
        { label: '2026-12-21 Kallelse LL-möte', url: `${ORIGIN}/Landslagsledning/2026/protokoll/20261221-kallelse-llmote.html` },
        { label: '2026-10-28 Uttagning U21-EM', url: `${ORIGIN}/Landslagsledning/2026/protokoll/20261028-llmote-uttagning-u21-em.html` },
        { label: '2026-09-30 LL-möte U21-EM', url: `${ORIGIN}/Landslagsledning/2026/protokoll/20260930-llmote-u21-em.html` },
        { label: 'Förslag Head of Team J-VM', url: `${ORIGIN}/Landslagsledning/2026/protokoll/forslag-head-of-team-jvm.html` },
        { label: '2026-02-03 Admingrupp LL', url: `${ORIGIN}/Landslagsledning/2026/protokoll/20260203-mote-admingrupp-ll.html` },
        { label: '2026-01-08 LL-möte', url: `${ORIGIN}/Landslagsledning/2026/protokoll/20260108-mote-landslagsledning.html` },
        { label: 'Protokoll 2025 – Översikt', url: `${ORIGIN}/Landslagsledning/2025/protokoll/index.html` },
        { label: '2025-12-16 LL-möte', url: `${ORIGIN}/Landslagsledning/2025/protokoll/20251216-mote-landslagsledning.html` },
      ]
    },
    {
      title: 'Masterdokument (SuperAdmin)',
      items: [
        { label: 'Tävlingskalender & Mästerskap 2027 (Drive)', url: 'https://docs.google.com/document/d/1L_EY8xp3jfDR2xz7Fe4PanlySDJZk2uQTxFnaUHgs7A/edit', role: 'superadmin' },
      ]
    }
  ];

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normUrl(u) {
    try {
      const parsed = new URL(u, window.location.origin);
      return decodeURIComponent(parsed.pathname).replace(/\/index\.html$/i, '/').toLowerCase();
    } catch (e) {
      return String(u || '').toLowerCase();
    }
  }

  const AUTH_KEY = 'sb-' + PROJECT_REF + '-auth-token';

  function readStoredSession() {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return (parsed && parsed.currentSession) ? parsed.currentSession : parsed;
    } catch (e) {
      return null;
    }
  }

  async function refreshSession(refreshToken) {
    if (!refreshToken) return null;
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ refresh_token: refreshToken })
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (!data || !data.access_token) return null;
      if (!data.expires_at && data.expires_in) {
        data.expires_at = Math.floor(Date.now() / 1000) + Number(data.expires_in);
      }
      localStorage.setItem(AUTH_KEY, JSON.stringify(data));
      try {
        window.dispatchEvent(new CustomEvent('stu:auth-refreshed', { detail: data }));
      } catch (_) {}
      return data;
    } catch (e) {
      return null;
    }
  }

  async function fetchRoleWithToken(token) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_my_role`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: 'Bearer ' + token,
        'Content-Profile': SCHEMA,
        'Content-Type': 'application/json'
      },
      body: '{}'
    });
    return res;
  }

  async function getValidAccessToken() {
    let session = readStoredSession();
    if (!session) return null;
    const now = Math.floor(Date.now() / 1000);
    if (!session.access_token || (session.expires_at && session.expires_at < now + 60)) {
      session = await refreshSession(session.refresh_token);
      if (!session || !session.access_token) return null;
    }
    return session.access_token;
  }

  async function getMyRole() {
    try {
      let token = await getValidAccessToken();
      if (!token) return null;
      let res = await fetchRoleWithToken(token);
      if (res.status === 401) {
        const s = readStoredSession();
        const refreshed = s && s.refresh_token ? await refreshSession(s.refresh_token) : null;
        if (!refreshed || !refreshed.access_token) return null;
        res = await fetchRoleWithToken(refreshed.access_token);
      }
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    }
  }

  function injectStyles() {
    if (document.getElementById('stu-nav-menu-style')) return;
    const style = document.createElement('style');
    style.id = 'stu-nav-menu-style';
    style.textContent = `
      .stu-nav-fab {
        position: fixed;
        top: 14px;
        right: 58px;
        z-index: 9997;
        width: 36px;
        height: 36px;
        border-radius: 50%;
        border: 2px solid #fecc00;
        background: #002b5c;
        color: #ffffff;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
        font-size: 1.05rem;
        font-weight: 700;
        line-height: 1;
        cursor: pointer;
        box-shadow: 0 4px 14px rgba(0, 43, 92, 0.28);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.15s ease, background 0.15s ease;
      }
      .stu-nav-fab:hover, .stu-nav-fab[aria-expanded="true"] {
        background: #004b8d;
        transform: scale(1.06);
      }
      .stu-nav-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.35);
        z-index: 10000;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.18s ease;
      }
      .stu-nav-backdrop.open {
        opacity: 1;
        pointer-events: auto;
      }
      .stu-nav-drawer {
        position: fixed;
        top: 0;
        right: 0;
        height: 100vh;
        width: min(360px, 92vw);
        background: #ffffff;
        border-left: 4px solid #fecc00;
        box-shadow: -12px 0 36px rgba(15, 23, 42, 0.22);
        z-index: 10001;
        display: flex;
        flex-direction: column;
        transform: translateX(100%);
        transition: transform 0.2s ease;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
        color: #1e293b;
      }
      .stu-nav-drawer.open { transform: translateX(0); }
      .stu-nav-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0.9rem 1.05rem;
        background: linear-gradient(135deg, #002b5c 0%, #004b8d 100%);
        color: #ffffff;
      }
      .stu-nav-head strong { font-size: 0.98rem; display: block; }
      .stu-nav-role {
        font-size: 0.72rem;
        color: #fecc00;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }
      .stu-nav-close {
        border: none;
        background: transparent;
        color: #ffffff;
        font-size: 1.3rem;
        cursor: pointer;
        padding: 0.15rem 0.4rem;
        line-height: 1;
      }
      .stu-nav-search-wrap {
        padding: 0.7rem 0.9rem;
        border-bottom: 1px solid #e2e8f0;
        background: #f8fafc;
      }
      .stu-nav-search {
        width: 100%;
        padding: 0.48rem 0.7rem;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        font-size: 0.88rem;
        font-family: inherit;
        outline: none;
      }
      .stu-nav-search:focus { border-color: #004b8d; box-shadow: 0 0 0 2px rgba(0, 75, 141, 0.15); }
      .stu-nav-body {
        flex: 1 1 auto;
        overflow-y: auto;
        padding: 0.65rem 0.85rem 1.5rem;
      }
      .stu-nav-group {
        margin-bottom: 0.65rem;
        border: 1px solid #e2e8f0;
        border-radius: 9px;
        overflow: hidden;
      }
      .stu-nav-group summary {
        list-style: none;
        cursor: pointer;
        padding: 0.52rem 0.75rem;
        background: #f8fafc;
        color: #002b5c;
        font-weight: 700;
        font-size: 0.84rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        user-select: none;
      }
      .stu-nav-group summary::-webkit-details-marker { display: none; }
      .stu-nav-group[open] summary { border-bottom: 1px solid #e2e8f0; background: #eff6ff; }
      .stu-nav-list { display: flex; flex-direction: column; }
      .stu-nav-link {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        padding: 0.46rem 0.75rem;
        font-size: 0.83rem;
        color: #334155;
        text-decoration: none;
        border-bottom: 1px solid #f1f5f9;
      }
      .stu-nav-link:last-child { border-bottom: none; }
      .stu-nav-link:hover { background: #f1f5f9; color: #002b5c; }
      .stu-nav-link.active {
        background: #dbeafe;
        color: #002b5c;
        font-weight: 700;
      }
      .stu-nav-badge {
        font-size: 0.64rem;
        font-weight: 700;
        padding: 0.08rem 0.4rem;
        border-radius: 999px;
        text-transform: uppercase;
        flex: 0 0 auto;
      }
      .stu-nav-badge.open { background: #dcfce7; color: #166534; }
      .stu-nav-badge.closed { background: #fee2e2; color: #991b1b; }
      .stu-nav-hidden { display: none !important; }
      .stu-nav-row {
        display: flex;
        align-items: center;
        border-bottom: 1px solid #f1f5f9;
      }
      .stu-nav-row:last-child { border-bottom: none; }
      .stu-nav-row .stu-nav-link { flex: 1 1 auto; border-bottom: none; }
      .stu-nav-job-btn {
        flex: 0 0 auto;
        margin-right: 0.5rem;
        width: 26px;
        height: 26px;
        border-radius: 6px;
        border: 1px solid #cbd5e1;
        background: #f8fafc;
        color: #002b5c;
        font-size: 0.92rem;
        line-height: 1;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .stu-nav-job-btn:hover { background: #dbeafe; border-color: #004b8d; }
      .stu-nav-job-btn:disabled { opacity: 0.55; cursor: wait; }
      @keyframes stuSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      .stu-nav-job-btn.spinning { animation: stuSpin 0.8s linear infinite; }
      .stu-nav-toast {
        margin: 0.45rem 0.85rem 0;
        padding: 0.45rem 0.65rem;
        border-radius: 7px;
        font-size: 0.78rem;
        font-weight: 600;
        display: none;
      }
      .stu-nav-toast.show { display: block; }
      .stu-nav-toast.ok { background: #dcfce7; color: #166534; }
      .stu-nav-toast.err { background: #fee2e2; color: #991b1b; }
    `;
    document.head.appendChild(style);
  }

  let mountedEls = null;
  let lastRole = null;
  let syncing = false;

  function unmountMenu() {
    if (!mountedEls) return;
    mountedEls.btn.remove();
    mountedEls.backdrop.remove();
    mountedEls.drawer.remove();
    mountedEls = null;
    lastRole = null;
  }

  function mountMenu(role) {
    if (mountedEls && lastRole === role) return;
    unmountMenu();
    lastRole = role;

    injectStyles();
    const isAdminOrSuper = role === 'Admin' || role === 'SuperAdmin';
    const isSuperAdmin = role === 'SuperAdmin';
    const curNorm = normUrl(window.location.href);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stu-nav-fab';
    btn.setAttribute('aria-label', 'Snabbmeny för STU Kyorugi');
    btn.setAttribute('aria-expanded', 'false');
    btn.title = 'Snabbmeny (Editor+)';
    btn.innerHTML = '&#9776;';

    const backdrop = document.createElement('div');
    backdrop.className = 'stu-nav-backdrop';

    const drawer = document.createElement('aside');
    drawer.className = 'stu-nav-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-label', 'Snabbmeny');

    const groupsHtml = MENU_GROUPS.map(g => {
      const items = g.items.filter(it =>
        !it.role
        || (it.role === 'admin' && isAdminOrSuper)
        || (it.role === 'superadmin' && isSuperAdmin)
      );
      if (items.length === 0) return '';
      const hasActive = items.some(it => normUrl(it.url) === curNorm);
      const linksHtml = items.map(it => {
        const isActive = normUrl(it.url) === curNorm;
        const badgeHtml = it.badge
          ? `<span class="stu-nav-badge ${it.badge === 'Öppen' ? 'open' : 'closed'}">${esc(it.badge)}</span>`
          : '';
        if (it.jobTrigger && isAdminOrSuper) {
          return `<div class="stu-nav-row"><a class="stu-nav-link${isActive ? ' active' : ''}" href="${esc(it.url)}"><span>${esc(it.label)}</span>${badgeHtml}</a><button type="button" class="stu-nav-job-btn" data-job-trigger="${esc(it.jobTrigger)}" title="Kör SimplyCompete-validering nu (Admin+)" aria-label="Kör jobb nu">&#8635;</button></div>`;
        }
        return `<a class="stu-nav-link${isActive ? ' active' : ''}" href="${esc(it.url)}"><span>${esc(it.label)}</span>${badgeHtml}</a>`;
      }).join('');
      return `
        <details class="stu-nav-group"${hasActive ? ' open' : ''}>
          <summary><span>${esc(g.title)}</span><span>&#9662;</span></summary>
          <div class="stu-nav-list">${linksHtml}</div>
        </details>
      `;
    }).join('');

    drawer.innerHTML = `
      <div class="stu-nav-head">
        <div>
          <strong>STU Kyorugi – Meny</strong>
          <span class="stu-nav-role">${esc(role)}</span>
        </div>
        <button type="button" class="stu-nav-close" aria-label="Stäng meny">&times;</button>
      </div>
      <div class="stu-nav-search-wrap">
        <input type="search" class="stu-nav-search" placeholder="Sök sida…">
      </div>
      <div class="stu-nav-toast" role="status"></div>
      <div class="stu-nav-body">${groupsHtml}</div>
    `;

    document.body.appendChild(btn);
    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);
    mountedEls = { btn, backdrop, drawer };

    const toastEl = drawer.querySelector('.stu-nav-toast');
    function showToast(msg, isErr) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.className = 'stu-nav-toast show ' + (isErr ? 'err' : 'ok');
      clearTimeout(toastEl._t);
      toastEl._t = setTimeout(() => { toastEl.classList.remove('show'); }, 6000);
    }

    drawer.querySelectorAll('[data-job-trigger]').forEach(jb => {
      jb.addEventListener('click', async (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const wf = jb.getAttribute('data-job-trigger');
        jb.disabled = true;
        jb.classList.add('spinning');
        try {
          const token = await getValidAccessToken();
          if (!token) throw new Error('Inte inloggad – ladda om och logga in.');
          const res = await fetch(`${SUPABASE_URL}/functions/v1/trigger-gh-job`, {
            method: 'POST',
            headers: {
              Authorization: 'Bearer ' + token,
              apikey: SUPABASE_KEY,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ workflow: wf })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
          showToast('✓ Jobbet har startats på GitHub Actions!', false);
        } catch (err) {
          showToast(err.message || 'Kunde inte starta jobbet.', true);
        } finally {
          jb.disabled = false;
          jb.classList.remove('spinning');
        }
      });
    });

    const searchInput = drawer.querySelector('.stu-nav-search');
    const closeBtn = drawer.querySelector('.stu-nav-close');
    const groups = Array.from(drawer.querySelectorAll('.stu-nav-group'));

    function setOpen(open) {
      backdrop.classList.toggle('open', open);
      drawer.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) setTimeout(() => searchInput.focus(), 50);
    }

    btn.addEventListener('click', () => setOpen(!drawer.classList.contains('open')));
    backdrop.addEventListener('click', () => setOpen(false));
    closeBtn.addEventListener('click', () => setOpen(false));

    searchInput.addEventListener('input', () => {
      const q = (searchInput.value || '').trim().toLowerCase();
      groups.forEach(g => {
        const links = Array.from(g.querySelectorAll('.stu-nav-link'));
        let vis = 0;
        links.forEach(a => {
          const ok = !q || a.textContent.toLowerCase().includes(q) || (a.getAttribute('href') || '').toLowerCase().includes(q);
          a.classList.toggle('stu-nav-hidden', !ok);
          if (ok) vis++;
        });
        g.classList.toggle('stu-nav-hidden', vis === 0);
        if (q && vis > 0) g.open = true;
      });
    });
  }

  async function init() {
    if (syncing) return;
    syncing = true;
    try {
      const role = await getMyRole();
      if (role === 'Editor' || role === 'Admin' || role === 'SuperAdmin') {
        mountMenu(role);
      } else {
        unmountMenu();
      }
    } finally {
      syncing = false;
    }
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mountedEls && mountedEls.drawer.classList.contains('open')) {
      mountedEls.backdrop.classList.remove('open');
      mountedEls.drawer.classList.remove('open');
      mountedEls.btn.setAttribute('aria-expanded', 'false');
    }
  });

  window.addEventListener('storage', (e) => {
    if (e.key === AUTH_KEY || e.key === null) init();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') init();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
