/* ---------- Phone layouts (assets/css/phone-layouts.css) ----------
   Up to 760px wide, these sections use a layout made for a thumb instead of a shrunken desktop scene:
     01 Why Malaysia    photo tiles, tap one to read it
     02 Destinations    a tab per region
     03 What we do      nine icon buttons, the text under them
     04 Universities    a ranked list, five first and then all twelve
     05 Student Pass    one step at a time, Back and Next
     07 Life            three tabs: food, festivals, phrases
     08 Escapes         trip cards you swipe
     09 Funding         three tabs: scholarships, loans, work
     Key facts          figure cards (static, in index.html), then four quick answers and a button for the rest
     Footer             contact buttons first, flags three across, Explore folded
   Home is CSS only. Course finder, Family, Stories, FAQ and Free evaluation keep their usual design.

   Nothing is written twice: the words come from the same data the desktop scenes use (window.WHY, CX, SVC, BRK and
   window.TCDATA, already in the right India / UAE wording) or from the page itself, so edit them there. The layouts
   are built the first time the screen is phone-width; wider screens never build them. */
(function () {
  'use strict';
  var html = document.documentElement, phone = window.matchMedia('(max-width: 760px)');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var x = function (s) { return window.TCRG && TCRG.x ? TCRG.x(s) : s; };
  var P = './assets/img/photos/', D = window.TCDATA || {};
  // every photo here has a small copy made for phones: <name>-p.jpg
  var pic = function (n, alt, cls) { return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + P + n + '-p.jpg" alt="' + esc(alt || '') + '" loading="lazy" decoding="async">'; };
  var svg = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var head = function (k, h, p) { return '<div class="mv-head"><p class="kick">' + k + '</p><h2 class="h2">' + h + '</h2>' + (p ? '<p class="mv-lead">' + p + '</p>' : '') + '</div>'; };
  var cta = function (t, href) { return '<a class="btn btn--sun mv-btn" href="' + (href || '#plan-form') + '">' + esc(t) + ' <span aria-hidden="true">→</span></a>'; };
  var arrow = ' <span aria-hidden="true">→</span>';

  // tabs: a row of buttons and one panel each
  function tabs(id, label, cls, names, panels) {
    return '<div class="' + cls + '" role="tablist" aria-label="' + esc(label) + '">' + names.map(function (n, i) {
      return '<button type="button" role="tab" id="' + id + '-t' + i + '" aria-controls="' + id + '-p' + i + '" aria-selected="' + (i === 0) + '"' + (i ? ' tabindex="-1"' : '') + '>' + n + '</button>';
    }).join('') + '</div><div class="mv-panels">' + panels.map(function (h, i) {
      return '<div role="tabpanel" id="' + id + '-p' + i + '" aria-labelledby="' + id + '-t' + i + '"' + (i ? ' hidden' : '') + '>' + h + '</div>';
    }).join('') + '</div>';
  }
  function pickTab(b, focus) {
    var list = b.parentNode, all = $$('[role="tab"]', list), i = all.indexOf(b);
    all.forEach(function (t, k) { t.setAttribute('aria-selected', String(k === i)); if (k === i) t.removeAttribute('tabindex'); else t.tabIndex = -1; });
    $$('.mv-panels > [role="tabpanel"]', list.parentNode).forEach(function (p, k) { p.hidden = k !== i; });
    if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: b.offsetLeft - (list.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
    if (focus) b.focus({ preventScroll: true });
  }

  // ---------- the sections ----------
  var BUILD = {
    why: function () {
      if (!window.WHY) return '';
      var line = $('#why-title em');
      return head('01 · Why Malaysia', 'World-ranked degrees. <em>' + esc(line ? line.textContent.trim() : '') + '</em>', 'Eight reasons. Tap a photo to read it.') +
        '<div class="mv-tiles">' + window.WHY.map(function (w, i) {
          return '<button type="button" class="mv-tile' + (i === 0 || i === 3 ? ' is-wide' : '') + '" aria-expanded="false">' + pic(w.img) +
            '<i class="mv-plus" aria-hidden="true"></i>' + (w.stat ? '<b>' + esc(w.stat) + (w.unit ? ' ' + esc(w.unit) : '') + '</b>' : '') +
            '<strong>' + esc(w.h || w.phrase.join(' ')) + '</strong><span hidden>' + esc(w.p) + '</span></button>';
        }).join('') + '</div>';
    },

    places: function () {
      if (!D.places) return '';
      var city = window.TCRG ? TCRG.city : 'Chennai';
      return head('02 · Where you could live', 'Five regions <em>to live in.</em>') +
        tabs('mv-pl', 'Regions', 'mv-chips', D.places.map(function (p) { return esc(p.name); }), D.places.map(function (p) {
          return '<div class="mv-photo">' + pic(p.img) + '<div class="mv-over"><small>' + esc(p.tag) + '</small><h3>' + esc(p.name) + '</h3></div></div>' +
            '<p class="mv-text">' + esc(p.text) + '</p>' +
            '<div class="mv-two"><div class="mv-card"><b>' + p.count + '</b><small>campuses</small></div>' +
            '<div class="mv-card"><b>' + esc(p.trip) + '</b><small>from ' + esc(city) + ' · ' + esc(p.how) + '</small></div></div>' +
            '<p class="mv-note">Featuring ' + esc(p.chips.join(', ')) + '</p>' + cta('Shortlist Campuses') +
            '<a class="btn btn--glass mv-btn" href="' + p.href + '" target="_blank" rel="opener">See all ' + p.count + ' campuses</a>';
        }));
    },

    services: function () {
      var S = window.SVC; if (!S) return '';
      return head('03 · What we do', 'Nine services, <em>one counsellor.</em>', 'The same person handles your file from first question to first week.') +
        tabs('mv-sv', 'Services', 'mv-grid', S.map(function (s) { return '<span class="mv-ic" style="background:' + s.color + '">' + svg(s.icon) + '</span>' + esc(s.title); }), S.map(function (s) {
          return '<div class="mv-card"><h3>' + esc(s.title) + '</h3><small>' + esc(s.sub) + '</small><p>' + esc(s.text) + '</p><a class="mv-link" href="' + s.href + '">' + esc(s.cta) + arrow + '</a></div>';
        }));
    },

    unis: function () {
      var U = window.CX && CX.unis; if (!U) return '';
      var COL = ['#1B2A6B', '#8E2F57', '#0E5C5A', '#B4531A', '#4A2F8E', '#0A6B8A'];
      var code = function (n) { var m = /\(([^)]+)\)/.exec(n) || /^([A-Z]{3,})\b/.exec(n); return m ? m[1] : n.split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase(); };
      return head('04 · Top 12 in Malaysia · QS 2027', 'Twelve top universities, <em>one shortlist.</em>') +
        '<ol class="mv-list" data-mv-more="5">' + U.map(function (u, i) {
          return '<li' + (i > 4 ? ' hidden' : '') + '><a class="mv-row" href="./universities.html?q=' + encodeURIComponent(code(u.name).length > 2 ? code(u.name) : u.name) + '" target="_blank" rel="opener"><b class="mv-rank">' + u.rank + '</b>' +
            '<span class="mv-crest" style="background:' + COL[i % 6] + '" aria-hidden="true">' + esc(code(u.name)) + '</span>' +
            '<span class="mv-main"><strong>' + esc(u.name.replace(/ \([^)]+\)$/, '')) + '</strong><small>' + esc(u.location) + ' · ' + (/Private/.test(u.type) ? 'Private' : 'Public') + '</small></span></a></li>';
        }).join('') + '</ol><button type="button" class="btn btn--glass mv-btn" data-mv-all>Show all ' + U.length + '</button>';
    },

    journey: function () {
      var S = window.CX && CX.steps; if (!S) return '';
      return head('05 · The Student Pass, step by step', 'From offer letter <em>to arrivals hall.</em>', 'Malaysia runs no credibility interview, so the decisive work is on paper.') +
        '<div class="mv-steps" role="group" aria-label="Student Pass steps"><div class="mv-photo mv-step-ph">' + pic(S[0].img, S[0].alt) + '</div>' +
        '<div class="mv-stack" aria-live="polite">' + S.map(function (s, i) {
          return '<div class="mv-step' + (i ? '' : ' is-on') + '"' + (i ? ' aria-hidden="true"' : '') + '><small>Step ' + (i + 1) + ' of ' + S.length + ' · ' + esc(s.tag) + '</small><h3>' + esc(s.title) + '</h3><p>' + esc(s.text) + '</p>' +
            (s.note ? '<p class="mv-note">' + esc(s.note) + '</p>' : '') + (s.cta ? '<a class="mv-link" href="#plan-form"' + (i ? ' tabindex="-1"' : '') + '>' + esc(s.cta) + arrow + '</a>' : '') + '</div>';
        }).join('') + '</div>' +
        '<div class="mv-bar" aria-hidden="true"><i style="width:' + 100 / S.length + '%"></i></div>' +
        '<div class="mv-nav"><button type="button" data-mv-go="-1" disabled>Back</button><button type="button" data-mv-go="1">Next</button></div></div>';
    },

    life: function () {
      var food = ['l-nasi', 'l-satay', 'l-laksa', 'l-petaling', 'l-spread'].map(function (n) {
        var im = $('.gal img[src*="' + n + '.jpg"]'), f = im && im.closest('figure'); if (!f) return '';
        return '<figure class="mv-photo">' + pic(n) + '<figcaption class="mv-over"><strong>' + esc($('b', f).textContent) + '</strong><small>' + esc($('span', f).textContent) + '</small></figcaption></figure>';
      }).join('');
      var fest = (D.fest || []).map(function (f) {
        return '<li class="mv-row">' + pic(f.img, '', 'mv-thumb') + '<span class="mv-main"><strong>' + esc(f.name) + '</strong><small>' + esc(f.when) + '</small></span></li>';
      }).join('');
      var voice = 'speechSynthesis' in window, speaker = '<span class="mv-say">' + svg('<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.500a5 5 0 0 1 0 7M18.500 5.500a9 9 0 0 1 0 13"/>') + '</span>';
      var say = $$('#life .chip[data-my]').map(function (c) {
        var my = c.getAttribute('data-my'), en = c.getAttribute('data-en');
        var h = '<span class="mv-main"><strong class="mv-my" lang="ms">' + esc(my) + '</strong><small>' + esc(c.getAttribute('data-pr').replace(/\//g, '')) + '</small></span><b>' + esc(en) + '</b>';
        return '<li>' + (voice ? '<button type="button" class="mv-row" data-mv-say="' + esc(my) + '" aria-label="Listen to ' + esc(my) + ', ' + esc(en) + '">' + h + speaker + '</button>' : '<div class="mv-row">' + h + '</div>') + '</li>';
      }).join('');
      if (!food || !fest || !say) return '';
      return head('07 · Life in Malaysia', 'Jom makan. <em>Then celebrate.</em>') +
        tabs('mv-lf', 'Life in Malaysia', 'mv-seg', ['Food', 'Festivals', 'Phrases'], ['<div class="mv-food">' + food + '</div>', '<ul class="mv-list">' + fest + '</ul>', '<ul class="mv-list">' + say + '</ul>']);
    },

    escapes: function () {
      var E = window.BRK && BRK.ESC; if (!E) return '';
      return head('08 · Semester breaks', 'Islands, rainforest <em>and tea hills.</em>') +
        '<ul class="mv-swipe" tabindex="0" aria-label="Twelve trips. Swipe sideways to see them all.">' + E.map(function (e) {
          return '<li class="mv-trip">' + pic(e.img, e.name) + '<div><small>' + esc(e.region) + ' · ' + esc(e.trip) + '</small><h3>' + esc(e.name) + '</h3>' +
            '<p><b>Getting there:</b> ' + esc(e.get) + '</p><p><b>Best time:</b> ' + esc(e.best) + '</p></div></li>';
        }).join('') + '</ul><div class="mv-dots" aria-hidden="true">' + E.map(function (e, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>';
    },

    money: function () {
      if (!D.fund) return '';
      var tick = svg('<path d="M20 6 9 17l-5-5"/>');
      var logos = D.lenders ? '<h4 class="mv-sub">Our education-loan partners</h4><ul class="mv-logos">' + D.lenders.map(function (l) { return '<li><img src="./assets/img/partners/' + l.f + '" alt="' + esc(l.n) + '" loading="lazy" decoding="async"></li>'; }).join('') + '</ul>' : '';
      return head('09 · Scholarships, loans &amp; work', 'Fund it smart, <em>work the breaks.</em>') +
        tabs('mv-fu', 'Ways to pay', 'mv-seg', ['Scholarships', 'Loans', 'Work'], D.fund.map(function (c, i) {
          return '<div class="mv-photo mv-fund-ph">' + pic(c.img) + '</div><h3>' + esc(x(c.title)).replace(/\*([^*]+)\*/, '<em>$1</em>') + '</h3><p class="mv-text">' + esc(x(c.p)) + '</p>' +
            '<ul class="mv-ticks">' + c.pts.map(function (p) { return '<li>' + tick + esc(x(p)) + '</li>'; }).join('') + '</ul>' + (i === 1 ? logos : '') + cta(c.cta);
        }));
    }
  };

  // ---------- key facts: the first four quick answers, then a button for the rest ----------
  function facts() {
    var list = $('.facts .qa-list'), all = list && $$('.qa', list); if (!list || all.length < 6 || !$('.mv-figs')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn mv-btn mv-only mv-qa-all'; b.textContent = 'Show all ' + all.length + ' answers';
    b.addEventListener('click', function () { list.classList.add('is-all'); b.remove(); var s = $('summary', all[4]); if (s) s.focus({ preventScroll: true }); });
    list.parentNode.insertBefore(b, list.nextSibling);
    $('#facts').classList.add('mv-facts');
    // a link straight to a later answer shows them all
    var m = /^#qa-(\d+)$/.exec(location.hash); if (m && +m[1] > 4) b.click();
  }

  // ---------- the footer: contact first ----------
  function footer() {
    var tcf = $('.tcf'), brand = tcf && $('.tcf-brand', tcf), dest = tcf && $('.tcf-destcol', tcf), links = tcf && $('.tcf-explore ul', tcf); if (!brand || !dest || !links) return;
    var rows = $$('.tcf-contact li', tcf), icon = function (li) { var s = li && $('.c-ic svg', li); return s ? s.outerHTML : ''; };
    var rowOf = function (sel) { return rows.filter(function (li) { return $(sel, li); })[0]; };
    var wa = rowOf('a[href*="wa.me"]'), tel = rowOf('a[href^="tel:"]'), mail = rowOf('a[href^="mailto:"]');
    var tels = $$('.tcf-contact a[href^="tel:"]', tcf), offs = rows.filter(function (li) { return /office/i.test(li.textContent) && $('.c-tx > span', li); });
    if (!wa || !tel || !mail || !offs.length) return;
    var tile = function (li, sel, cls, t) { var a = $(sel, li), out = a.target === '_blank'; return '<a class="mv-tel ' + cls + '" href="' + a.getAttribute('href') + '"' + (out ? ' target="_blank" rel="noopener"' : '') + '><span class="mv-ic">' + icon(li) + '</span>' + t + '</a>'; };
    var box = document.createElement('div'); box.className = 'mv-contact mv-only';
    box.innerHTML = '<div class="mv-four">' + tile(wa, 'a[href*="wa.me"]', 'is-wa', 'WhatsApp') + tile(tel, 'a[href^="tel:"]', 'is-tel', 'Call') + tile(mail, 'a[href^="mailto:"]', 'is-mail', 'Email') +
      '<button type="button" class="mv-tel is-off" aria-expanded="false" aria-controls="mv-offices"><span class="mv-ic">' + icon(offs[0]) + '</span>Offices</button></div>' +
      '<div class="mv-offices" id="mv-offices" hidden>' + offs.map(function (li) {
        var name = $('.c-tx small', li).textContent, code = /dubai/i.test(name) ? '+971' : '+91', t = tels.filter(function (a) { return a.getAttribute('href').indexOf('tel:' + code) === 0; })[0];
        return '<div><b>' + esc(name) + '</b><p>' + esc($('.c-tx > span', li).textContent) + '</p>' + (t ? '<a href="' + t.getAttribute('href') + '">' + esc(t.textContent) + '</a>' : '') + '</div>';
      }).join('') + '</div>';
    brand.parentNode.insertBefore(box, brand.nextSibling);
    $('.is-off', box).addEventListener('click', function () { var o = $('#mv-offices'), open = o.hidden; o.hidden = !open; this.setAttribute('aria-expanded', String(open)); });
    var fold = document.createElement('details'); fold.className = 'mv-fold mv-only';
    fold.innerHTML = '<summary>Explore</summary>'; fold.appendChild(links.cloneNode(true));
    dest.parentNode.insertBefore(fold, dest.nextSibling);
  }

  // ---------- behaviour ----------
  function speak(t) {
    var u = new SpeechSynthesisUtterance(t), vs = speechSynthesis.getVoices();
    var v = vs.filter(function (o) { return /^ms/i.test(o.lang); })[0] || vs.filter(function (o) { return /^id/i.test(o.lang); })[0];
    if (v) u.voice = v; u.lang = v ? v.lang : 'ms-MY'; u.rate = .85; speechSynthesis.cancel(); speechSynthesis.speak(u);
  }
  function wire(box) {
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !box.contains(b)) return;
      if (b.getAttribute('role') === 'tab') {
        pickTab(b);
        // the services' text sits under nine buttons: bring it into view if it opened below the screen
        if (b.parentNode.classList.contains('mv-grid')) { var p = $('.mv-panels', box).getBoundingClientRect(), low = window.innerHeight - 110; if (p.bottom > low) window.scrollBy({ top: Math.min(p.bottom - low, b.getBoundingClientRect().top - 90), behavior: 'smooth' }); }
      } else if (b.classList.contains('mv-tile')) {
        var on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(on)); $('span', b).hidden = !on;
      } else if (b.hasAttribute('data-mv-all')) {
        var list = $('[data-mv-more]', box), first = +list.getAttribute('data-mv-more'); $$('li', list).forEach(function (l) { l.hidden = false; }); b.remove(); var a = $('a', list.children[first]); if (a) a.focus({ preventScroll: true });
      } else if (b.hasAttribute('data-mv-say')) speak(b.getAttribute('data-mv-say'));
      else if (b.hasAttribute('data-mv-go')) step(box, +b.getAttribute('data-mv-go'));
    });
    box.addEventListener('keydown', function (e) {
      var t = e.target; if (t.getAttribute('role') !== 'tab') return;
      var all = $$('[role="tab"]', t.parentNode), i = all.indexOf(t), k = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
      if (k === undefined) return; e.preventDefault(); pickTab(all[(k + all.length) % all.length], true);
    });
    var sw = $('.mv-swipe', box); if (sw) {
      var dots = $$('.mv-dots i', box), cur = 0, tick = 0;
      sw.addEventListener('scroll', function () {
        if (tick) return; tick = requestAnimationFrame(function () {
          tick = 0; var w = sw.children[1].offsetLeft - sw.children[0].offsetLeft, i = sw.scrollLeft + sw.clientWidth >= sw.scrollWidth - 4 ? dots.length - 1 : Math.round(sw.scrollLeft / w);
          if (i !== cur && dots[i]) { dots[cur].className = ''; dots[i].className = 'on'; cur = i; }
        });
      }, { passive: true });
    }
  }
  function step(box, d) {
    var S = CX.steps, all = $$('.mv-step', box), i = all.findIndex(function (s) { return s.classList.contains('is-on'); }), k = Math.max(0, Math.min(all.length - 1, i + d)); if (k === i) return;
    all.forEach(function (s, n) { var on = n === k; s.classList.toggle('is-on', on); if (on) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true'); $$('a', s).forEach(function (a) { if (on) a.removeAttribute('tabindex'); else a.tabIndex = -1; }); });
    var im = $('.mv-step-ph img', box); im.src = P + S[k].img + '-p.jpg'; im.alt = S[k].alt || '';
    if (S[k + 1]) new Image().src = P + S[k + 1].img + '-p.jpg';   // the next photo is ready before it is asked for
    $('.mv-bar i', box).style.width = (k + 1) / all.length * 100 + '%';
    var nav = $$('[data-mv-go]', box); nav[0].disabled = k === 0; nav[1].disabled = k === all.length - 1;
  }

  // ---------- build once, on the first phone-width screen ----------
  var built = false;
  function build() {
    if (built || !phone.matches) return; built = true;
    Object.keys(BUILD).forEach(function (id) {
      var sec = document.getElementById(id), h = ''; if (!sec) return;
      try { h = BUILD[id](); } catch (e) { if (window.console) console.warn('phone layout skipped:', id, e); }
      if (!h) return;   // without its data a section keeps its usual design
      var box = document.createElement('div'); box.className = 'mv'; box.innerHTML = h; wire(box);
      sec.appendChild(box); sec.classList.add('has-mv');
    });
    [facts, footer].forEach(function (f) { try { f(); } catch (e) { if (window.console) console.warn('phone layout skipped', e); } });
    html.classList.add('mv-on');
  }
  // Home shows the Petronas Towers on phones (the <picture> in index.html), so its description follows the photo
  var hero = $('.hg-bg img'), wideAlt = hero && hero.alt, towers = $('.hg-bg img[data-src-m*="hx-petronas"]');
  function fit() { build(); if (hero && towers) hero.alt = phone.matches ? towers.alt : wideAlt; }
  fit();
  if (phone.addEventListener) phone.addEventListener('change', fit); else if (phone.addListener) phone.addListener(fit);
})();
