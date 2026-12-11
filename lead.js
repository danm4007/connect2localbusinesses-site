/* Our HOA Office: lead form + first-touch source tracking.
   Put <div data-leadform></div> where a form should appear (add data-theme="dark" on dark backgrounds,
   data-interest="A walkthrough with Dan" to preselect). Leads post to the app, which saves them and emails Dan. */
(function () {
  var ENDPOINT = (window.LEAD_ENDPOINT || 'https://app.ourhoaoffice.com/leads');
  var store = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };

  // Remember how this visitor first arrived (search, a link, an ad campaign) for the whole visit.
  if (!store.get('ohoSource')) {
    var q = new URLSearchParams(location.search), parts = [];
    ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) { if (q.get(k)) parts.push(k.replace('utm_', '') + '=' + q.get(k)); });
    var ref = document.referrer && document.referrer.indexOf(location.host) === -1 ? document.referrer : '';
    store.set('ohoSource', (parts.join(' ') || (ref ? 'referrer ' + ref.slice(0, 160) : 'direct')) + ' | landed ' + location.pathname);
  }

  var forms = document.querySelectorAll('[data-leadform]');
  if (!forms.length) return;

  var css = '.lf{display:grid;grid-template-columns:1fr 1fr;gap:14px 16px;font:inherit}' +
    '.lf label{display:block;font-size:14px;font-weight:700}.lf label span{display:block;margin-bottom:6px}' +
    '.lf .opt{font-weight:500;opacity:.75}' +
    '.lf input,.lf select,.lf textarea{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:11px 12px;border:1.5px solid #9AA6B8;border-radius:10px;background:#fff;color:#14213D;font-weight:400}' +
    '.lf textarea{min-height:96px;resize:vertical}.lf .full{grid-column:1/-1}' +
    '.lf input:focus,.lf select:focus,.lf textarea:focus{outline:3px solid #B7791F;outline-offset:1px;border-color:#14213D}' +
    '.lf .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}' +
    '.lf button{min-height:52px;border-radius:999px;border:2px solid #14213D;background:#14213D;color:#fff;font-family:inherit;font-weight:700;font-size:17px;line-height:1;cursor:pointer;padding:14px 26px}' +
    '.lf button[disabled]{opacity:.6;cursor:wait}.lf .fine{font-size:13.5px;margin:0;opacity:.85}' +
    '.lf .msg{border-radius:10px;padding:12px 14px;font-size:15px;display:none}.lf .msg.err{display:block;background:#FBE4E1;color:#7A1B12}' +
    '.lf.dark label{color:#fff}.lf.dark .fine{color:#C9D1E3}.lf.dark .fine a{color:#fff}.lf.dark button{background:#fff;color:#14213D;border-color:#fff}' +
    '@media(max-width:640px){.lf{grid-template-columns:1fr}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function opts(list, sel) { return list.map(function (o) { return '<option' + (o === sel ? ' selected' : '') + '>' + o + '</option>'; }).join(''); }
  var ROLES = ['Board president', 'Board director or officer', 'Property manager', 'Management company owner', 'Webmaster or committee member', 'Homeowner', 'Other'];
  var MANAGED = ['Self-managed', 'Has a management company', 'Not sure'];
  var INTEREST = ['Board proposal and price', 'A walkthrough with Dan', 'A custom HOA app', 'A question'];
  var WANT = { custom: 'A custom HOA app', walkthrough: 'A walkthrough with Dan', question: 'A question' };

  Array.prototype.forEach.call(forms, function (box, n) {
    var id = 'lf' + n, dark = box.getAttribute('data-theme') === 'dark';
    box.innerHTML = '<form class="lf' + (dark ? ' dark' : '') + '" novalidate>' +
      '<label><span>Your name</span><input name="name" autocomplete="name" required maxlength="120"></label>' +
      '<label><span>Email</span><input name="email" type="email" autocomplete="email" required maxlength="190"></label>' +
      '<label><span>Phone <i class="opt">(optional)</i></span><input name="phone" type="tel" autocomplete="tel" maxlength="40"></label>' +
      '<label><span>HOA name</span><input name="hoa" autocomplete="organization" maxlength="160"></label>' +
      '<label><span>Number of homes</span><input name="homes" inputmode="numeric" maxlength="20" placeholder="186"></label>' +
      '<label><span>Your role</span><select name="role">' + opts(ROLES, 'Board president') + '</select></label>' +
      '<label><span>Management</span><select name="managed">' + opts(MANAGED) + '</select></label>' +
      '<label><span>What would you like?</span><select name="interest">' + opts(INTEREST, box.getAttribute('data-interest') || WANT[new URLSearchParams(location.search).get('want')] || INTEREST[0]) + '</select></label>' +
      '<label class="full"><span>Anything we should know? <i class="opt">(optional)</i></span><textarea name="message" maxlength="4000" placeholder="For example: our management company controls our records, and we want our own system."></textarea></label>' +
      '<label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>' +
      '<div class="full msg" role="alert"></div>' +
      '<div class="full" style="display:flex;flex-wrap:wrap;gap:14px;align-items:center"><button type="submit">Send my request</button>' +
      '<p class="fine">Dan replies personally within one business day. No spam, and your details are never shared. <a href="/privacy/">Privacy</a></p></div>' +
      '</form>';
    var f = box.querySelector('form'), msg = f.querySelector('.msg'), btn = f.querySelector('button'), t0 = Date.now();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      msg.className = 'full msg'; msg.textContent = '';
      var d = {}; Array.prototype.forEach.call(f.elements, function (el) { if (el.name) d[el.name] = el.value; });
      if (!d.name.trim()) return fail('Please add your name.', f.name);
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(d.email.trim())) return fail('Please add a valid email address.', f.email);
      d.elapsed = Date.now() - t0; d.page = location.pathname; d.source = store.get('ohoSource') || '';
      btn.disabled = true; btn.textContent = 'Sending…';
      fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Something went wrong.'); }); })
        .then(function () {
          store.set('ohoLeadName', d.name.trim().split(/\s+/)[0]);
          // Count the request in Google Analytics (when it's on) before leaving the page.
          var went = false, go = function () { if (!went) { went = true; location.href = '/thanks/'; } };
          if (window.gtag) {
            window.gtag('event', 'generate_lead', { method: d.interest, transport_type: 'beacon', event_callback: go });
            setTimeout(go, 1200);
          } else go();
        })
        .catch(function (err) {
          btn.disabled = false; btn.textContent = 'Send my request';
          fail(err.message + ' You can also email support@ourhoaoffice.com or call 631-880-9447.');
        });
    });
    function fail(text, el) { msg.className = 'full msg err'; msg.textContent = text; if (el) el.focus(); }
  });
})();
