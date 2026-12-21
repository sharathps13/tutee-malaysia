/* ==========================================================================
   Tutee Connect · Google reviews (shared component)
   --------------------------------------------------------------------------
   SHARED FILE. The same copy lives in every country landing page repository
   (Mauritius, Australia, Malaysia, France). Change it in one and copy it to the
   others. It pairs with netlify/functions/reviews.mjs (GET /api/reviews).

   Each page marks its one reviews section with data-tc-reviews and keeps its
   own card design: the page's script calls TCReviews.mount(section, {...})
   with a render function that draws Google's reviews into that design. This
   file does the shared part:
     - one request per page view (cached in memory per listing, never stored),
     - the overall rating, review count, "Sorted by relevance" and the
       "Read all reviews on Google Maps" link above the cards,
     - stars, dates, author photo / profile link, the review's own link,
     - "Read more" for reviews longer than their card,
     - the fallback (a plain link to the Google Maps listing) when the API is
       unavailable or the key is missing. Nothing is ever filled in with
       sample testimonials or a made-up rating.

   Section attributes:
     data-tc-reviews                 marks the section (one per page)
     data-place-id="ChIJ…"           optional; the listing to show (default: the
                                     Chennai office). The ID must also be listed
                                     in PLACES in netlify/functions/reviews.mjs.
     data-endpoint="/api/reviews"    optional; the endpoint to call
   ========================================================================== */
(function () {
  'use strict';
  if (window.TCReviews) return;

  var DEFAULT_PLACE = 'ChIJOxwotmdnUjoR06L5SokJzKc';
  var FALLBACK_QUERY = { ChIJOxwotmdnUjoR06L5SokJzKc: 'Tutee Connect Virugambakkam Chennai' };
  var cache = {};

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function url(u) { return typeof u === 'string' && /^https:\/\//i.test(u) ? u : ''; }
  function mapsFallback(placeId) {
    var id = placeId || DEFAULT_PLACE;
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(FALLBACK_QUERY[id] || 'Tutee Connect') + '&query_place_id=' + encodeURIComponent(id);
  }

  /* ---- data: one request per listing per page view ---- */
  function load(opts) {
    opts = opts || {};
    var placeId = opts.placeId || DEFAULT_PLACE, endpoint = opts.endpoint || '/api/reviews';
    var key = endpoint + '|' + placeId;
    if (cache[key]) return cache[key];
    var fb = { ok: false, place: { id: placeId, mapsUri: mapsFallback(placeId), reviewsUri: mapsFallback(placeId) }, reviews: [] };
    var q = endpoint + (endpoint.indexOf('?') < 0 ? '?' : '&') + 'place=' + encodeURIComponent(placeId);
    cache[key] = new Promise(function (resolve) {
      if (!window.fetch) { resolve(fb); return; }
      var ctl = window.AbortController ? new AbortController() : null;
      var t = setTimeout(function () { if (ctl) ctl.abort(); }, 9000);
      fetch(q, { headers: { Accept: 'application/json' }, signal: ctl ? ctl.signal : undefined, credentials: 'same-origin' })
        .then(function (r) { return r.json().catch(function () { return null; }); })
        .then(function (d) {
          clearTimeout(t);
          if (!d || typeof d !== 'object') { resolve(fb); return; }
          var place = d.place || {};
          var out = {
            ok: !!d.ok,
            order: d.order || 'relevance',
            place: {
              id: placeId,
              name: typeof place.name === 'string' ? place.name : '',
              rating: typeof place.rating === 'number' ? place.rating : null,
              userRatingCount: typeof place.userRatingCount === 'number' ? place.userRatingCount : null,
              mapsUri: url(place.mapsUri) || fb.place.mapsUri,
              reviewsUri: url(place.reviewsUri) || url(place.mapsUri) || fb.place.reviewsUri
            },
            // Google's order is kept as it is (relevance); at most five come back.
            reviews: d.ok && Array.isArray(d.reviews) ? d.reviews.filter(function (r) { return r && typeof r.text === 'string' && r.text.trim(); }).slice(0, 5) : []
          };
          resolve(out);
        })
        .catch(function () { clearTimeout(t); resolve(fb); });
    });
    return cache[key];
  }

  /* ---- pieces the page renderers use ---- */
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>';
  function stars(rating, label) {
    if (typeof rating !== 'number') return '';
    var r = Math.max(0, Math.min(5, rating)), out = '';
    for (var i = 1; i <= 5; i++) {
      var fill = Math.max(0, Math.min(1, r - (i - 1)));
      out += '<span class="tcr-star" style="--f:' + Math.round(fill * 100) + '%">' + STAR + '</span>';
    }
    var txt = (label || 'Rated') + ' ' + (Math.round(r * 10) / 10) + ' out of 5';
    return '<span class="tcr-stars" role="img" aria-label="' + esc(txt) + '">' + out + '</span>';
  }
  function when(r) {
    var iso = r && typeof r.publishTime === 'string' ? r.publishTime : '', d = iso ? new Date(iso) : null, label = '';
    if (d && !isNaN(d)) {
      try { label = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { label = d.toISOString().slice(0, 10); }
    }
    if (!label) label = r && r.relative ? r.relative : '';
    return label ? '<time class="tcr-date"' + (iso ? ' datetime="' + esc(iso) + '"' : '') + (r.relative ? ' title="' + esc(r.relative) + '"' : '') + '>' + esc(label) + '</time>' : '';
  }
  function initial(name) { return esc(String(name || 'G').trim().charAt(0).toUpperCase() || 'G'); }
  // the reviewer's Google photo (or their initial) and name, linked to their Google profile when it's there
  function avatar(r, cls) {
    var ph = url(r.photoUri), au = url(r.authorUri), c = 'tcr-av' + (cls ? ' ' + cls : '');
    var inner = ph ? '<img src="' + esc(ph) + '" alt="" width="40" height="40" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : '<span aria-hidden="true">' + initial(r.author) + '</span>';
    return au ? '<a class="' + c + '" href="' + esc(au) + '" target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true">' + inner + '</a>' : '<span class="' + c + '" aria-hidden="true">' + inner + '</span>';
  }
  function name(r) {
    var au = url(r.authorUri);
    return au ? '<a class="tcr-name" href="' + esc(au) + '" target="_blank" rel="noopener noreferrer">' + esc(r.author) + '</a>' : '<span class="tcr-name">' + esc(r.author) + '</span>';
  }
  function text(r, id) {
    // the reviewer's own words, as written (line breaks kept)
    return '<p class="tcr-text" id="' + esc(id) + '"' + (r.lang ? ' lang="' + esc(r.lang) + '"' : '') + '>' + esc(r.text).replace(/\n/g, '<br>') + '</p>';
  }
  function link(r, label) {
    var u = url(r.reviewUri);
    return u ? '<a class="tcr-link" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(label || 'View on Google Maps') + ' <span aria-hidden="true">↗</span></a>' : '';
  }
  // "Google Maps" as plain text attribution (Places API policies), shown wherever reviews are
  var GM = '<span class="tcr-gm" translate="no">Google Maps</span>';
  function summary(d) {
    var p = d.place || {}, n = (d.reviews || []).length, head = '';
    if (typeof p.rating === 'number' && p.userRatingCount) {
      head = '<div class="tcr-score"><b>' + p.rating.toFixed(1) + '</b>' + stars(p.rating, 'Rated') +
        '<span class="tcr-count">' + p.userRatingCount.toLocaleString('en-IN') + ' Google review' + (p.userRatingCount === 1 ? '' : 's') + '</span></div>';
    }
    var line = n ? 'Sorted by relevance · Reviews from ' + GM : 'Reviews on ' + GM;
    return head + '<p class="tcr-line">' + line + '</p>' +
      '<a class="tcr-all" href="' + esc(p.reviewsUri || mapsFallback(p.id)) + '" target="_blank" rel="noopener noreferrer">Read all reviews on Google Maps <span aria-hidden="true">↗</span></a>';
  }
  function fallback(d) {
    var p = (d && d.place) || {};
    return '<p class="tcr-line">Read what students and parents say about Tutee Connect on ' + GM + '.</p>' +
      '<a class="tcr-all" href="' + esc(p.reviewsUri || p.mapsUri || mapsFallback(p.id)) + '" target="_blank" rel="noopener noreferrer">See our reviews on Google Maps <span aria-hidden="true">↗</span></a>';
  }

  /* ---- "Read more" for a review longer than its card ----
     The text element is clamped by CSS (.tcr-text.is-clamped, --tcr-lines); a toggle
     is added only when the words actually overflow. */
  function clamp(el, lines) {
    if (!el) return;
    var host = el.parentNode, old = host && host.querySelector('.tcr-more[aria-controls="' + el.id + '"]');
    if (old) old.remove();
    if (lines) el.style.setProperty('--tcr-lines', lines);
    el.classList.add('is-clamped');
    el.classList.remove('is-open');
    if (el.scrollHeight <= el.clientHeight + 2) { el.classList.remove('is-clamped'); return; }
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tcr-more'; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', el.id);
    b.textContent = 'Read more';
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = el.classList.toggle('is-open');
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.textContent = open ? 'Read less' : 'Read more';
      el.dispatchEvent(new CustomEvent('tcr-toggle', { bubbles: true, detail: { open: open } }));
    });
    el.insertAdjacentElement('afterend', b);
  }

  /* ---- mount: fetch, then hand the reviews to the page's own renderer ----
     handlers.render(data)  draws the cards (only called when there is at least one review)
     handlers.empty(data)   optional; hides the card area (no reviews, or API unavailable) */
  function mount(section, handlers) {
    if (!section || section.getAttribute('data-tcr-mounted')) return null;
    section.setAttribute('data-tcr-mounted', '1');
    handlers = handlers || {};
    var all = document.querySelectorAll('[data-tc-reviews]');
    if (all.length > 1 && window.console) console.warn('TCReviews: ' + all.length + ' review sections on this page; there should be one.');
    var sum = section.querySelector('[data-tcr-summary]');
    section.classList.add('tcr-loading');
    return load({ placeId: section.getAttribute('data-place-id') || DEFAULT_PLACE, endpoint: section.getAttribute('data-endpoint') || '/api/reviews' })
      .then(function (d) {
        section.classList.remove('tcr-loading');
        var has = d.ok && d.reviews.length > 0;
        section.classList.toggle('tcr-has-reviews', has);
        section.classList.toggle('tcr-unavailable', !d.ok);
        if (sum) sum.innerHTML = d.ok ? summary(d) : fallback(d);
        if (has && handlers.render) handlers.render(d);
        else if (handlers.empty) handlers.empty(d);
        return d;
      });
  }

  window.TCReviews = {
    DEFAULT_PLACE: DEFAULT_PLACE,
    load: load, mount: mount, summary: summary, fallback: fallback, clamp: clamp,
    stars: stars, when: when, avatar: avatar, name: name, text: text, link: link,
    esc: esc, url: url, mapsFallback: mapsFallback
  };
})();
