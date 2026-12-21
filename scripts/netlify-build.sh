#!/bin/sh
# Netlify build step for this static site (netlify.toml: [build] command).
#
# Netlify runs this on its own copy of the repository just before publishing,
# so nothing here changes the files in Git. It does four things:
#
#   0. Regenerates the crawlable Quick answers, guide-as-text and FAQPage JSON-LD (scripts/aeo-build.mjs).
#   1. Fills in absolute URLs. The canonical link, og:url, og:image and the
#      JSON-LD need the site's full address, which the repository doesn't know.
#      In the HTML those tags sit inside comments that start with "seo:abs"
#      and use the placeholder {{SITE}}. This script turns each comment into the
#      real tag. The address comes from SITE_URL if it is set in Netlify's
#      environment variables, otherwise from Netlify's own URL (the primary
#      custom domain, or the .netlify.app address if there is none).
#   2. Writes sitemap.xml and adds its address to robots.txt.
#   3. Marks deploy previews and branch deploys noindex, so test copies never
#      compete with the live page in search results.
#   4. Removes working folders that aren't part of the site from the publish
#      folder.
#
# It never fails a deploy. If the address is missing or malformed it logs a
# warning and leaves the commented-out tags as they are, which is harmless.

set -u

# Indexable pages and their public paths, in the same order.
PAGES="index.html universities.html"
PATHS="/ /universities.html"

log() { echo "[seo] $*"; }

SITE="${SITE_URL:-${URL:-}}"
SITE="${SITE%/}"
# The home page's canonical URL (also og:url and the WebPage JSON-LD). Defaults to this site's own address. To make
# another URL the main one, for example https://www.tuteeconnect.com/study-in-malaysia once that address serves
# this page, set CANONICAL_URL in Netlify's environment variables.
CANONICAL="${CANONICAL_URL:-$SITE/}"
if ! printf '%s' "$CANONICAL" | grep -Eq '^https://[A-Za-z0-9./_-]+$'; then
  log "WARNING: CANONICAL_URL is not a plain https URL; using $SITE/ instead."
  CANONICAL="$SITE/"
fi
CTX="${CONTEXT:-production}"
log "context=$CTX site=${SITE:-<not set>} canonical=${CANONICAL}"

# 0. Crawlable text (AEO / GEO): regenerate the Quick answers, the guide-as-text and the FAQPage JSON-LD from their
#    sources, in case someone edited the data and forgot to run the script. Never fails the deploy.
if command -v node >/dev/null 2>&1; then
  node scripts/aeo-build.mjs || log "WARNING: scripts/aeo-build.mjs failed; publishing index.html as committed."
else
  log "WARNING: node not found; publishing index.html as committed."
fi

# 4. Working files: design-review screenshots at the root that no page uses (about 5 MB).
for d in "Claude outputs" "Start Local Server.command" iphone-se-funding-to-questions.png iphone-se-hero-and-universities.png iphone-se-questions-to-footer.png phone-view-options-2-and-4-scrolled.png phone-view-options-2-and-4.png play-a-city-laptop.png play-a-city-phone.png; do
  if [ -e "$d" ]; then rm -rf "$d" && log "removed from publish folder: $d"; fi
done

# 3. Non-production deploys: noindex every page.
if [ "$CTX" != "production" ]; then
  for f in $PAGES 404.html; do
    [ -f "$f" ] && sed -i 's|<meta name="robots" content="[^"]*">|<meta name="robots" content="noindex,nofollow">|' "$f"
  done
  log "non-production deploy: pages set to noindex"
fi

# Only an https origin with no path, query or special characters is accepted.
if ! printf '%s' "$SITE" | grep -Eq '^https://[A-Za-z0-9.-]+(:[0-9]+)?$'; then
  log "WARNING: no usable site address (set SITE_URL, e.g. https://malaysia.example.com)."
  log "canonical, og:url, og:image, JSON-LD and sitemap were left out."
  exit 0
fi

# 1. Activate the absolute-URL tags.
for f in $PAGES; do
  [ -f "$f" ] || continue
  sed -i -e 's|<!--seo:abs \(.*\) -->|\1|' -e "s|{{CANONICAL}}|$CANONICAL|g" -e "s|{{SITE}}|$SITE|g" "$f"
  log "absolute URLs filled in: $f"
done

# 2. sitemap.xml (production only) and its robots.txt line.
if [ "$CTX" = "production" ]; then
  {
    echo '<?xml version="1.0" encoding="UTF-8"?>'
    echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
    for p in $PATHS; do
      loc="$SITE$p"
      if [ "$p" = "/" ]; then
        case "$CANONICAL" in
          "$SITE"/*) loc="$CANONICAL" ;;
          # a sitemap may only list its own host: a canonical on another domain belongs in that domain's sitemap
          *) log "home page canonical is on another host ($CANONICAL): left out of this sitemap"; continue ;;
        esac
      fi
      # lastmod for the home page comes from its article:modified_time, so it changes only when the content does
      mod=""; if [ "$p" = "/" ]; then mod=$(grep -o 'article:modified_time" content="[0-9-]*"' index.html | grep -o '[0-9]\{4\}-[0-9-]*'); fi
      if [ -n "$mod" ]; then echo "  <url><loc>$loc</loc><lastmod>$mod</lastmod></url>"; else echo "  <url><loc>$loc</loc></url>"; fi
    done
    echo '</urlset>'
  } > sitemap.xml
  log "sitemap.xml written"
  if [ -f robots.txt ] && ! grep -q '^Sitemap:' robots.txt; then
    printf '\nSitemap: %s/sitemap.xml\n' "$SITE" >> robots.txt
    log "robots.txt: Sitemap line added"
  fi
fi

exit 0
