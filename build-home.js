/* Home page renderer for edwingyasi.me
 * ---------------------------------------------------------------
 * Turns the JSON in content/engineering/ into the HTML for each
 * <!-- CMS:START e-* --> region of index.html. build.js calls
 * renderHome() and writes the result with its usual applyRegions().
 *
 * The layout is the December 2026 redesign, modelled on costoma.io
 * in the site's teal. Everything an editor can change in the panel
 * comes from the JSON; the colours, icons and animated pictures are
 * chosen by name from the tables below, so no markup is ever typed
 * into the CMS.
 *
 * Written defensively: these files are edited by someone who does not
 * write code, so a missing list or an unknown name must never throw
 * and take the whole deploy down. Unknown names fall back to a default.
 */

const FIGURES = require('./build-figures.js');

const esc = (s) =>
  String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => esc(s).replace(/"/g, '&quot;');
// Lists keep only real items, so a stray null in hand-edited JSON cannot fail
// the deploy. Strings stay (hero words, tools); everything else must be an object.
const list = (x) => (Array.isArray(x) ? x.filter((i) => i != null && (typeof i === 'object' || typeof i === 'string')) : []);
/** Table lookup that ignores inherited names such as "constructor". */
const pick = (table, key, fallback) => (Object.prototype.hasOwnProperty.call(table, key) ? table[key] : fallback);
const str = (x) => String(x == null ? '' : x).trim();
/** A title field may carry a line break; each line renders on its own. */
const lines = (s) => str(s).split(/\n+/).map(esc).join('<br>');
/** Links that leave the site open in a new tab. */
/** Only web, mail, phone and same-site links are written; anything else (for
 * example a javascript: address) is dropped and the link is not rendered. */
const safeUrl = (u) => {
  const s = str(u);
  return /^(https?:|mailto:|tel:|\/|#)/i.test(s) || !/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : '';
};
const ext = (href) => (/^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener"' : '');

const LOGO = '/images/logo-mark.png';
const LOGO_WHITE = 'filter: brightness(0) invert(1);';

/* ---------------------------------------------------------- icons --- */
// Stroke paths on a 24x24 grid. Editors pick these by name in the panel.
const ICONS = {
  gem: 'M6 3h12l4 6-10 12L2 9zM2 9h20',
  layers: 'M12 3 2 8l10 5 10-5-10-5zM2 13l10 5 10-5',
  waves: 'M2 7c3-3 5 3 8 0s5 3 8 0 3-1 4 0M2 13c3-3 5 3 8 0s5 3 8 0 3-1 4 0M2 19c3-3 5 3 8 0s5 3 8 0 3-1 4 0',
  borehole: 'M12 2v20M8 6h8M7 11h10M6 16h12',
  award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 14 7 22l5-3 5 3-1.5-8',
  bike: 'M5.5 17.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM18.5 17.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5.5 14l4-7h5l4 7M9.5 7 12 14h-6.5',
  chart: 'M5 21V11M12 21V4M19 21v-7',
  map: 'M12 22s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  grid: 'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
  database: 'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  code: 'M8 6 2 12l6 6M16 6l6 6-6 6',
  pick: 'M14 4l6 6M4 20l9-9M15 3c3 0 6 3 6 6-2-1-4-1-6 1l-2-2c2-2 2-4 2-5z',
  build: 'M2 20h20M5 20V9l7-5 7 5v11M9 20v-6h6v6',
  drop: 'M12 2.7s7 7.3 7 12.3a7 7 0 1 1-14 0c0-5 7-12.3 7-12.3z',
  leaf: 'M11 20A7 7 0 0 1 4 13c0-6 7-10 16-10 0 9-4 16-10 16M4 21c3-6 6-9 11-12',
  city: 'M3 21h18M5 21V7l6-4v18M19 21V11l-8-4',
};
const iconPath = (name, fallback = 'chart') => pick(ICONS, name, ICONS[fallback]);
const svgIcon = (name, size, stroke, width = '2', extra = '') =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}><path d="${iconPath(name)}"/></svg>`;
const ARROW = (size = 18, stroke = 'currentColor') =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round"><path d="M7 17 17 7M9 7h8v8"/></svg>`;

/* -------------------------------------------------------- colours --- */
// Project showcase: [accent, soft, glowTop, glowBottom, base, dock, link]
const SHOW = {
  gold: ['#D3A032', '#FDF6E6', '#F7D98A', '#FBE8B8', '#FFF8E8', 'rgba(150,110,20,.10)', '#B07F16'],
  violet: ['#7A62D6', '#F3EFFD', '#D3C5F8', '#E3DAFB', '#F5F1FE', 'rgba(80,60,170,.10)', '#5B49C0'],
  cyan: ['#3BB3CF', '#E9F7FA', '#A3E7F4', '#C7F1F8', '#EBFAFD', 'rgba(20,120,140,.10)', '#1E8FA8'],
  clay: ['#C7764A', '#FCF1EA', '#F5CDB0', '#F9DFCD', '#FEF5EF', 'rgba(140,70,30,.10)', '#A85A2E'],
  teal: ['#14726C', '#E6F4EF', '#ADE1D0', '#CDEEE3', '#EEF9F5', 'rgba(10,80,70,.10)', '#14726C'],
  green: ['#2EB34F', '#EAF9EE', '#ABEAB8', '#CDF3D4', '#EEFBF1', 'rgba(20,110,40,.10)', '#1E9E3E'],
};
// Toolkit cards: [background, grid lines, accent]
const TOOL = {
  gold: ['linear-gradient(160deg, #FFF6D1, #FDEDB8)', 'rgba(170,140,40,.12)', '#8F6B10'],
  green: ['linear-gradient(160deg, #D5F9DF, #BDF2CB)', 'rgba(40,150,80,.12)', '#2E9E62'],
  cyan: ['linear-gradient(160deg, #D6EFFB, #C2E7F8)', 'rgba(40,120,170,.12)', '#2C7FB0'],
  clay: ['linear-gradient(160deg, #F9E6DA, #F2D4C0)', 'rgba(160,90,40,.12)', '#B5673A'],
  violet: ['linear-gradient(160deg, #F1E4FC, #E4D0F8)', 'rgba(120,70,180,.12)', '#8A5BC2'],
  lime: ['linear-gradient(160deg, #F1FBD0, #E4F6B4)', 'rgba(110,140,30,.14)', '#7E9B2A'],
  teal: ['linear-gradient(160deg, #DDF3EC, #C6EBDF)', 'rgba(20,114,108,.12)', '#14726C'],
};

/* ---------------------------------------------------------- pieces --- */
const pill = (text, dark = false) =>
  `<p class="pillhead${dark ? ' dark' : ''}"><img src="${LOGO}" alt="" aria-hidden="true" style="width: 13px; height: 16px; display: block; flex-shrink: 0;${dark ? ' ' + LOGO_WHITE : ''}">${esc(text)}</p>`;

/* ---------------------------------------------------------- regions --- */

function nav(n) {
  const links = list(n.links).filter((l) => safeUrl(l.href));
  const cta = safeUrl(n.cta_href);
  const dock = links.filter((l) => safeUrl(l.href) !== cta);
  const li = safeUrl(n.linkedin);
  return (
    `<header class="topbar">\n` +
    `<a href="#top" class="tb-brand"><img src="${LOGO}" alt="" aria-hidden="true" style="width: 22px; height: 26px; display: block; flex-shrink: 0">` +
    `<span>${esc(n.brand)}</span></a>\n` +
    `<button type="button" class="tb-menu" aria-expanded="false" aria-controls="site-menu" data-menu-open>` +
    `<svg aria-hidden="true" width="22" height="14" viewBox="0 0 22 14" stroke="#0E1513" stroke-width="1.8"><path d="M0 2h22M6 12h16"/></svg>Menu</button>\n` +
    `</header>\n\n` +
    `<div class="menu" id="site-menu" hidden>\n` +
    `<div class="menu-top"><img src="${LOGO}" alt="" aria-hidden="true" style="width: 40px; height: 48px; display: block; ${LOGO_WHITE}">` +
    `<button type="button" class="menu-x" aria-label="Close menu" data-menu-close><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><path d="M5 5l14 14M19 5 5 19"/></svg></button></div>\n` +
    `<div class="menu-time"><span data-clock>--:--</span>&nbsp;&nbsp;${esc(n.timezone || 'GMT+0')}</div>\n` +
    `<div class="menu-label">Main menu</div>\n` +
    `<nav class="menu-links" aria-label="Menu">\n` +
    links.map((l) => `<a href="${attr(l.href)}"${ext(l.href)}>${esc(l.label)}</a>`).join('\n') +
    `\n</nav>\n` +
    (li ? `<a class="menu-li" href="${attr(li)}" target="_blank" rel="noopener">LinkedIn${ARROW(22, '#5FC3AE')}</a>\n` : '') +
    `</div>\n\n` +
    `<nav class="navd" aria-label="Primary">\n` +
    `<a href="#top" aria-label="Back to top" class="navd-home"><img src="${LOGO}" alt="" aria-hidden="true" style="width: 20px; height: 24px; display: block; ${LOGO_WHITE}"></a>\n` +
    dock.map((l) => `<a href="${attr(l.href)}"${ext(l.href)}>${esc(l.label)}</a>`).join('') +
    (cta ? `\n<a href="${attr(cta)}" class="navd-cta">${esc(n.cta_label || 'Contact')}</a>` : '') +
    `\n</nav>`
  );
}

const CHIPS = [
  ['Excel', 'grid'], ['Power BI', 'chart'], ['GIS', 'map'], ['SQL', 'database'], ['Geology', 'layers'],
];

function hero(h, brand) {
  const words = list(h.words).map(str).filter(Boolean);
  const first = words[0] || '';
  const portrait = str(h.portrait);
  return (
    `<div class="hero-in">\n` +
    (portrait
      ? `<img src="${attr(portrait)}" alt="${attr(brand)}" class="portrait" width="280" height="280">\n`
      : '') +
    (str(h.badge)
      ? `<p class="hero-badge"><img src="${LOGO}" alt="" aria-hidden="true" style="width: 15px; height: 18px; display: block; flex-shrink: 0">${esc(h.badge)}</p>\n`
      : '') +
    `<h1 class="hero-h1">\n` +
    `<span class="hl1">${esc(h.line_1)}</span>\n` +
    `<span class="hl2">\n` +
    (first
      ? `<span class="dw" data-words="${attr(JSON.stringify(words))}" aria-live="off">${esc(first)}</span>\n`
      : '') +
    `<span class="chips" aria-hidden="true">` +
    CHIPS.map(([name, ic]) => `<span class="chip" title="${name}">${svgIcon(ic, 24, '#0E1513', '1.7')}</span>`).join('') +
    `</span>\n` +
    `<span>${esc(h.end_word)}</span>\n` +
    `</span>\n</h1>\n` +
    `<p class="herop">${esc(h.subline)}</p>\n` +
    `</div>`
  );
}

function projects(p) {
  const items = list(p.items).filter((x) => typeof x === 'object' && str(x.title));
  // With no projects the pinned section would be a tall empty box, so it is
  // hidden entirely (links to #work then simply land at the toolkit).
  if (!items.length) return `<style>#work{display:none}</style>`;
  const n = items.length;
  const pal = (x) => pick(SHOW, x.colour, SHOW.teal);
  const first = pal(items[0] || {});
  const figure = (x) => {
    const fig = pick(FIGURES, x.visual, null);
    if (fig) return fig;
    const img = str(x.image);
    if (img) {
      return `<img class="kb" src="${attr(img)}" alt="${attr(x.image_alt || x.title)}" loading="lazy" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover">`;
    }
    // No picture chosen yet: show the project's own icon large, rather than
    // an empty white panel.
    const c = pal(x);
    return `<div style="position: absolute; inset: 0; display: grid; place-items: center; background: ${c[1]}">${svgIcon(x.icon, 96, c[0], '1.4')}</div>`;
  };
  const projs = items
    .map((x, i) => {
      const c = pal(x);
      const href = safeUrl(x.href);
      return (
        `<div class="proj${i ? '' : ' on'}" data-i="${i}" data-c="${attr(c.join('|'))}"${i ? ' hidden' : ''}>\n` +
        `<div class="pn2 ctext">\n` +
        `<div class="chead"><span class="badge" style="background: ${c[0]}; box-shadow: 0 8px 16px -8px ${c[0]}">${svgIcon(x.icon, 24, '#fff', '2.2')}</span>` +
        `<span class="clabel">${esc(x.label)}</span>` +
        (str(x.status) ? `<span class="ctag" style="background: ${c[1]}; color: ${c[6]}">${esc(x.status)}</span>` : '') +
        `</div>\n` +
        `<h2 class="ctitle">${esc(x.title)}</h2>\n` +
        `<p class="cbody">${esc(x.text)}</p>\n` +
        (href ? `<a class="clink" href="${attr(href)}"${ext(href)} style="color: ${c[6]}">${esc(x.link_label || 'View case study')}</a>\n` : '') +
        `</div>\n` +
        // The animated pictures are illustrations full of sample numbers, so screen
        // readers skip them; an uploaded image keeps its own alt text.
        `<figure class="pn2 fig2" style="background: ${c[1]}"><div class="figin"${pick(FIGURES, x.visual, null) ? ' aria-hidden="true"' : ''}>\n${figure(x)}\n</div></figure>\n` +
        `</div>`
      );
    })
    .join('\n');
  const tabs = items
    .map(
      (x, i) =>
        `<button type="button" class="tb${i ? '' : ' on'}" data-tab="${i}" aria-label="${attr(x.title)}" aria-current="${i ? 'false' : 'true'}" title="${attr(x.title)}" style="background: ${i ? 'transparent' : pal(x)[0]}" data-accent="${pal(x)[0]}">` +
        svgIcon(x.icon, 26, i ? '#2B302E' : '#fff', '2.3') +
        `</button>`
    )
    .join('\n');
  return (
      // The section's height and first colours depend on the content, so they
      // are emitted here as a scoped style rather than written into the
      // hand-made <section> tag, which sits outside the region.
      `<style>#work{--n: ${n}; --base: ${first[4]}; --top: ${first[2]}; --bot: ${first[3]}; --dock: ${first[5]}}</style>\n` +
      `<div class="pinv">\n` +
      `<div class="blobs" aria-hidden="true"><div class="blob1"></div><div class="blob2"></div><div class="blob3"></div><div class="blobw"></div></div>\n` +
      `<article class="card2">\n${projs}\n</article>\n` +
      `<nav class="dock2" aria-label="Projects">\n${tabs}\n</nav>\n` +
      `</div>`
  );
}

/* Toolkit pictures. Static sample visuals, one per "visual" name. */
function toolArt(k, accent) {
  switch (k) {
    case 'excel': {
      const rows = [['Tarkwa', '41,200', '1.9 g/t', 'Clean', '#1E8F4E'], ['Obuasi', '38,750', '2.4 g/t', 'Clean', '#1E8F4E'], ['Prestea', '12,900', '1.2 g/t', 'Check unit', '#C0612B'], ['Ahafo', '52,310', '1.7 g/t', 'Clean', '#1E8F4E']];
      return (
        `<div class="sheet"><div class="sheet-h" style="background: ${accent}"><span>Site</span><span>Tonnes</span><span>Grade</span><span>Status</span></div>` +
        rows.map((r) => `<div class="sheet-r"><span>${r[0]}</span><span>${r[1]}</span><span style="background: #FFF8E2">${r[2]}</span><span style="color: ${r[4]}">${r[3]}</span></div>`).join('') +
        `</div><span class="floatchip">Power Query · 4 steps applied</span>`
      );
    }
    case 'powerbi': {
      const kpis = [['Output', '182k', '+6% vs plan'], ['Recovery', '91%', '+1.2 pts'], ['Sites', '4', 'All reporting']];
      const bars = ['42%', '55%', '48%', '63%', '70%', '58%', '76%', '82%', '74%', '90%'];
      return (
        `<div class="kpis">` +
        kpis.map((k2) => `<div class="kpi"><div class="kl">${k2[0]}</div><div class="kv">${k2[1]}</div><div class="kd">${k2[2]}</div></div>`).join('') +
        `<div class="kbars">${bars.map((b) => `<div style="height: ${b}; background: ${accent}"></div>`).join('')}</div></div>`
      );
    }
    case 'gis':
      /* Real data, not an illustration: Sentinel-2 10m land cover from the
         Impact Observatory / Microsoft / Esri annual series (CC BY 4.0),
         for five places in Ghana. Raw class codes are recoloured in the site's
         own muted palette (the service's stock red/green was too loud).
         Baked 2017 and 2025 copies live in /images/landcover/; the page
         script rotates through the places at random and, when the service
         publishes a newer year, fetches its raw classes and recolours them
         in the browser. Scene list, palette and baked figures: data-lcc. */
      return (
        `<div class="lcc" data-lcc="{&quot;palette&quot;:{&quot;1&quot;:&quot;#4C9BC0&quot;,&quot;2&quot;:&quot;#3F7F6E&quot;,&quot;4&quot;:&quot;#8DBFB3&quot;,&quot;5&quot;:&quot;#E6CF8B&quot;,&quot;7&quot;:&quot;#D9906F&quot;,&quot;8&quot;:&quot;#EADDC8&quot;,&quot;9&quot;:&quot;#FFFFFF&quot;,&quot;10&quot;:&quot;#DDE3E1&quot;,&quot;11&quot;:&quot;#BFCF9F&quot;},&quot;scenes&quot;:[{&quot;id&quot;:&quot;kumasi&quot;,&quot;name&quot;:&quot;Kumasi&quot;,&quot;bbox&quot;:&quot;-203781,733546,-155781,760426&quot;,&quot;cls&quot;:7,&quot;label&quot;:&quot;Built area&quot;,&quot;a&quot;:46,&quot;b&quot;:60},{&quot;id&quot;:&quot;accra&quot;,&quot;name&quot;:&quot;Accra&quot;,&quot;bbox&quot;:&quot;-60735,610944,-12735,637824&quot;,&quot;cls&quot;:7,&quot;label&quot;:&quot;Built area&quot;,&quot;a&quot;:56,&quot;b&quot;:68},{&quot;id&quot;:&quot;volta&quot;,&quot;name&quot;:&quot;Lake Volta&quot;,&quot;bbox&quot;:&quot;-9302,761015,42698,790135&quot;,&quot;cls&quot;:1,&quot;label&quot;:&quot;Water&quot;,&quot;a&quot;:39,&quot;b&quot;:44},{&quot;id&quot;:&quot;tarkwa&quot;,&quot;name&quot;:&quot;Tarkwa mining belt&quot;,&quot;bbox&quot;:&quot;-248205,586345,-208205,608745&quot;,&quot;cls&quot;:2,&quot;label&quot;:&quot;Tree cover&quot;,&quot;a&quot;:87,&quot;b&quot;:82},{&quot;id&quot;:&quot;atewa&quot;,&quot;name&quot;:&quot;Atewa forest&quot;,&quot;bbox&quot;:&quot;-80565,684811,-48565,702731&quot;,&quot;cls&quot;:2,&quot;label&quot;:&quot;Tree cover&quot;,&quot;a&quot;:94,&quot;b&quot;:88}]}" data-latest="2025">` +
        `<img class="lcc-a" src="/images/landcover/kumasi-2017.webp" alt="Land cover, Kumasi, 2017, classified from Sentinel-2" width="1000" height="560" loading="lazy">` +
        `<div class="lcc-b"><img src="/images/landcover/kumasi-2025.webp" alt="Land cover, Kumasi, 2025, classified from Sentinel-2" width="1000" height="560" loading="lazy" data-lcc-top></div>` +
        `<div class="lcc-line"></div>` +
        `<span class="lcc-y l">2017</span><span class="lcc-y r" data-lcc-year>2025</span>` +
        `<div class="lcc-stat"><span data-lcc-name>Kumasi</span><em data-lcc-label>Built area</em><b data-lcc-sa>46%</b><span>→</span><b data-lcc-sb>60%</b></div>` +
        `<div class="lcc-key"><i style="background: #D9906F"></i>Built<i style="background: #3F7F6E"></i>Trees<i style="background: #4C9BC0"></i>Water<i style="background: #BFCF9F"></i>Rangeland<i style="background: #E6CF8B"></i>Crops</div>` +
        `<input class="lcc-range" type="range" min="0" max="100" value="50" aria-label="Drag to compare land cover between 2017 and the latest year">` +
        `<button class="lcc-next" type="button" aria-label="Show another place">Next place${ARROW(14)}</button>` +
        `</div>` +
        `<p class="lcc-src">Sentinel-2 10m land cover © Impact Observatory, Microsoft, Esri (CC BY 4.0)</p>`
      );
    case 'field': {
      const s = [['S1', '1.5 m', '8'], ['S2', '3.0 m', '14'], ['S3', '6.0 m', '23'], ['S4', '9.0 m', '37']];
      return (
        `<div class="fieldart"><div class="core"><div style="flex: 1; background: #C9DCC2"></div><div style="flex: 2; background: #E2CFAE"></div><div style="flex: 1.4; background: #C69E73"></div><div style="flex: 2.2; background: #8F8274"></div></div>` +
        `<div class="samples">${s.map((x) => `<div><b>${x[0]}</b><span style="color: #6B7A76">${x[1]}</span><span style="color: ${accent}; font-weight: 600">N = ${x[2]}</span></div>`).join('')}</div></div>`
      );
    }
    case 'design':
      return `<div class="designart"><div class="type"><span>Aa</span><small>Inter Tight · 700</small></div><div class="sw">${['#14726C', '#0E1513', '#F3F9F6', '#D3A032'].map((c) => `<div style="background: ${c}"></div>`).join('')}</div></div>`;
    case 'code':
      return `<div class="codeart"><div><span style="color: #9BD15C">SELECT</span> member_type, <span style="color: #F2C66D">AVG</span>(ride_length)</div><div><span style="color: #9BD15C">FROM</span> trips</div><div><span style="color: #9BD15C">GROUP BY</span> member_type;</div><div style="color: #5F716B">-- learning, one project at a time</div></div>`;
    default:
      return '';
  }
}

function toolkit(s) {
  const cards = list(s.cards)
    .filter((k) => str(k.title))
    .map((k) => {
      const c = pick(TOOL, k.colour, TOOL.teal);
      const href = safeUrl(k.href);
      return (
        `<article class="stack tk" style="background: ${c[0]}">\n` +
        (k.visual === 'gis'
          ? `<div class="ill ill-live">${toolArt(k.visual, c[2])}</div>\n`
          : `<div class="ill" aria-hidden="true" style="background-image: linear-gradient(${c[1]} 1px, transparent 1px), linear-gradient(90deg, ${c[1]} 1px, transparent 1px)">${toolArt(k.visual, c[2])}</div>\n`) +
        `<h3>${esc(k.title)}</h3>\n<p>${esc(k.text)}</p>\n` +
        (href ? `<a class="tklink" href="${attr(href)}"${ext(href)} style="color: ${c[2]}">${esc(k.link_label || 'Visit')}${ARROW(18)}</a>\n` : '') +
        `</article>`
      );
    })
    .join('\n');
  return (
    `<div class="sechead">${pill(s.badge)}<h2 class="rv">${lines(s.title)}</h2></div>\n` +
    `<div class="tkstack">\n${cards}\n</div>`
  );
}

function services(s) {
  const cards = list(s.items)
    .filter((v) => str(v.title))
    .map(
      (v, i) =>
        `<article class="hzcard tile"><div class="hzc-top"><span>${String(i + 1).padStart(2, '0')}</span>${ARROW(20, '#0E1513')}</div>` +
        `<div><h3>${esc(v.title)}</h3><p>${esc(v.text)}</p></div></article>`
    )
    .join('\n');
  return (
    `<div class="hzpin">\n<div class="sechead">${pill(s.badge)}<h2 class="rv hzh">${lines(s.title)}</h2></div>\n` +
    `<div class="hzwrap"><div class="hztrack">\n${cards}\n</div></div>\n</div>`
  );
}

function crafts(s) {
  const items = list(s.items).filter((x) => str(x.title));
  const cards = items
    .map((x) => {
      const href = safeUrl(x.href);
      const img = str(x.image);
      const tools = list(x.tools).map(str).filter(Boolean);
      const open = href ? `<a class="craft ap" href="${attr(href)}"${ext(href)}>` : `<div class="craft ap">`;
      return (
        open +
        (img ? `<div class="craft-img"><img src="${attr(img)}" alt="${attr(x.image_alt || x.title)}" loading="lazy"></div>` : '') +
        `<div class="craft-body"><span class="craft-tag">Built with AI</span><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p>` +
        (tools.length ? `<div class="craft-tools">${tools.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : '') +
        (href ? `<span class="craft-link">${esc(x.link_label || 'Open it')}${ARROW(16)}</span>` : '') +
        `</div>` +
        (href ? `</a>` : `</div>`)
      );
    })
    .join('\n');
  return (
    `<div class="sechead">${pill(s.badge)}<h2 class="rv">${lines(s.title)}</h2>` +
    (str(s.subtitle) ? `<p class="secsub">${esc(s.subtitle)}</p>` : '') +
    `</div>\n<div class="crafts${items.length < 3 ? ' few' : ''}">\n${cards}\n</div>`
  );
}

function sectors(s) {
  return (
    `<div class="sechead">${pill(s.badge, true)}<h2 class="rvw">${lines(s.title)}</h2></div>\n` +
    `<div class="sectors">\n` +
    list(s.items)
      .filter((z) => str(z.title))
      .map((z) => `<div class="ap sector">${svgIcon(z.icon || 'layers', 40, '#2FB39A', '2', ' style="flex-shrink: 0"')}<div><h3>${esc(z.title)}</h3><p>${esc(z.text)}</p></div></div>`)
      .join('\n') +
    `\n</div>`
  );
}

const GOOGLE = `<svg aria-hidden="true" width="26" height="26" viewBox="0 0 48 48"><path fill="#4285F4" d="M44.5 20H24v8.5h11.8C34.7 33.9 30.1 37 24 37c-7.2 0-13-5.8-13-13s5.8-13 13-13c3.1 0 5.9 1.1 8.1 2.9l6.4-6.4C34.6 4.1 29.6 2 24 2 11.8 2 2 11.8 2 24s9.8 22 22 22c11 0 21-8 21-22 0-1.3-.2-2.7-.5-4z"/></svg>`;

function certs(s) {
  // A grid of equal cards, certificate picture on top, so adding more
  // certificates in the panel just fills the next slot. One or two cards are
  // centred and capped in width rather than stretched across the page.
  const items = list(s.items).filter((c) => typeof c === 'object' && str(c.title));
  const cards = items
    .map((c) => {
      const img = str(c.image);
      const href = safeUrl(c.href);
      return (
        `<article class="cert ap">` +
        (img
          ? `<div class="cert-img"><img src="${attr(img)}" alt="${attr(c.image_alt || c.title)}" loading="lazy"></div>`
          : `<div class="cert-img empty" aria-hidden="true">${GOOGLE}</div>`) +
        `<div class="cert-body"><div class="cert-by">` +
        (c.logo === 'google' ? `<span class="cert-logo">${GOOGLE}</span>` : '') +
        `<span>${esc(c.issuer)}</span></div><h3>${esc(c.title)}</h3>` +
        (href ? `<a class="cert-link" href="${attr(href)}"${ext(href)}>View credential${ARROW(16)}</a>` : '') +
        `</div></article>`
      );
    })
    .join('\n');
  return (
    `<div class="sechead">${pill(s.badge)}<h2 class="rv">${lines(s.title)}</h2></div>\n` +
    `<div class="certs${items.length === 1 ? ' one' : items.length === 2 ? ' two' : ''}">\n${cards}\n</div>`
  );
}

function journal(j, posts) {
  /* No posts means no section: the owner keeps this writing on LinkedIn.
     Publishing a post in the panel brings the section back by itself. */
  if (!list(posts).length) return `<style>#journal{display:none}</style>`;
  const cards = list(posts)
    .map(
      (p) =>
        `<a class="jcard ap" href="/journal/${attr(p.slug)}">` +
        (str(p.image) ? `<div class="jimg"><img src="${attr(p.image)}" alt="${attr(p.title)}" loading="lazy"></div>` : '') +
        `<div class="jbody"><span class="jdate">${esc(p.display_date)}</span><h3>${esc(p.title)}</h3><p>${esc(p.excerpt)}</p>` +
        `<span class="jlink">Read article${ARROW(16)}</span></div></a>`
    )
    .join('\n');
  return (
    `<div class="sechead">${pill(j.badge || 'Journal')}<h2 class="rv">${lines(j.title)}</h2>` +
    (str(j.subtitle) ? `<p class="secsub">${esc(j.subtitle)}</p>` : '') +
    `</div>\n<div class="journal-grid${list(posts).length < 3 ? ' few' : ''}">\n${cards}\n</div>`
  );
}

function contact(c) {
  const href = safeUrl(c.button_href);
  const cv = safeUrl(c.cv_file);
  return (
    `<div class="stripes" aria-hidden="true"><div></div><div></div><div></div><div></div><div></div><div></div></div>\n` +
    `<div class="cta-in">\n<h2>${lines(c.title)}</h2>\n` +
    (str(c.text) ? `<p>${esc(c.text)}</p>\n` : '') +
    `<div class="cta-btns">` +
    (href ? `<a class="pill" href="${attr(href)}"${ext(href)}>${esc(c.button_label || 'Get in touch')}${ARROW(18)}</a>` : '') +
    // The CV is an upload in the panel. Empty means no button at all, so it
    // can wait there for the file without a dead link on the site.
    (cv ? `<a class="pill ghost" href="${attr(cv)}" download>${esc(c.cv_label || 'Download CV')}${ARROW(18)}</a>` : '') +
    `</div>\n</div>`
  );
}

const FAB_ICON = {
  youtube: ['radial-gradient(circle at 35% 28%, #FF8A80, #FF1F1F 45%, #B80000)', 'rgba(184,0,0,.6)', '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M9 7.5v9l8-4.5z"/></svg>'],
  linkedin: ['radial-gradient(circle at 35% 28%, #7FC0FF, #1A7FE0 45%, #0A4E9B)', 'rgba(10,78,155,.6)', '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.3 0-2.9-1.8-2.9s-2.1 1.4-2.1 2.8V21h-4z"/></svg>'],
  email: ['radial-gradient(circle at 35% 28%, #A9D4FF, #4A90E2 50%, #2B62B0)', 'rgba(43,98,176,.6)', '<svg aria-hidden="true" width="26" height="20" viewBox="0 0 26 20"><rect x="1" y="1" width="24" height="18" rx="3" fill="#fff"/><path d="M2 3l11 8 11-8" fill="none" stroke="#4A90E2" stroke-width="1.8" stroke-linejoin="round"/></svg>'],
};

function fab(c) {
  const links = list(c.chat_links).filter((l) => safeUrl(l.href));
  if (!links.length) return '';
  return (
    `<div class="fab">\n<div class="fab-links" id="fab-links" hidden>\n` +
    links
      .map((l) => {
        const f = pick(FAB_ICON, l.icon, FAB_ICON.email);
        return `<a class="fabi" href="${attr(l.href)}"${ext(l.href)} aria-label="${attr(l.label)}" style="background: ${f[0]}; box-shadow: inset 0 -4px 8px rgba(0,0,0,.25), inset 0 3px 6px rgba(255,255,255,.45), 0 10px 20px -8px ${f[1]}">${f[2]}</a>`;
      })
      .join('\n') +
    `\n</div>\n` +
    (str(c.chat_label) ? `<span class="tip">${esc(c.chat_label)}</span>\n` : '') +
    `<button type="button" class="fab-btn" aria-label="Open contact links" aria-expanded="false" aria-controls="fab-links" data-fab>` +
    `<svg class="fab-open" aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="#fff"><path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M7 9h10M7 12.5h6" stroke="#14726C" stroke-width="1.8" stroke-linecap="round"/></svg>` +
    `<svg class="fab-close" aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>` +
    `</button>\n</div>`
  );
}

function footer(f) {
  return (
    `<div class="foot-in">\n` +
    `<a href="#top" class="foot-brand"><img src="${LOGO}" alt="" aria-hidden="true" style="width: 29px; height: 34px; display: block; ${LOGO_WHITE} flex-shrink: 0"><span>${esc(f.brand)}</span></a>\n` +
    `<p class="foot-tag">${esc(f.tagline_1)}<br><span>${esc(f.tagline_2)}</span></p>\n` +
    `<div class="foot-cols">\n` +
    list(f.columns)
      .map(
        (col) =>
          `<div><span>${esc(col.title)}</span>` +
          list(col.links).filter((l) => safeUrl(l.href)).map((l) => `<a href="${attr(l.href)}"${ext(l.href)}>${esc(l.label)}</a>`).join('') +
          `</div>`
      )
      .join('\n') +
    `\n</div>\n<div class="foot-base"><span>${esc(f.copyright)}</span></div>\n</div>`
  );
}

/** Returns the HTML for every e-* region of index.html except e-head. */
function renderHome(c, posts) {
  return {
    regions: {
      'e-nav': nav(c.nav),
      'e-hero': hero(c.hero, c.nav.brand),
      'e-projects': projects(c.projects),
      'e-skills': toolkit(c.skills),
      'e-services': services(c.services),
      'e-crafts': crafts(c.crafts),
      'e-sectors': sectors(c.sectors),
      'e-certs': certs(c.certs),
      'e-journal': journal(c.journal, posts),
      'e-contact': contact(c.contact),
      'e-fab': fab(c.contact),
      'e-footer': footer(c.footer),
    },
  };
}

module.exports = { renderHome, ICONS, SHOW, TOOL, FIGURES };
