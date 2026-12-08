// Overhoren van een whiteboard of mindmap: welke blaadjes verborgen worden, en wat je typte
// vergelijken met wat er echt staat. Geen DOM en niets wordt bewaard.
import { check, normalize, fold, distance } from './learn.js';

// Welke blaadjes je kunt overhoren. Een tak van een mindmap (met een ouder) wordt helemaal
// verborgen; bij een blaadje zonder ouder blijft de titel staan en verdwijnen de regels.
export function quizzable(items) {
  const out = new Map();
  for (const it of items || []) {
    if (it.kind !== 'sticky') continue;
    const lines = (it.lines || []).filter(l => l.text?.trim());
    if (it.parent) out.set(it.id, { hideTitle: true });
    else if (lines.length) out.set(it.id, { hideTitle: false });
  }
  return out;
}

// De stukjes van wat je typte: per regel, en ook gesplitst op komma's.
function pieces(typed) {
  const out = [];
  for (const line of String(typed || '').split('\n')) {
    const clean = line.replace(/^\s*(?:[-*•▪◦–]|\d{1,3}[.)])\s*/, '').trim();
    if (!clean) continue;
    out.push(clean);
    const parts = clean.split(/\s*[,;]\s*/).filter(Boolean);
    if (parts.length > 1) out.push(...parts);
  }
  return out;
}

// De belangrijke woorden van een regel (langer dan drie letters), zonder accenten.
const bigWords = text => fold(normalize(text)).split(' ').filter(w => w.length > 3);

// Een langere regel telt ook als een getypt stukje twee derde van haar belangrijke woorden
// bevat (een typfout per woord mag). Wie uit het hoofd leert, typt zelden alles letterlijk.
function mostWords(piece, text) {
  const want = bigWords(text);
  if (want.length < 3) return false;
  const have = bigWords(piece);
  const hits = want.filter(w => have.some(h => distance(h, w) <= (w.length > 7 ? 2 : 1))).length;
  return hits / want.length >= 2 / 3;
}

// Elke verborgen titel en regel telt als gekend als een stukje van wat je typte erop lijkt
// (juist of bijna, zoals bij de flashcards). Geeft { parts: [{ text, ok }], score: 0..1 }.
export function compareTyped(typed, item, titleHidden) {
  const want = [
    ...(titleHidden && item.title?.trim() ? [item.title.trim()] : []),
    ...(item.lines || []).map(l => l.text.trim()).filter(Boolean),
  ];
  const got = pieces(typed);
  const parts = want.map(text => ({ text, ok: got.some(g => check(g, [text]).verdict !== 'bad' || mostWords(g, text)) }));
  const score = parts.length ? parts.filter(p => p.ok).length / parts.length : 0;
  return { parts, score };
}

export function grade(score) {
  return score >= 0.75 ? 'good' : score >= 0.4 ? 'half' : 'bad';
}
