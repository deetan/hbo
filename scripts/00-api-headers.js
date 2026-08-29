/* HBO Max (Adria) — STEP 0: capture the API request headers the web app sends.
   WHY: since ~2026-08 the Beam API rejects bare cookie-auth calls with HTTP 400
   {"code":"invalid.headers","detail":"disco_client / disco_params / disco_device_info is missing"}.
   The values are per-client/per-device descriptors the SPA builds itself, so we don't reconstruct
   them — we wrap window.fetch, let the app make one of its own API calls, and reuse the headers
   it sent. Nothing is read out of the page or stored on disk: the values live only in
   window.__H for the lifetime of the tab, and steps 01/01c/02 pass that object straight to fetch.
   Run FIRST, on a logged-in play.hbomax.com tab, before 01. Re-running is a cheap no-op.
   Paste with a leading `await ` if your JS bridge doesn't await the returned promise. */
(async () => {
  const OK = /^(x-)?(disco|device)/i;
  if (!window.__hbHdrWrap) {
    window.__hbHdrWrap = 1;
    const orig = window.fetch;
    const grab = (H, bag) => { if (!H) return;
      const put = (k, v) => { if (OK.test(k)) bag[k] = v; };
      if (typeof H.forEach === 'function' && !Array.isArray(H)) H.forEach((v, k) => put(k, v));
      else if (Array.isArray(H)) H.forEach(([k, v]) => put(k, v));
      else Object.keys(H).forEach(k => put(k, H[k]));
    };
    window.fetch = function (a, b) {
      try {
        const u = (typeof a === 'string') ? a : (a && a.url) || '';
        if (/api\.hbomax\.com/.test(u) && !window.__H) {
          const bag = {}; grab(b && b.headers, bag); grab(a && a.headers, bag);
          if (Object.keys(bag).length >= 2) window.__H = bag;
        }
      } catch (e) {}
      return orig.apply(this, arguments);
    };
  }
  // Nudge the SPA into making one of its own API calls (a synthetic click is enough — only the
  // clipboard export in step 03 needs a *trusted* gesture).
  if (!window.__H) {
    const nav = [...document.querySelectorAll('a[href]')]
      .find(a => /^\/(movies|series)\/?$/.test(a.getAttribute('href') || '') && !location.pathname.startsWith(a.getAttribute('href')));
    if (nav) nav.click();
    for (let i = 0; i < 40 && !window.__H; i++) await new Promise(r => setTimeout(r, 250));
  }
  if (!window.__H) return { captured: false, hint: 'click Movies/Series in the site nav with the real computer tool, then re-run this' };
  const O = 'https://default.any-emea.prd.api.hbomax.com';
  const P = 'include=default&decorators=viewingHistory,isFavorite,contentAction,badges';
  const r = await fetch(`${O}/cms/routes/movies?${P}`, { credentials: 'include', headers: window.__H });
  return { captured: true, keys: Object.keys(window.__H).sort(), apiStatus: r.status };
})()
