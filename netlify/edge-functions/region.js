/**
 * Tutee Connect Malaysia: India or UAE version of the page, by the visitor's country.
 *
 * Netlify runs this at the edge before the page is sent. It adds data-region to the <html> tag:
 *   data-region="ae"  the UAE version, for visitors in the United Arab Emirates
 *   data-region="in"  the India version, which is also what the rest of the world sees
 * In this order: ?region=ae or ?region=in in the address (for checking either version from anywhere); then the
 * visitor's own choice from the "See our UAE page" / "See our India page" links (the cookie tc_uae or tc_india,
 * set by assets/js/region.js); then the country from Netlify's own geolocation (context.geo). Anyone whose
 * location is unknown gets India. It stores nothing and has no dependencies. Same scheme as the Australia site.
 */
export default async (request, context) => {
  const res = await context.next();
  if (!(res.headers.get('content-type') || '').includes('text/html')) return res;

  let region = 'in';
  try {
    const q = new URL(request.url).searchParams.get('region');
    const chosen = /(?:^|;\s*)tc_(india|uae)=1/.exec(request.headers.get('cookie') || '');
    if (q === 'ae' || q === 'in') region = q;
    else if (chosen) region = chosen[1] === 'uae' ? 'ae' : 'in';
    else if (context.geo && context.geo.country && context.geo.country.code === 'AE') region = 'ae';
  } catch (e) { region = 'in'; }

  const html = await res.text();
  const out = html.replace(/<html(?![^>]*data-region)([^>]*)>/i, '<html$1 data-region="' + region + '">');
  const headers = new Headers(res.headers);
  headers.delete('content-length');
  headers.delete('etag');
  headers.set('vary', 'cookie');
  headers.set('cache-control', 'public, max-age=0, must-revalidate');
  return new Response(out, { status: res.status, statusText: res.statusText, headers });
};

export const config = { path: ['/', '/index.html', '/universities.html'] };
