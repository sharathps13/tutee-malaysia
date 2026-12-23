/* Tutee Connect Malaysia: which version of the page a visitor sees, India ("in") or UAE ("ae"). India is also what
   the rest of the world sees. Loaded in <head> without defer, so the choice is made before the first paint.

   Order: ?region=ae / ?region=in in the address (to check either version from anywhere); then the visitor's own
   choice from the "See our UAE page" / "See our India page" links (a cookie, tc_uae or tc_india, kept for 180
   days); then the visitor's country, which the edge function netlify/edge-functions/region.js writes into
   <html data-region>; then a Dubai time zone; else India. Same scheme as the Australia site.

   In the HTML, <span data-rg="in"> and <span data-rg="ae"> hold the two versions of a sentence. As soon as the
   page is parsed, and before the deferred scripts run, the version that doesn't apply is removed, so Tutee AI,
   search and screen readers only ever meet one. Text built by the other scripts goes through TCRG.x(), which
   swaps the India phrases in the PHRASES table below for the UAE ones. To change UAE wording, edit it there. */
(function () {
  var D = document, root = D.documentElement, DAYS_180 = 180 * 24 * 60 * 60;
  function saved() {
    try { var m = /(?:^|;\s*)tc_(india|uae)=1/.exec(D.cookie || ''); if (m) return m[1] === 'uae' ? 'ae' : 'in'; } catch (e) {}
    try { var l = localStorage.getItem('tc-region'); if (l === 'ae' || l === 'in') return l; } catch (e) {}
    return '';
  }
  function byTimeZone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Dubai' ? 'ae' : 'in'; } catch (e) { return 'in'; }
  }
  function remember(r) {
    var end = '; path=/; samesite=lax' + (location.protocol === 'https:' ? '; secure' : '');
    try {
      D.cookie = (r === 'ae' ? 'tc_uae' : 'tc_india') + '=1; max-age=' + DAYS_180 + end;
      D.cookie = (r === 'ae' ? 'tc_india' : 'tc_uae') + '=; max-age=0' + end;
    } catch (e) {}
    try { localStorage.setItem('tc-region', r); } catch (e) {}
  }
  var q = '';
  try { q = new URLSearchParams(location.search).get('region') || ''; } catch (e) {}
  var server = root.getAttribute('data-region');
  var region = (q === 'ae' || q === 'in') ? q : (saved() || ((server === 'ae' || server === 'in') ? server : byTimeZone()));
  root.setAttribute('data-region', region);
  var AE = region === 'ae';

  /* India phrase -> UAE phrase, longest first where one contains another */
  var PHRASES = [
    ['call **+91 701-090-2329** (India) or **+971 55-379 9068** (UAE)', 'call **+971 55 379 9068** (UAE) or **+91 701-090-2329** (India)'],
    ['- **India office:** 1st Floor, ALA Corner Complex, Virugambakkam, Chennai 600092\n- **UAE office:** Tutee Connect LLC FZ, Meydan Grandstand, Dubai', '- **UAE office:** Tutee Connect LLC FZ, Meydan Grandstand, Dubai\n- **India office:** 1st Floor, ALA Corner Complex, Virugambakkam, Chennai 600092'],
    ['- India office: 1st Floor, ALA Corner Complex, Virugambakkam, Chennai 600092\n- UAE office: Tutee Connect LLC FZ, Meydan Grandstand, Dubai', '- UAE office: Tutee Connect LLC FZ, Meydan Grandstand, Dubai\n- India office: 1st Floor, ALA Corner Complex, Virugambakkam, Chennai 600092'],
    ['wa.me/917010902329', 'wa.me/971553799068'],
    ['- About **4 hours from Chennai**; lectures', '- About **7 hours from Dubai**, nonstop; lectures'],
    ['Malaysia is about **4 hours from Chennai** by air, so a short-notice trip home is easy. Penang has direct flights too, and Kuala Lumpur International Airport', 'Kuala Lumpur is about **7 hours from Dubai** on a nonstop flight, and Malaysia is **4 hours ahead** of UAE time. Penang and Borneo are one connection further. Kuala Lumpur International Airport'],
    ['- For **Indian nationals**, eligibility is **confirmed', '- Eligibility depends on **your nationality** and is **confirmed'],
    [', and **India is not currently one of them**', ', so tell us **your nationality** and we check the list for you'],
    [', and India is not currently one of them', ', so tell us your nationality and we will check the list for you'],
    [', and India is not one of them, so we check your eligibility before', ', so we check your nationality against the list before'],
    ['For Indian nationals, eligibility is confirmed', 'Eligibility depends on your nationality and is confirmed'],
    ['India is not on that list', 'We check your nationality'],
    ['Direct tie-ups with **national banks and private lenders** cover', 'The options depend on your nationality and residence: international student lenders and, for eligible Indian students, our **Indian bank and NBFC partners**. They cover']
  ];
  function x(s) {
    if (!AE || typeof s !== 'string') return s;
    for (var i = 0; i < PHRASES.length; i++) if (s.indexOf(PHRASES[i][0]) > -1) s = s.split(PHRASES[i][0]).join(PHRASES[i][1]);
    return s;
  }
  function data(v) {
    if (!AE) return v;
    if (typeof v === 'string') return x(v);
    if (Array.isArray(v)) return v.map(data);
    if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) { for (var k in v) v[k] = data(v[k]); }
    return v;
  }
  var info = AE
    ? { r: 'ae', cc: '+971', wa: '971553799068', tel: '+971 55 379 9068', home: 'the UAE', city: 'Dubai' }
    : { r: 'in', cc: '+91', wa: '917010902329', tel: '+91 70109 02329', home: 'India', city: 'Chennai' };
  info.x = x; info.data = data; info.phrases = PHRASES;
  window.TCRG = info;

  /* parsed, deferred scripts not yet run */
  D.addEventListener('readystatechange', function once() {
    if (D.readyState !== 'interactive') return;
    D.removeEventListener('readystatechange', once);
    [].forEach.call(D.querySelectorAll('[data-rg="' + (AE ? 'in' : 'ae') + '"]'), function (n) { n.parentNode.removeChild(n); });
    if (AE) [].forEach.call(D.querySelectorAll('a[href*="wa.me/91"]'), function (a) { a.href = a.getAttribute('href').replace(/wa\.me\/91\d+/, 'wa.me/' + info.wa); });
  });

  /* "See our UAE page" / "See our India page": remember the choice and open the page again in that version */
  D.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-set-region]');
    if (!a) return;
    e.preventDefault();
    remember(a.getAttribute('data-set-region') === 'ae' ? 'ae' : 'in');
    var url = location.href;
    try { var u = new URL(location.href); u.searchParams.delete('region'); u.hash = ''; url = u.href; } catch (err) {}
    if (url === location.href) location.reload(); else location.replace(url);
  });
})();
