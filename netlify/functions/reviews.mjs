/**
 * Tutee Connect — GET /api/reviews → Google Places API (New), Place Details.
 *
 * SHARED FILE. The same copy lives in every country landing page repository
 * (France, Mauritius, Australia, Malaysia). Change it in one and copy it to the
 * others, so every page keeps talking to the same endpoint the same way.
 *
 * Netlify Functions v2 (ESM), zero dependencies (Node 18+ global fetch).
 *
 * The "What students say about Tutee Connect" section (assets/js/tc-reviews.js)
 * calls this once per page view and shows what comes back: the place's overall
 * rating, its total review count and up to five reviews, in Google's own order
 * (relevance).
 *
 * Set in Netlify → Site configuration → Environment variables (or once, at team
 * level, for every site):
 *
 *   GOOGLE_PLACES_API_KEY  required  a key restricted to "Places API (New)"
 *
 * The key is only ever sent to places.googleapis.com in a request header. It is
 * never returned to the browser and never logged.
 *
 * Google's Places policies don't allow review content, business names or
 * addresses to be stored, so nothing is cached here: every response is
 * `Cache-Control: no-store`, and the page keeps the result in memory only for
 * the visit. Only place IDs (which may be stored indefinitely) are in code.
 *
 * WHICH LISTING. The page asks for one with ?place=<Place ID> (the section's
 * data-place-id attribute); with no ?place it gets the Chennai office below.
 * Only listings in PLACES are served, and each reply is checked against the
 * business it must be (name and address) before anything is shown, so a wrong
 * or unknown place ID can never put another business's reviews on a page, and
 * the key can't be used to look up arbitrary places. To give a physical branch
 * page its own listing: add its Place ID and expected name/address below, then
 * set data-place-id on that page's section.
 *
 * Served at /api/reviews by the `config` export at the bottom of this file.
 * GET /api/reviews?check=1 reports whether the key is set (never its value).
 */

export const DEFAULT_PLACE = 'ChIJOxwotmdnUjoR06L5SokJzKc';

export const PLACES = {
  // Tutee Connect, 1st Floor, ALA Corner Complex, No. 132, Arcot Road,
  // Virugambakkam, Chennai 600092, India.
  ChIJOxwotmdnUjoR06L5SokJzKc: {
    name: 'tutee',
    address: ['600092', 'chennai', ['arcot', 'virugambakkam']],
    mapsQuery: 'Tutee Connect Virugambakkam Chennai',
  },
};

// The documented Maps URL for a place ID, used when Google's own links are missing.
export function mapsFallback(placeId) {
  const p = PLACES[placeId] || PLACES[DEFAULT_PLACE];
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.mapsQuery) + '&query_place_id=' + (PLACES[placeId] ? placeId : DEFAULT_PLACE);
}
// Kept for the France page's tests and links.
export const PLACE_ID = DEFAULT_PLACE;
export const MAPS_FALLBACK = mapsFallback(DEFAULT_PLACE);

const FIELDS = 'id,displayName,formattedAddress,rating,userRatingCount,reviews,googleMapsUri,googleMapsLinks';
const TIMEOUT_MS = 8000;

/** True when Google's reply is the business we expect for this place ID. */
export function isOurPlace(p, placeId = DEFAULT_PLACE) {
  const want = PLACES[placeId];
  if (!want || p?.id !== placeId) return false;
  const name = String(p?.displayName?.text || '').toLowerCase();
  const addr = String(p?.formattedAddress || '').toLowerCase();
  if (!name.includes(want.name)) return false;
  return want.address.every((part) => (Array.isArray(part) ? part.some((x) => addr.includes(x)) : addr.includes(part)));
}

const str = (v, n = 4000) => (typeof v === 'string' ? v.slice(0, n) : '');
const httpsUrl = (v) => (typeof v === 'string' && /^https:\/\//i.test(v) ? v : '');

/** Shape Google's reply into what the page draws. Exported for local tests. */
export function shape(p, placeId = DEFAULT_PLACE) {
  const fallback = mapsFallback(placeId);
  const reviews = (Array.isArray(p.reviews) ? p.reviews : []).slice(0, 5).map((r) => {
    const a = r.authorAttribution || {};
    const vd = r.visitDate && r.visitDate.year
      ? { year: r.visitDate.year, month: r.visitDate.month || 0 } : null;
    return {
      author: str(a.displayName, 120) || 'A Google user',
      authorUri: httpsUrl(a.uri),
      photoUri: httpsUrl(a.photoUri),
      rating: typeof r.rating === 'number' ? r.rating : null,
      // originalText keeps the reviewer's own words and language; text may be a translation.
      text: str(r.originalText?.text) || str(r.text?.text),
      lang: str(r.originalText?.languageCode || r.text?.languageCode, 12),
      relative: str(r.relativePublishTimeDescription, 60),
      publishTime: str(r.publishTime, 40),
      visitDate: vd,
      reviewUri: httpsUrl(r.googleMapsUri),
      flagUri: httpsUrl(r.flagContentUri),
    };
  });
  return {
    ok: true,
    place: {
      id: placeId,
      name: str(p.displayName?.text, 120),
      rating: typeof p.rating === 'number' ? p.rating : null,
      userRatingCount: Number.isInteger(p.userRatingCount) ? p.userRatingCount : null,
      mapsUri: httpsUrl(p.googleMapsUri) || fallback,
      reviewsUri: httpsUrl(p.googleMapsLinks?.reviewsUri) || httpsUrl(p.googleMapsUri) || fallback,
    },
    order: 'relevance',
    reviews,
  };
}

function json(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
const unavailable = (status, code, placeId = DEFAULT_PLACE) => {
  const m = mapsFallback(placeId);
  return json(status, { ok: false, code, place: { id: placeId, mapsUri: m, reviewsUri: m } });
};

const OWN_PATH = '/api/reviews';
export function isOtherSpelling(reqUrl) {
  let path;
  try { path = new URL(reqUrl).pathname; } catch { return false; }
  if (path === OWN_PATH) return false;
  let decoded = path;
  try { decoded = decodeURIComponent(path); } catch { /* compare as is */ }
  return decoded.toLowerCase().replace(/\/{2,}/g, '/').replace(/\/+$/, '') === OWN_PATH;
}

export default async (req) => {
  if (isOtherSpelling(req.url)) return json(404, { ok: false, code: 'not_found' });
  if (req.method !== 'GET') return json(405, { ok: false, code: 'method_not_allowed' });

  const params = new URL(req.url).searchParams;
  const placeId = params.get('place') || DEFAULT_PLACE;
  if (!Object.prototype.hasOwnProperty.call(PLACES, placeId)) return json(400, { ok: false, code: 'unknown_place' });

  const key = process.env.GOOGLE_PLACES_API_KEY || '';
  if (params.get('check') === '1') {
    return json(200, { ok: true, endpoint: 'reviews', place_id: placeId, GOOGLE_PLACES_API_KEY: key ? 'set' : 'missing' });
  }
  if (!key) return unavailable(503, 'not_configured', placeId);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=en`, {
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': FIELDS },
      signal: ctrl.signal,
    });
    if (!res.ok) {
      // Status only: Google's error body can echo request details.
      console.error(`reviews: Places API answered HTTP ${res.status}`);
      return unavailable(502, `places_http_${res.status}`, placeId);
    }
    const place = await res.json();
    if (!isOurPlace(place, placeId)) {
      console.error('reviews: Places reply did not match the expected business; nothing shown');
      return unavailable(502, 'place_mismatch', placeId);
    }
    return json(200, shape(place, placeId));
  } catch (err) {
    console.error(`reviews: Places request failed: ${err?.name}`);
    return unavailable(502, err?.name === 'AbortError' ? 'places_timeout' : 'places_unreachable', placeId);
  } finally {
    clearTimeout(timer);
  }
};

// 30 requests a minute per visitor; the page makes one per visit.
export const config = {
  path: '/api/reviews',
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
