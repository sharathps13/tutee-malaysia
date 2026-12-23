#!/usr/bin/env node
/* Crawlable text for answer engines and AI crawlers (AEO / GEO).

   Most of the page is drawn by JavaScript: the five regions (turntable), the nine pillars (gallery), the seven-page
   Student Pass dossier, the three funding chapters (film), the twelve crests and the bento FAQ. Crawlers that don't run
   JavaScript (GPTBot, ClaudeBot, PerplexityBot and others) would see none of those facts. This script copies the same
   data, from the same files the page scripts read, into plain semantic HTML inside index.html:

     <!-- aeo:answers -->  the nine Quick answers (<details>), from scripts/aeo-content.json
     <!-- aeo:guide -->    "Read the full Malaysia guide as text" (<details>), from sections-data.js, svc-data.js,
                          fund-reel.js and the bento FAQ's JSON in index.html
     <!-- aeo:faqpage -->  the FAQPage JSON-LD in <head>, from the same Quick answers, so schema and page always match

   Both regional versions are written: [[India||UAE]] in aeo-content.json, and for the guide the phrase table in
   assets/js/region.js, become <span data-rg="in"> / <span data-rg="ae"> pairs. The JSON-LD uses the India wording.

   Run it after editing any of those sources (or region.js):   node scripts/aeo-build.mjs
   Check only (exit 1 if index.html is out of date):   node scripts/aeo-build.mjs --check
   The Netlify build runs it too (scripts/netlify-build.sh), so a forgotten run is fixed on deploy.
   No dependencies; Node 18 or later. */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const CHECK = process.argv.includes('--check');
const warn = (m) => console.warn('[aeo] WARNING: ' + m);

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = (s) => String(s || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
// [[India||UAE]] in the Quick answers: india() keeps the India wording, both() writes the pair of spans
const MARK = /\[\[([\s\S]*?)\|\|([\s\S]*?)\]\]/g;
const pair = (i, a) => '<span data-rg="in">' + i + '</span><span data-rg="ae">' + a + '</span>';
const india = (s) => String(s || '').replace(MARK, '$1');
const both = (s) => esc(s).replace(MARK, (m, i, a) => pair(i, a));
const words = (s) => plain(s).split(' ').filter(Boolean).length;

/* ---- the data, read the way the page reads it ---- */
function windowVar(file, name) {
  const win = {};
  new Function('window', read(file))(win);
  if (!win[name]) throw new Error(file + ' did not set window.' + name);
  return win[name];
}
// The UAE wording of a passage, from the phrase table the page itself uses (assets/js/region.js, run as a UAE visitor)
function uaeWording() {
  const root = { getAttribute: () => 'ae', setAttribute() {} }, win = {};
  const doc = { documentElement: root, cookie: '', readyState: 'loading', addEventListener() {}, querySelectorAll: () => [] };
  new Function('window', 'document', 'location', 'localStorage', read('assets/js/region.js'))(win, doc, { search: '', href: '', protocol: '' }, { getItem: () => null });
  if (!win.TCRG || win.TCRG.r !== 'ae') throw new Error('assets/js/region.js did not set window.TCRG');
  return win.TCRG.x;
}
// fund-reel.js keeps its chapters in a local `var CH = [...]` inside the page script: take that literal out
// (skipping strings and comments while matching brackets) and evaluate it with stand-ins for its two helpers.
function fundChapters() {
  const src = read('assets/js/fund-reel.js');
  const start = src.indexOf('[', src.indexOf('var CH ='));
  if (start < 0) throw new Error('fund-reel.js: var CH not found');
  let depth = 0, i = start, q = null;
  for (; i < src.length; i++) {
    const c = src[i], n = src[i + 1];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if (c === '/' && n === '/') { i = src.indexOf('\n', i); continue; }
    if (c === '/' && n === '*') { i = src.indexOf('*/', i) + 1; continue; }
    if (c === '[') depth++;
    else if (c === ']' && --depth === 0) break;
  }
  return new Function('ico', 'L', 'return ' + src.slice(start, i + 1))(() => '', '');
}

const uae = uaeWording();
const text = (s) => { const t = plain(s), a = uae(t); return a === t ? esc(t) : pair(esc(t), esc(a)); };   // guide passages
let html = read('index.html');
const CX = windowVar('assets/js/sections-data.js', 'CX');
const SVC = windowVar('assets/js/svc-data.js', 'SVC');
const CH = fundChapters();
const faqM = html.match(/<script type="application\/json" data-faq-data>([\s\S]*?)<\/script>/);
const FAQ = faqM ? JSON.parse(faqM[1]) : [];
const QA = JSON.parse(read('scripts/aeo-content.json')).answers;

/* ---- checks: the shape AEO needs ---- */
QA.forEach((a, i) => {
  const n = words(india(a.lead));
  if (n < 40 || n > 60) warn('Quick answer ' + (i + 1) + ' lead is ' + n + ' words (aim for 40-60): ' + a.q);
});
if ((CX.places || []).length !== 5) warn('expected 5 regions, found ' + (CX.places || []).length);
if (SVC.length !== 9) warn('expected 9 pillars, found ' + SVC.length);
if ((CX.steps || []).length !== 7) warn('expected 7 dossier pages, found ' + (CX.steps || []).length);
if (CH.length !== 3) warn('expected 3 funding chapters, found ' + CH.length);

/* ---- 1. Quick answers ---- */
const answers = '\n' + QA.map((a, i) =>
  '      <details class="qa" id="qa-' + (i + 1) + '"><summary><h4 class="qa-q">' + both(a.q) + '</h4><span class="qa-ic" aria-hidden="true"></span></summary>' +
  '<div class="qa-a"><p class="qa-lead">' + both(a.lead) + '</p>' + (a.more ? '<p>' + both(a.more) + '</p>' : '') + '</div></details>').join('\n') + '\n      ';

/* ---- 2. The full guide as text ---- */
const pad = (n) => String(n).padStart(2, '0');
const g = [];
g.push('<div class="sx-g"><h3 id="g-regions">Where you could study: five regions of Malaysia</h3><dl>' + CX.places.map((p) =>
  '<dt>' + esc(p.name) + ' <span>· ' + esc(p.tag) + '</span></dt><dd>' + esc(p.text) + ' ' + p.count + ' institutions in ' + esc(p.states.join(' and ')) +
  '. Universities to know: ' + esc(p.chips.join(', ')) + '.</dd>').join('') + '</dl></div>');
g.push('<div class="sx-g"><h3 id="g-pillars">What Tutee Connect does: nine service pillars</h3><dl>' + SVC.map((s, i) =>
  '<dt>' + pad(i + 1) + ' · ' + esc(s.title) + ' <span>· ' + esc(s.sub) + '</span></dt><dd>' + text(s.text) + '</dd>').join('') + '</dl></div>');
g.push('<div class="sx-g"><h3 id="g-pass">The Malaysia Student Pass, page by page</h3><ol>' + CX.steps.map((s, i) =>
  '<li><b>Page ' + pad(i + 1) + ' · ' + esc(s.tag) + ': ' + esc(s.title) + '.</b> ' + text(s.text) + (s.note ? ' ' + text(s.note) : '') + '</li>').join('') + '</ol></div>');
g.push('<div class="sx-g"><h3 id="g-funding">Paying for your degree: scholarships, loans and vacation work</h3><dl>' + CH.map((c) =>
  '<dt>' + esc(c.name) + ' <span>· ' + esc(plain(c.k.replace(/^\d+\s*·\s*/, ''))) + '</span></dt><dd>' + esc(plain(c.title)) + ' ' + esc(plain(c.p)) +
  ' ' + c.pts.map((p) => esc(plain(p))).join('; ') + '.</dd>').join('') + '</dl></div>');
if (CX.unis && CX.unis.length) g.push('<div class="sx-g"><h3 id="g-unis">Top ' + CX.unis.length + ' universities in Malaysia (QS 2027)</h3><ol>' + CX.unis.map((u) =>
  '<li><b>' + esc(u.name) + '</b>, ' + esc(u.location) + '. ' + esc(u.type) + (u.accredited ? ', ' + esc(u.accredited) + ' accredited programmes' : '') +
  (u.programs ? '; strongest fields: ' + esc(u.programs) : '') + '.</li>').join('') + '</ol></div>');
if (FAQ.length) g.push('<div class="sx-g"><h3 id="g-faq">More questions students ask</h3><dl>' + FAQ.map((f) =>
  '<dt>' + esc(f.q) + '</dt><dd>' + text(f.a) + '</dd>').join('') + '</dl></div>');
const guide = '\n    <details class="sx" id="guide"><summary><span class="sx-t">Read the full Malaysia guide as text</span><small>Regions, services, Student Pass, funding, universities and more questions</small><span class="qa-ic" aria-hidden="true"></span></summary>' +
  '<div class="sx-body">' + g.join('') + '</div></details>\n    ';

/* ---- 3. FAQPage JSON-LD ---- */
const faqLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: QA.map((a) => ({ '@type': 'Question', name: india(a.q), acceptedAnswer: { '@type': 'Answer', text: plain(india(a.lead + ' ' + (a.more || ''))) } }))
};
const faqpage = '\n<script type="application/ld+json">' + JSON.stringify(faqLd).replace(/</g, '\\u003c') + '</script>\n';

/* ---- write between the markers ---- */
function put(name, body) {
  const re = new RegExp('(<!-- aeo:' + name + ' -->)[\\s\\S]*?(<!-- /aeo:' + name + ' -->)');
  if (!re.test(html)) throw new Error('index.html has no <!-- aeo:' + name + ' --> … <!-- /aeo:' + name + ' --> markers');
  html = html.replace(re, (m, a, b) => a + body + b);
}
const before = html;
put('answers', answers);
put('guide', guide);
put('faqpage', faqpage);

if (CHECK) {
  if (html !== before) { console.error('[aeo] index.html is out of date: run node scripts/aeo-build.mjs'); process.exit(1); }
  console.log('[aeo] index.html is up to date');
} else if (html !== before) {
  writeFileSync(join(ROOT, 'index.html'), html);
  console.log('[aeo] index.html updated: ' + QA.length + ' quick answers, guide with ' + g.length + ' parts, FAQPage JSON-LD');
} else console.log('[aeo] index.html already up to date');
