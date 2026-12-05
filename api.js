// Tulay papunta sa Apps Script (Google Sheet + Drive). Ginagamit ng lahat ng screen: run('pangalanNgFunction', ...args)
(function () {
  window.run = function (fn) {
    var args = Array.prototype.slice.call(arguments, 1);
    var url = window.API_URL || '';
    if (!/^https:\/\/script\.google\.com\/.+\/exec/.test(url)) {
      return Promise.reject(new Error('Hindi pa nalalagay ang API_URL sa config.js'));
    }
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 90000) : null;
    // text/plain = "simple request": walang CORS preflight, kaya gumagana sa Apps Script
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn: fn, args: args }),
      redirect: 'follow',
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.text(); }, function () {
      throw new Error('Walang koneksyon sa internet o sa server. Subukan ulit.');
    }).then(function (t) {
      if (timer) clearTimeout(timer);
      var j;
      try { j = JSON.parse(t); } catch (e) {
        throw new Error('Hindi tama ang sagot ng server. Siguraduhing "Anyone" ang access ng deployment at ang /exec link ang nasa config.js.');
      }
      if (!j.ok) throw new Error(j.error || 'May error sa server');
      return j.data;
    }, function (e) {
      if (timer) clearTimeout(timer);
      if (e && e.name === 'AbortError') throw new Error('Natagalan masyado. Subukan ulit.');
      throw e;
    });
  };
})();
