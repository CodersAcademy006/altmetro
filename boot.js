// The first script of the page. It sits at a fixed address (not in a build folder), so it loads even when a build that was
// just published is not on every Cloudflare server yet. A plain script (not a module): the site's CSP allows no inline scripts.
// 1. Light or dark, set before the page draws, so it does not flash dark first.
// 2. If a file of this build does not load (a script, the style sheet, or the city data), the page waits and loads itself
//    again, twice at most within two minutes; then it asks for a reload. The page calls __bootOk() once its data has loaded.
(function () {
  try { document.documentElement.dataset.theme = localStorage.getItem('metroluru.theme') === 'light' ? 'light' : 'dark'; } catch (e) { document.documentElement.dataset.theme = 'dark'; }
  var KEY = 'metroluru.retry', failed = false;
  function tries() { try { var r = JSON.parse(sessionStorage.getItem(KEY) || 'null'); return r && Date.now() - r.t < 120000 ? r.n : 0; } catch (e) { return 0; } }
  function show(text) {
    var box = document.getElementById('boot-msg');
    if (!box) { box = document.createElement('div'); box.id = 'boot-msg'; box.setAttribute('role', 'status');
      box.style.cssText = 'position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:99;max-width:min(360px,90vw);padding:14px 18px;border-radius:12px;'
        + 'background:#f4f6fa;color:#10141c;font:600 14px/1.45 system-ui,sans-serif;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.35)';
      (document.body || document.documentElement).appendChild(box); }
    box.textContent = text;
  }
  function fail() {
    if (failed) return; failed = true; var n = tries();
    if (n < 2) { try { sessionStorage.setItem(KEY, JSON.stringify({ n: n + 1, t: Date.now() })); } catch (e) { /* private mode: one try only */ }
      show('The site was just updated. Loading it again…'); setTimeout(function () { location.reload(); }, 2500 * (n + 1)); }
    else show('The site was just updated and is not ready here yet. Please reload the page in a minute.');
  }
  // a script or style sheet of a build folder (/a/<build>/...) that does not load
  addEventListener('error', function (e) { var t = e.target, u = t && (t.src || t.href) || ''; if (t !== window && /\/a\/[0-9a-f]+\//.test(u)) fail(); }, true);
  window.__bootFail = fail;
  window.__bootOk = function () { try { sessionStorage.removeItem(KEY); } catch (e) { /* nothing kept */ } };
})();
