// Tulay papunta sa Apps Script (ang link ay galing sa pallet-config.js) (Google Sheet + Drive). Ginagamit ng lahat ng screen: run('pangalanNgFunction', ...args)
(function () {
  // err.retry = true  ->  problema sa koneksyon o deployment: pwedeng ulitin mamaya (ginagamit ng queue)
  function retry_(e) { e.retry = true; return e; }
  // Ang mga function na ito ay nangangailangan ng admin PIN (galing sa main app lang)
  var ADMIN = { getRows: 1, getRowsRange: 1, deleteCount: 1, addRejectType: 1, saveGuidePhoto: 1, deleteGuidePhoto: 1, addPalletSize: 1, removePalletSize: 1 };
  function adminPin() {
    try { return sessionStorage.getItem('rp_admin_pin') || localStorage.getItem('rp_admin_pin') || ''; } catch (e) { return ''; }
  }
  window.run = function (fn) {
    var args = Array.prototype.slice.call(arguments, 1);
    var url = window.API_URL || '';
    if (!/^https:\/\/script\.google\.com\/.+\/exec/.test(url)) {
      return Promise.reject(new Error('Hindi makita ang link ng Apps Script. Tingnan ang pallet-config.js (dapat may window.API_URL na nagtatapos sa /exec)'));
    }
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 90000) : null;
    // text/plain = "simple request": walang CORS preflight, kaya gumagana sa Apps Script
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn: fn, args: args, pin: ADMIN[fn] ? adminPin() : undefined }),
      redirect: 'follow',
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.text(); }, function () {
      throw retry_(new Error('Walang koneksyon sa internet o sa server. Subukan ulit.'));
    }).then(function (t) {
      if (timer) clearTimeout(timer);
      var j;
      try { j = JSON.parse(t); } catch (e) {
        throw retry_(new Error('Hindi tama ang sagot ng server. Siguraduhing "Anyone" ang access ng deployment at ang /exec link ang nasa config.js.'));
      }
      if (!j.ok) {
        var err = new Error(j.error || 'May error sa server');
        if (j.retry) { err.retry = true; err.server = true; }   // pansamantalang problema sa server: pwedeng ulitin mamaya
        if (/^(Maling PIN|PIN_NOT_SET|Maraming maling PIN)/.test(j.error || '')) {
          err.pinfail = true;
          try { window.dispatchEvent(new CustomEvent('pinfail', { detail: j.error })); } catch (e) {}
        }
        throw err;
      }
      return j.data;
    }, function (e) {
      if (timer) clearTimeout(timer);
      if (e && e.name === 'AbortError') throw retry_(new Error('Natagalan masyado. Subukan ulit.'));
      throw e;
    });
  };
})();
