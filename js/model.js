// Datamodel, kleuren en vaste maten.
import { esc } from './ui.js';

export const PAGE_W = 820;
export const PAGE_H = 1160;
export const PAGE_GAP = 48;
export const pageTop = i => i * (PAGE_H + PAGE_GAP);
// Op welke pagina ligt deze hoogte (in wereldcoördinaten)?
export const pageIndexAt = y => Math.max(0, Math.floor((y + PAGE_GAP / 2) / (PAGE_H + PAGE_GAP)));

// Lijnenpatroon per papiersoort: waar de eerste lijn ligt (vanaf de bovenkant van de pagina)
// en de afstand tussen de lijnen. Getypte tekst valt tussen twee lijnen.
export const PAPER_LINES = {
  lijnen: { first: 20, step: 40 },
  cornell: { first: 20, step: 40 },
  ruitjes: { first: 0, step: 30 },
  puntjes: { first: 15, step: 30 },
};

const CORNELL_SPLIT = 220;   // de verticale lijn van de kantlijn
const CORNELL_SUMMARY = 900; // de lijn boven de samenvatting
const MARGIN = 24;

// Waar komt getypte tekst op een notebookpagina met lijnen? null = vrij plaatsen.
export function snapToPaper(doc, wx, wy) {
  if (doc?.type !== 'notebook') return null;
  const page = pageIndexAt(wy);
  const lines = PAPER_LINES[doc.paper || 'lijnen'];
  if (!page || page >= (doc.content.pages || 1) || !lines) return null;
  const top = pageTop(page);
  const localY = Math.min(Math.max(wy - top, lines.first), PAGE_H - lines.step);
  const k = Math.floor((localY - lines.first) / lines.step);
  let x = Math.min(Math.max(wx, MARGIN), PAGE_W - 120);
  let right = PAGE_W - MARGIN;
  if (doc.paper === 'cornell' && localY < CORNELL_SUMMARY) {
    // Links van de kantlijn loopt de tekst door tot aan de kantlijn.
    if (x < CORNELL_SPLIT) right = CORNELL_SPLIT - 8;
    else x = Math.max(x, CORNELL_SPLIT + 8);
  }
  return { x: Math.round(x), y: Math.round(top + lines.first + k * lines.step), w: Math.round(right - x), lh: lines.step };
}

// Hoeveel pagina's zijn er minstens nodig om alle inhoud te tonen?
export function pagesNeeded(content) {
  let last = 0;
  for (const it of content?.items || []) last = Math.max(last, pageIndexAt(it.y + (it.h || it.lh || 40) / 2));
  for (const s of content?.strokes || []) if (s.points?.length) last = Math.max(last, pageIndexAt(s.points[0][1]));
  return last + 1;
}

// Gebogen verbindingslijn tussen twee blaadjes van een mindmap (rechthoeken {x, y, w, h}).
export function linkPath(a, b) {
  const ax = a.x + a.w / 2, ay = a.y + a.h / 2, bx = b.x + b.w / 2, by = b.y + b.h / 2;
  const r = v => Math.round(v);
  if (Math.abs(bx - ax) >= Math.abs(by - ay)) {
    const sx = bx > ax ? a.x + a.w : a.x, ex = bx > ax ? b.x : b.x + b.w, mx = (sx + ex) / 2;
    return `M${r(sx)} ${r(ay)}C${r(mx)} ${r(ay)} ${r(mx)} ${r(by)} ${r(ex)} ${r(by)}`;
  }
  const sy = by > ay ? a.y + a.h : a.y, ey = by > ay ? b.y : b.y + b.h, my = (sy + ey) / 2;
  return `M${r(ax)} ${r(sy)}C${r(ax)} ${r(my)} ${r(bx)} ${r(my)} ${r(bx)} ${r(ey)}`;
}

// Notitieblaadjes: achtergrond + markeerkleur voor regels.
export const STICKY_COLORS = {
  roze: { bg: '#f8aeb5', hl: '#f2738b' },
  paars: { bg: '#e8d6fb', hl: '#c79ef4' },
  geel: { bg: '#f9e17a', hl: '#f3bd35' },
  blauw: { bg: '#cde3fb', hl: '#7fc0f4' },
  oranje: { bg: '#fbc898', hl: '#f5994f' },
  groen: { bg: '#c9ecc1', hl: '#86d27b' },
};

export const INK_COLORS = ['#1d1d1f', '#ffffff', '#8e6bbf', '#2f9e44', '#2b8a9e', '#e03131', '#1c7ed6', '#f08c00'];
export const HL_COLORS = ['#ffe066', '#b2f2bb', '#a5d8ff', '#fcc2d7', '#d0bfff', '#ffc078'];

export const COVERS = {
  bordeaux: { bg: '#66262a', accent: '#e0d49a' },
  marine: { bg: '#1f3a5f', accent: '#9cc3e6' },
  bos: { bg: '#24432f', accent: '#c9dd9a' },
  oker: { bg: '#b7791f', accent: '#fbe7b5' },
  grafiet: { bg: '#2b2b2e', accent: '#f08c8c' },
  lila: { bg: '#5f4b8b', accent: '#f3c6e0' },
};

export const PAPERS = {
  lijnen: 'Gelinieerd', ruitjes: 'Ruitjes', puntjes: 'Puntjes', blanco: 'Blanco',
  cornell: 'Cornell-notities', week: 'Weekplanner',
};

const DAYS = ['Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag', 'Zondag'];

// Een weekplanner-pagina: zeven vakken plus een vak voor notities.
export function weekPageSVG() {
  const cells = [...DAYS, 'Notities'].map((d, i) => {
    const x = 40 + (i % 2) * 380, y = 40 + Math.floor(i / 2) * 270;
    return `<rect x="${x}" y="${y}" width="360" height="250" rx="14" fill="none" stroke="#c8d7ec" stroke-width="2"/>
      <text x="${x + 18}" y="${y + 34}" font-family="Caveat, cursive" font-size="30" font-weight="700" fill="#5b7aa6">${d}</text>
      <line x1="${x + 16}" y1="${y + 48}" x2="${x + 344}" y2="${y + 48}" stroke="#c8d7ec" stroke-width="1.5"/>`;
  }).join('');
  return `<svg viewBox="0 0 ${PAGE_W} ${PAGE_H}" width="100%" height="100%" aria-hidden="true">${cells}</svg>`;
}

function weekDates() {
  const now = new Date();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  return DAYS.map((d, i) => {
    const t = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return `${d} ${t.getDate()}/${t.getMonth() + 1}`;
  });
}

const sticky = (x, y, color, title, lines = [], w = 260, h = 200) =>
  ({ id: uid(), kind: 'sticky', x, y, w, h, color, title, lines: lines.map(t => ({ text: t.trim(), indent: t.startsWith('  ') ? 1 : 0, hl: false })) });
const label = (x, y, text, size = 34) => ({ id: uid(), kind: 'text', x, y, text, size, color: '#1d1d1f' });
const shape = (kind, a, b, color = '#1d1d1f', width = 3) => ({ id: uid(), tool: 'pen', shape: kind, color, width, points: [a, b] });

// Sjablonen voor een nieuw whiteboard.
export const BOARD_TEMPLATES = {
  leeg: { label: 'Leeg', hint: 'Een leeg whiteboard', make: () => ({ items: [], strokes: [] }) },
  week: {
    label: 'Weekplanner',
    hint: 'Een blaadje per dag van deze week',
    make: () => {
      const colors = ['geel', 'roze', 'blauw', 'groen', 'oranje', 'paars', 'geel'];
      const items = weekDates().map((d, i) => sticky((i % 4) * 290, Math.floor(i / 4) * 260, colors[i], d));
      items.push(sticky(870, 260, 'blauw', 'Deze week niet vergeten', []));
      return { items, strokes: [] };
    },
  },
  kanban: {
    label: 'Kanban',
    hint: 'To do, bezig en klaar: sleep blaadjes van kolom naar kolom',
    make: () => {
      const cols = ['To do', 'Bezig', 'Klaar'];
      return {
        items: [
          ...cols.map((c, i) => label(i * 340 + 16, -10, c, 40)),
          sticky(30, 60, 'geel', 'Taak', ['Sleep me naar Bezig'], 260, 120),
          sticky(30, 210, 'roze', 'Nog een taak', [], 260, 120),
        ],
        strokes: cols.map((_, i) => shape('rect', [i * 340, -20], [i * 340 + 320, 760], '#b9c4d4', 2)),
      };
    },
  },
  vergadering: {
    label: 'Vergadering',
    hint: 'Agenda, notities, beslissingen en acties',
    make: () => ({
      items: [
        label(0, -70, 'Vergadering ' + new Date().toLocaleDateString('nl-BE'), 40),
        sticky(0, 0, 'geel', 'Agenda', ['Opening', 'Vorig verslag', 'Rondvraag']),
        sticky(290, 0, 'blauw', 'Notities', [], 380, 420),
        sticky(0, 230, 'groen', 'Beslissingen', []),
        sticky(700, 0, 'roze', 'Acties', ['Wie · wat · tegen wanneer'], 280, 420),
      ],
      strokes: [],
    }),
  },
  mindmap: {
    label: 'Mindmap',
    hint: 'Een centraal idee met vier takken. Met + maak je er meer.',
    make: () => {
      const c = sticky(380, 260, 'oranje', 'Centraal idee', [], 240, 120);
      const arms = [[0, 0, 'geel'], [760, 0, 'blauw'], [0, 520, 'groen'], [760, 520, 'paars']];
      // `parent` verbindt een tak met het centrale idee; de lijn wordt vanzelf getekend.
      const items = [c, ...arms.map(([x, y, col], i) => ({ ...sticky(x, y, col, `Idee ${i + 1}`, [], 240, 140), parent: c.id }))];
      return { items, strokes: [] };
    },
  },
};

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// Rondleiding voor nieuwe gebruikers. De vaste id voorkomt dubbele exemplaren
// als iemand op twee toestellen tegelijk voor het eerst inlogt.
// Verhoog WELCOME_VERSION telkens de inhoud verandert: via Nieuw → Rondleiding
// krijgt een verouderde rondleiding dan de nieuwe inhoud.
export const WELCOME_VERSION = 6;

const welcomeSticker = (key, x, y, size, rot) => ({ id: uid(), kind: 'sticker', key, x, y, w: size, h: size, rot });

export function welcomeContent() {
  const now = new Date();
  const today = `${now.getDate()}/${now.getMonth() + 1}`;
  const W = 320, gap = 30, col = i => i * (W + gap), row2 = 340, row3 = 680;
  const mindmap = sticky(col(1), row3, 'oranje', 'Mindmap', [
    'Selecteer dit blaadje en tik op een +',
    'Sleep een + naar een ander blaadje om ze te verbinden',
    'Versleep mij: mijn takken gaan mee',
    'Overhoren (vraagteken bovenaan): de tekst verdwijnt, jij raadt',
  ], W, 200);
  const items = [
    label(0, -130, 'Welkom bij Notitiemaker 👋', 58),
    label(4, -56, 'Een korte rondleiding. Alles hier mag je aanpassen, verslepen of weggooien.', 26),
    sticky(col(0), 0, 'geel', 'Begin hier', [
      'Kies bovenaan het pijltje',
      'Tik op een regel om ze te markeren',
      'Dubbeltik op een blaadje om te bewerken',
      'Sleep een blaadje om het te verplaatsen',
      'Blauw bolletje = groter of kleiner',
    ], W, 280),
    sticky(col(1), 0, 'blauw', 'Tekenen', [
      'Pen, markeerstift en gum staan bovenaan',
      'Hou de pen even stil aan het einde',
      '  = een rechte lijn of nette vorm',
      'Vormen en pijlen: het vormen-icoon',
      'Lasso: omcirkel om te verplaatsen',
      'Met een Apple Pencil schuift je vinger',
    ], W, 280),
    sticky(col(2), 0, 'groen', 'Rondkijken', [
      'Knijpen om in en uit te zoomen',
      'Twee vingers slepen om te schuiven',
      'Computer: scrollen, of ⌘ + scrollen om te zoomen',
      'Het kader-icoon zet alles in beeld',
    ], W, 280),
    sticky(col(0), row2, 'roze', 'Documenten', [
      'Nieuw: een notebook, whiteboard of flashcards',
      'Kies een sjabloon: weekplanner, kanban, Cornell, …',
      '+ bovenaan opent een extra tabblad',
      'Weggegooid? Kijk in de prullenbak',
      'Klik op de documentnaam voor versies en PDF',
    ], W, 280),
    sticky(col(1), row2, 'paars', 'Handig om te weten', [
      'Alles synchroniseert vanzelf met je andere toestellen',
      'Op twee toestellen tegelijk bewerkt? Alles wordt samengevoegd',
      'Werkt ook zonder internet',
      'Zoeken vindt ook je handschrift',
      'iPad: Deel → Zet op beginscherm',
      'Je naam linksonder: account en wachtwoord',
    ], W, 280),
    sticky(col(2), row2, 'oranje', 'Probeer het zelf', [
      `${today}: deze rondleiding bekijken`,
      'Tik op deze regel',
      'Plak een sticker op dit blaadje',
      'Alles gemarkeerd? Kijk wat er gebeurt',
    ], W, 280),
    sticky(col(3), row2, 'geel', 'Stickers', [
      'Het stickers-icoon in de werkbalk',
      'Kies er een en tik op het canvas',
      'Bolletje erboven = draaien',
      'Eigen sticker: teken iets, omcirkel het met de lasso en kies Sticker',
      'Of voeg een SVG-bestand toe',
    ], W, 280),
    sticky(col(0), row3, 'groen', 'Notebooks', [
      'Pagina\'s-knop: pagina\'s verslepen, kopiëren of verwijderen',
      'Typ je op een gelinieerde pagina, dan staat de tekst op de lijnen',
      'Enter gaat naar de volgende lijn',
    ], W, 200),
    mindmap,
    { ...sticky(col(2) + 60, row3 + 30, 'blauw', 'Een tak', ['Ik beweeg mee met Mindmap'], 260, 120), parent: mindmap.id },
    sticky(col(0), row3 + 300, 'blauw', 'Focus-timer', [
      'Het klokje bovenaan: kies een doel en een tijd',
      'Of een pomodoro: 25/5 of 50/10',
      'Hou de app open: het scherm blijft aan',
      'Niets wordt bewaard',
    ], W, 200),
    sticky(col(3), row3, 'roze', 'Flashcards', [
      'Nieuw → Flashcards: typ je kaarten of plak een lijst',
      'Leren in 4 stappen: bekijken, kiezen, omdraaien, typen',
      'Voor → achter, omgekeerd of door elkaar',
      'Gekende kaarten komen later terug om te herhalen',
    ], W, 200),
    label(col(3) + 20, 6, 'Teken hier iets ✍️', 34),
    // Een paar echte stickers, als voorbeeld.
    welcomeSticker('raket', 600, -170, 84, 12),
    welcomeSticker('klaar', W - 46, -26, 64, 8),
    welcomeSticker('idee', col(2) - 40, row2 - 46, 64, -10),
    welcomeSticker('tapeRoze', col(3) + 110, row2 - 40, 100, 0),
    welcomeSticker('boeken', col(3) + W - 46, row3 - 40, 66, 8),
  ];
  const strokes = [
    shape('rect', [col(3), 0], [col(3) + W, 290], '#9aa6b8', 4),
    shape('arrow', [col(2) + W + 6, row2 + 26], [col(3) + 36, 302], '#5f6b7a', 3),
  ];
  return { items, strokes };
}

export function welcomeDoc(userId) {
  return { ...newDoc('board', 'Welkom bij Notitiemaker'), id: `welkom-${userId}`, welcomeVersion: WELCOME_VERSION, content: welcomeContent() };
}

export function newDoc(type, title, opts = {}) {
  const now = Date.now();
  const base = { id: uid(), type, title, favorite: false, createdAt: now, updatedAt: now };
  if (type === 'notebook') {
    // Pagina 0 is de kaft.
    return { ...base, cover: opts.cover || 'bordeaux', paper: opts.paper || 'lijnen', content: { pages: 3, items: [], strokes: [] } };
  }
  if (type === 'cards') {
    // Flashcards: zie learn.js voor de velden.
    const items = [
      { id: 'sides', kind: 'setting', a: opts.a?.trim() || 'Voorkant', b: opts.b?.trim() || 'Achterkant' },
      { id: 'mode', kind: 'setting', v: 'ab' },
    ];
    return { ...base, content: { items, strokes: [] } };
  }
  return { ...base, content: (BOARD_TEMPLATES[opts.template] || BOARD_TEMPLATES.leeg).make() };
}

export function cloneDoc(doc) {
  const d = JSON.parse(JSON.stringify(doc));
  d.id = uid();
  d.title = `${doc.title} (kopie)`;
  d.favorite = false;
  d.createdAt = d.updatedAt = Date.now();
  return d;
}

// Alle tekst in een document, voor de zoekfunctie.
export function docText(doc) {
  const parts = [doc.title];
  for (const it of doc.content?.items || []) {
    if (it.kind === 'sticky') parts.push(it.title, ...(it.lines || []).map(l => l.text));
    else if (it.kind === 'card') parts.push(it.a, it.b);
    else parts.push(it.text);
  }
  if (doc.ocr?.text) parts.push(doc.ocr.text);
  return parts.join(' ').toLowerCase();
}

// Herkent een datum vooraan een regel, zoals "9/11:" of "23/11/2026".
// Geeft { label, rest, state } terug; state is 'today', 'soon', 'past' of 'later'.
export function lineDate(text, now = new Date()) {
  const m = text.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(\s*:?\s*)/);
  if (!m) return null;
  const day = +m[1], month = +m[2];
  if (day < 1 || day > 31 || month < 1 || month > 12) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let date;
  if (m[3]) {
    date = new Date(m[3].length === 2 ? 2000 + +m[3] : +m[3], month - 1, day);
  } else {
    // Zonder jaartal: kies het jaar waarbij de datum het dichtst bij vandaag ligt.
    date = [-1, 0, 1].map(o => new Date(today.getFullYear() + o, month - 1, day))
      .sort((a, b) => Math.abs(a - today) - Math.abs(b - today))[0];
  }
  const days = Math.round((date - today) / 86400000);
  const state = days === 0 ? 'today' : days < 0 ? 'past' : days <= 2 ? 'soon' : 'later';
  return { label: m[0].replace(/\s*:?\s*$/, ''), rest: text.slice(m[0].length), state, days };
}

// Aantal regels en gemarkeerde regels in alle blaadjes van een document.
export function stickyStats(doc) {
  let total = 0, done = 0;
  for (const it of doc.content?.items || []) {
    if (it.kind !== 'sticky') continue;
    for (const l of it.lines || []) {
      total++;
      if (l.hl) done++;
    }
  }
  return { total, done };
}

const SWIRL ='M300 -40 C 140 200, 90 420, 160 560 C 230 690, 420 660, 420 560 C 420 470, 300 470, 270 560 C 230 690, 400 860, 600 860 C 760 860, 790 760, 730 720 C 650 670, 560 780, 600 920 C 640 1060, 760 1100, 880 1100';

function wrapTitle(title) {
  const lines = [];
  let cur = '';
  for (const w of title.split(/\s+/).filter(Boolean)) {
    if (cur && (cur + ' ' + w).length > 14) { lines.push(cur); cur = w; }
    else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) lines.push(cur);
  if (lines.length > 3) { lines.length = 3; lines[2] += '…'; }
  return lines.length ? lines : ['Notebook'];
}

export function coverSVG(doc) {
  const c = COVERS[doc.cover] || COVERS.bordeaux;
  const lines = wrapTitle(doc.title || '');
  const lh = 76;
  const boxH = 70 + lines.length * lh;
  const boxY = 600 - boxH / 2;
  const tspans = lines.map((l, i) => `<tspan x="410" dy="${i ? lh : 0}">${esc(l)}</tspan>`).join('');
  return `<svg viewBox="0 0 ${PAGE_W} ${PAGE_H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <rect width="${PAGE_W}" height="${PAGE_H}" fill="${c.bg}"/>
    <path d="${SWIRL}" fill="none" stroke="${c.accent}" stroke-width="54" stroke-linecap="round"/>
    <rect x="150" y="${boxY}" width="520" height="${boxH}" rx="30" fill="#fff"/>
    <text y="${boxY + 35 + lh * 0.75}" text-anchor="middle" font-family="Caveat, cursive" font-weight="500" font-size="74" fill="#111">${tspans}</text>
  </svg>`;
}
