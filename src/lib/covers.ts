import type { Game } from '../types';
import { storage } from './format';

/* Capas: busca por semelhança no acervo do libretro-thumbnails.
   Para cada console existe uma lista com os nomes das capas. Comparamos os nomes
   "simplificados": sem maiúsculas, acentos, pontuação, região, "The"/"A" e sem o "I" final.

   A capa que casou com cada jogo fica guardada no navegador. Então a lista de um console
   (centenas de KB) só é baixada quando aparece um jogo que ainda não foi resolvido:
   na primeira visita, ou quando entra jogo novo no acervo. */

interface CoverIndex {
  map: Record<string, string[]>;
  keys: string[];
  words?: { key: string; w: string[] }[];
  byWord?: Record<string, number[]>;
}

/** Lista de nomes de um sistema; o índice de busca só é montado quando alguém precisa dele. */
interface Loaded {
  names: string[];
  idx?: CoverIndex;
}
/** sistema -> lista carregada | 'loading' | null (não deu pra baixar). Sem entrada = ninguém pediu ainda. */
const COVER_IDX: Record<string, Loaded | 'loading' | null> = {};
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const COVER_CACHE_DAYS = 14;
const TAGS_RE = /\s*[([][^)\]]*[)\]]/g;

const repoName = (sys: string) => sys.replace(/ /g, '_');

/* "&" some junto com "and": o libretro grava "Battletoads & Double Dragon" como
   "Battletoads _ Double Dragon", e tem acervo que escreve "and" por extenso. */
function coverKey(s: string): string {
  s = String(s).replace(/\.png$/i, '').replace(TAGS_RE, ' ').replace(/&/g, ' ');
  s = s.toLowerCase().normalize('NFD').replace(/[^\x00-\x7F]/g, '').replace(/_/g, ' ');
  s = s.replace(/\b(the|a|an|and)\b/g, ' ');
  return s.replace(/[^a-z0-9]/g, '');
}

const STOP = new Set(['the', 'a', 'an', 'and']);
export function coverWords(s: string): string[] {
  s = String(s).replace(/\.png$/i, '').replace(TAGS_RE, ' ').replace(/&/g, ' ').replace(/'/g, '');
  s = s.toLowerCase().normalize('NFD').replace(/[^\x00-\x7F]/g, '');
  return s.split(/[^a-z0-9]+/).filter((w) => w && !STOP.has(w));
}

/* Sobras que vêm no nome do arquivo e não fazem parte do título:
   "Mother_3_BR", "GTA 3 ( Legendado )", "...-base-nsp", "[nxbrew.com]", "v1.2". */
export function stripJunk(s: string): string {
  return s
    .replace(/\bbase(?=[\s_-]+(nsp|xci|nsz|xcz)\b)/gi, ' ')
    .replace(/\b(nsp|xci|nsz|xcz|wbfs|nkit|nxbrew(\.com)?|eshop|legendado|dublado|traduzido|traducao|clandoordie|pt[\s_-]?br|br)\b/gi, ' ')
    .replace(/\bv\d+(\.\d+)*\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* Marca de sequência ou de outro jogo da série: "X" (Xenoblade Chronicles X), "2", "II".
   Um nome com uma dessas a mais (ou a menos) é outro jogo, mesmo que o resto seja igual.
   "1" e "I" não contam: "Persona" e "Persona 1" são o mesmo. */
export const SEQUEL = /^([2-9]|[1-9]\d|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii|xiii|xiv|xv|xvi)$/;

/** iguais, ou com 1 letra de diferença em palavras longas */
export function nearWord(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

function regionScore(name: string): number {
  let s = /\(USA/.test(name) ? 0 : /\(World/.test(name) ? 1 : /\(Brazil/.test(name) ? 2 : /Europe/.test(name) ? 3 : /Japan/.test(name) ? 4 : 5;
  if (/\((Beta|Proto|Demo|Sample|Pirate|Unl|Aftermarket)/i.test(name)) s += 10;
  if (/Switch Online|Virtual Console|Collection/i.test(name)) s += 1;
  return s;
}
const bestOf = (list: string[]) => list.slice().sort((a, b) => regionScore(a) - regionScore(b) || a.length - b.length)[0];

function buildCoverIdx(names: string[]): CoverIndex {
  const map: Record<string, string[]> = Object.create(null); // sem protótipo: nomes como "constructor" não quebram
  const keys: string[] = [];
  names.forEach((n) => {
    const k = coverKey(n);
    if (!k) return;
    if (!map[k]) {
      map[k] = [];
      keys.push(k);
    }
    map[k].push(n.replace(/\.png$/i, ''));
  });
  keys.sort();
  return { map, keys };
}

/* Por palavras: todas as palavras do seu nome precisam aparecer no nome do acervo.
   Ganha o que tiver menos palavras sobrando. */
function wordMatch(idx: CoverIndex, name: string): string | null {
  const want = coverWords(name);
  if (!want.length) return null;
  if (!idx.words) {
    idx.words = idx.keys.map((k) => ({ key: k, w: coverWords(idx.map[k][0]) }));
    const byWord: Record<string, number[]> = Object.create(null);
    idx.words.forEach((e, i) => e.w.forEach((w) => (byWord[w] || (byWord[w] = [])).push(i)));
    idx.byWord = byWord;
  }
  const words = idx.words;
  // candidatos: nomes que contêm a palavra mais rara do seu nome; se nenhuma existir igual, varre tudo
  let pool: number[] | null = null;
  want.forEach((w) => {
    const l = idx.byWord![w];
    if (l && (!pool || l.length < pool.length)) pool = l;
  });
  const cands = pool ? (pool as number[]).map((i) => words[i]) : words;
  let best: string | null = null;
  let bestExtra = 99;
  cands.forEach((e) => {
    if (e.w.length - want.length >= bestExtra || e.w.length < want.length) return;
    const used: number[] = [];
    for (const w of want) {
      let ok = false;
      for (let j = 0; j < e.w.length; j++) {
        if (!used.includes(j) && nearWord(w, e.w[j])) {
          used.push(j);
          ok = true;
          break;
        }
      }
      if (!ok) return;
    }
    if (e.w.some((w, j) => !used.includes(j) && SEQUEL.test(w))) return; // "Street Fighter" não é "Street Fighter II"
    const extra = e.w.length - want.length;
    if (extra < bestExtra) {
      bestExtra = extra;
      best = e.key;
    }
  });
  return best && bestExtra <= 4 ? bestOf(idx.map[best]) : null;
}

/* Guarda no navegador qual capa casou com cada nome, pra não refazer a busca na próxima visita. */
const MATCH_MEM: Record<string, Record<string, string>> = {};
let matchDirty: Record<string, 1> = {};
let matchTimer: ReturnType<typeof setTimeout> | undefined;

function matchMem(sys: string) {
  if (!MATCH_MEM[sys]) MATCH_MEM[sys] = storage.get<Record<string, string>>('arc-match-v3:' + sys, {});
  return MATCH_MEM[sys];
}
function saveMatchMem(sys: string) {
  matchDirty[sys] = 1;
  // grava no máximo a cada 1,5 s (e não a cada jogo resolvido)
  matchTimer ??= setTimeout(() => {
    matchTimer = undefined;
    Object.keys(matchDirty).forEach((k) => storage.set('arc-match-v3:' + k, MATCH_MEM[k]));
    matchDirty = {};
  }, 1500);
}
function forgetMatches(sys: string) {
  MATCH_MEM[sys] = {};
  storage.remove('arc-match-v3:' + sys);
}

function loadedIdx(sys: string | null): CoverIndex | null {
  const entry = sys ? COVER_IDX[sys] : null;
  if (!entry || entry === 'loading') return null;
  return (entry.idx ??= buildCoverIdx(entry.names));
}

/** Capa do jogo: o nome dela no acervo, null (não tem) ou undefined (ainda não dá pra saber:
    a lista do console está a caminho, ou não deu pra baixar). */
function findCover(g: Game): string | null | undefined {
  if (!g.sys) return null;
  const mem = matchMem(g.sys);
  if (own(mem, g.base)) return mem[g.base] || null; // já resolvido: nem precisa da lista
  const idx = loadedIdx(g.sys);
  if (!idx) {
    needList(g.sys);
    return undefined;
  }
  const clean = stripJunk(g.base.replace(TAGS_RE, '')) || g.base.replace(TAGS_RE, '').trim();
  const tries = [coverKey(clean)];
  if (/\s(I|1)$/i.test(clean)) tries.push(coverKey(clean.replace(/\s(I|1)$/i, '')));
  let hit: string | null = null;
  for (let i = 0; i < tries.length && !hit; i++) if (idx.map[tries[i]]) hit = bestOf(idx.map[tries[i]]);
  if (!hit) hit = wordMatch(idx, clean);
  mem[g.base] = hit || '';
  saveMatchMem(g.sys);
  return hit;
}

/** Tem (ou provavelmente tem) capa? Enquanto a lista não chega, assume que sim. */
export function hasCover(g: Game): boolean {
  if (g.folder) return false;
  const hit = g.sys ? findCover(g) : null;
  if (hit !== null) return true;
  return !!eshopKnown(g) || !!wikiKnown(g); // capa da eShop ou da Wikipédia já encontrada antes
}

/* ---------- Switch e Switch 2: capa oficial da eShop europeia da Nintendo ----------
   Fonte principal desses consoles: é a arte da versão de Switch (o remaster tem a capa dele,
   não a do jogo original). A busca da eShop não libera acesso direto do navegador (CORS),
   mas aceita JSONP: a resposta vem como um script que chama uma função nossa.
   Um pedido por jogo, espaçados; resultado guardado no navegador como as outras capas. */
const ESHOP_KEY = 'arc-eshop-v2'; // v2: "X" e outras marcas de sequência contam
const ESHOP_CONSOLES = new Set(['Switch', 'NS2']);
let eshopMem: WikiMem | null = null;
const em = () => (eshopMem ??= storage.get<WikiMem>(ESHOP_KEY, {}));
const eshopQueue: string[] = [];
const eshopQueued = new Set<string>();
let eshopRunning = false;

function eshopKnown(g: Game): string | null {
  if (!ESHOP_CONSOLES.has(g.short)) return null;
  const t = wikiTitle(g);
  return (t && em()[t]?.u) || null;
}
/** URL da capa na eShop, null (não tem ou não é Switch) ou undefined (ainda vai perguntar). */
function eshopCover(g: Game): string | null | undefined {
  if (!ESHOP_CONSOLES.has(g.short)) return null;
  const t = wikiTitle(g);
  if (!t) return null;
  const e = em()[t];
  if (e && (e.u || Date.now() - e.t < WIKI_MISS_TTL)) return e.u || null;
  if (!eshopQueued.has(t)) {
    eshopQueued.add(t);
    eshopQueue.push(t);
    void pumpEshop();
  }
  return undefined;
}

let jsonpSeq = 0;
function jsonp<T>(url: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const name = '__arcEshop' + ++jsonpSeq;
    const s = document.createElement('script');
    const done = () => {
      clearTimeout(timer);
      delete (window as unknown as Record<string, unknown>)[name];
      s.remove();
    };
    const timer = setTimeout(() => (done(), reject(new Error('tempo esgotado'))), 12000);
    (window as unknown as Record<string, unknown>)[name] = (data: T) => (done(), resolve(data));
    s.onerror = () => (done(), reject(new Error('falhou')));
    s.src = url + '&json.wrf=' + name;
    document.head.appendChild(s);
  });
}

interface EshopDoc {
  title: string;
  image_url?: string;
  image_url_sq_s?: string;
}
/** Quantas palavras sobram no nome da eShop, ou -1 se não for o mesmo jogo. */
function extraWords(mine: string, theirs: string): number {
  const want = coverWords(mine).filter((w) => w.length > 1 || /\d/.test(w) || SEQUEL.test(w));
  const have = coverWords(theirs);
  if (!want.length) return -1;
  const missing = want.filter((w) => !have.some((h) => nearWord(w, h)));
  // pode faltar uma palavra qualquer, mas nunca a marca de sequência ("Xenoblade Chronicles X")
  if (missing.length > (want.length >= 3 ? 1 : 0) || missing.some((w) => SEQUEL.test(w))) return -1;
  // e o nome de lá não pode ter uma marca que o seu não tem
  if (have.some((h) => SEQUEL.test(h) && !want.includes(h))) return -1;
  return have.length - (want.length - missing.length);
}

async function pumpEshop(): Promise<void> {
  if (eshopRunning) return;
  eshopRunning = true;
  while (eshopQueue.length) {
    const t = eshopQueue.shift()!;
    const q = t.replace(/\s+(1|I)$/, '').replace(/[^\p{L}\p{N}' ]+/gu, ' ').trim();
    try {
      const url =
        'https://searching.nintendo-europe.com/en/select?wt=json&rows=6&fl=title,image_url,image_url_sq_s' +
        '&fq=' + encodeURIComponent('type:GAME AND system_names_txt:"switch"') + '&q=' + encodeURIComponent(q);
      const res = await jsonp<{ response?: { docs?: EshopDoc[] } }>(url);
      let best: EshopDoc | null = null;
      let bestExtra = 99;
      for (const d of res.response?.docs || []) {
        const x = extraWords(q, d.title);
        if (x >= 0 && x < bestExtra && (d.image_url || d.image_url_sq_s)) {
          best = d;
          bestExtra = x;
        }
      }
      // "packshot" é a caixa do jogo; quando não tem, vale a arte quadrada
      const u = best ? (best.image_url && /packshot|\/PS_/i.test(best.image_url) ? best.image_url : best.image_url_sq_s || best.image_url!) : '';
      const mem = em();
      mem[t] = { u, t: Date.now() };
      storage.set(ESHOP_KEY, mem);
      notify();
    } catch {
      // sem rede ou a eShop não respondeu: tenta esse de novo daqui a 10 minutos
      setTimeout(() => {
        eshopQueue.push(t);
        void pumpEshop();
      }, 10 * 60e3);
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  eshopRunning = false;
}

/* ---------- Capa de reserva: a imagem do artigo do jogo na Wikipédia (inglês) ----------
   Para quem o libretro não cobre (Switch, Xbox 360, PS3, Wii U...) ou não achou.
   A Wikipédia bloqueia quem faz muitos pedidos seguidos, então:
   - pergunta até 50 títulos num pedido só (com as variações de cada nome), sem busca livre;
   - espaça os pedidos e, se for bloqueado, espera 10 minutos sem marcar nada como "sem capa";
   - guarda no navegador: capa achada fica pra sempre; "não achou" vale 7 dias. */
// v2: capa do remake em console novo (Link's Awakening 2019 no Switch); v3: remaster sem capa própria fica sem capa
const WIKI_KEY = 'arc-wikicapa-v3';
/** nome que indica versão nova de um jogo antigo */
const REMASTER = /\b(remaster(ed)?|hd|deluxe|definitive|remake|dx|reforged|director'?s cut|golden|royal)\b/i;
const WIKI_MISS_TTL = 7 * 864e5;
type WikiMem = Record<string, { u: string; t: number }>;
let wikiMem: WikiMem | null = null;
const wm = () => (wikiMem ??= storage.get<WikiMem>(WIKI_KEY, {}));
/** chave -> título e ano mínimo do console (0 = qualquer) */
const wikiPending = new Map<string, { t: string; year: number }>();
let wikiTimer: ReturnType<typeof setTimeout> | undefined;
let wikiBusy = false;
let wikiBlockedUntil = 0;

const ARCADE_SYS = new Set(['MAME', 'FBNeo - Arcade Games']);
/* Ano em que cada console novo saiu. Num console desses, um jogo com nome de clássico
   ("Link's Awakening" no Switch) é o remake: procura o artigo lançado a partir desse ano. */
const CONSOLE_YEAR: Record<string, number> = { Switch: 2017, NS2: 2025, PS4: 2013, PS5: 2020, 'Wii U': 2012, X360: 2005, PS3: 2006, '3DS': 2011, Vita: 2011 };
const consoleYear = (g: Game) => CONSOLE_YEAR[g.short] || 0;
/** Título limpo usado na Wikipédia; null = esse arquivo não deve ganhar capa de lá. */
function wikiTitle(g: Game): string | null {
  if (g.folder || (g.sys && ARCADE_SYS.has(g.sys)) || /^(dlc|updates?|bios|patch)/i.test(g.path[0] || '')) return null;
  let t = g.title.replace(/[_]+/g, ' ').replace(/\[.*$/, '');
  // Recomps e arquivos com nome de código ("CUSA03173"): o nome do jogo é o da pasta onde ele está
  const folder = g.path[g.path.length - 1];
  if (folder && (/^recomp/i.test(g.consoleName.trim()) || /^[A-Z]{4}\d{5}$/.test(t.trim()))) t = folder;
  t = t.replace(/[-_\s]+(windows|win64|win32|pc|linux|port|recomp)\b/gi, ' ');
  if (!/\s/.test(t.trim())) t = t.replace(/-+/g, ' '); // "team-sonic-racing-base-nsp"
  t = stripJunk(t)
    .replace(/\s+-\s+/g, ' ')
    .replace(/[\s-]+$/, '')
    .replace(/\s+base$/i, '') // "persona 3 base"
    .trim();
  return t.length >= 3 ? t : null;
}
/** chave na memória: o mesmo nome em console novo e antigo tem capa diferente */
function wikiKey(g: Game): string | null {
  const t = wikiTitle(g);
  if (!t) return null;
  const y = consoleYear(g);
  return y ? t + '@' + y : t;
}
function wikiKnown(g: Game): string | null {
  const k = wikiKey(g);
  const e = k ? wm()[k] : undefined;
  return e?.u || null;
}
/** URL da capa na Wikipédia, null (não tem) ou undefined (ainda vai perguntar). */
function wikiCover(g: Game): string | null | undefined {
  const k = wikiKey(g);
  if (!k) return null;
  const e = wm()[k];
  if (e && (e.u || Date.now() - e.t < WIKI_MISS_TTL)) return e.u || null;
  if (!wikiPending.has(k)) {
    wikiPending.set(k, { t: wikiTitle(g)!, year: consoleYear(g) });
    wikiTimer ??= setTimeout(runWiki, 400);
  }
  return undefined;
}

const EDITION =
  /\s+(deluxe|complete|definitive|digital bonus|game of the year|goty|master collection|special|anniversary)?\s*(edition|version|collection version)$|\s+(hd|remastered|deluxe)$/i;
const ROMAN = /\b(hd|rpg|snk|svc|ii|iii|iv|vi|vii|viii|ix|xi|xii|xiii|cod|gta|dx)\b/gi;
const SMALL = /\s(Of|The|And|In|At|On|To|A|An|For|Vs)\b/g;
const titleCase = (t: string) =>
  t.toLowerCase().replace(/(^|\s)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase()).replace(SMALL, (w) => w.toLowerCase()).replace(ROMAN, (w) => w.toUpperCase());

/** Jeitos possíveis de o artigo se chamar: "Animal Crossing: New Horizons", "Celeste (video game)"... */
function wikiVariants(t0: string): string[] {
  const bases = new Set([t0]);
  if (t0 === t0.toUpperCase() || t0 === t0.toLowerCase()) bases.add(titleCase(t0));
  [...bases].forEach((b) => bases.add(b.replace(/\s+(1|I)$/, '')));
  [...bases].forEach((b) => bases.add(b.replace(EDITION, '').trim()));
  [...bases].forEach((b) => /pokemon/i.test(b) && bases.add(b.replace(/pokemon/i, 'Pokémon')));
  [...bases].forEach((b) => / and /i.test(b) && bases.add(b.replace(/ and /i, ' & ')));
  [...bases].forEach((b) => / vs /i.test(b) && bases.add(b.replace(/ vs /i, ' vs. ')));
  [...bases].forEach((b) => /\bLinks\b/.test(b) && bases.add(b.replace(/\bLinks\b/, "Link's")));
  const out = new Set<string>();
  for (const b of bases) {
    if (!b) continue;
    out.add(b);
    out.add(b + ' (video game)');
    const w = b.split(' ');
    for (let i = 1; i < w.length; i++) out.add(w.slice(0, i).join(' ') + ': ' + w.slice(i).join(' '));
  }
  return [...out].slice(0, 24);
}

interface WikiPage {
  title: string;
  description?: string;
  thumbnail?: { source: string };
}
// "2017 video game", "2017 puzzle-solving horror game"... mas não franquia, série ou lista
const IS_GAME = /\bgame\b|video ?game|compilation|remaster|remake|expansion pack/i;
const NOT_GAME = /franchise|series|media|list/i;
const pageYear = (p: WikiPage) => Number((/\b(19|20)\d{2}\b/.exec(p.description || '') || [])[0] || 0);
const isGamePage = (p: WikiPage) => !!p.thumbnail && IS_GAME.test(p.description || '') && !NOT_GAME.test(p.description || '') && !/^list of/i.test(p.title);

/** Pergunta uma lista de títulos de uma vez; devolve, pra cada título pedido, os artigos de jogo achados. */
async function askWiki(names: string[]): Promise<Map<string, WikiPage[]>> {
  const url =
    'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1' +
    '&prop=pageimages|description&piprop=thumbnail&pithumbsize=500&pilicense=any&titles=' +
    encodeURIComponent(names.join('|'));
  const r = await fetch(url, { headers: { 'Api-User-Agent': 'Arcadia/2 (catalogo pessoal)' } });
  const txt = await r.text();
  if (!r.ok || !txt.startsWith('{')) throw new Error('bloqueado');
  const j = JSON.parse(txt);
  // de volta ao nome pedido: vários pedidos podem cair no mesmo artigo
  // ("Pokémon Scarlet" e "Pokémon Violet" -> "Pokémon Scarlet and Violet")
  const from: Record<string, string[]> = {};
  const add = (to: string, list: string[]) => (from[to] = (from[to] || []).concat(list));
  (j.query?.normalized || []).forEach((n: { from: string; to: string }) => add(n.to, [n.from]));
  (j.query?.redirects || []).forEach((n: { from: string; to: string }) => add(n.to, from[n.from] || [n.from]));
  const out = new Map<string, WikiPage[]>();
  for (const p of Object.values<WikiPage>(j.query?.pages || {})) {
    if (!isGamePage(p)) continue;
    [p.title, ...(from[p.title] || [])].forEach((asked) => out.set(asked, [...(out.get(asked) || []), p]));
  }
  return out;
}

async function runWiki(): Promise<void> {
  wikiTimer = undefined;
  if (wikiBusy || !wikiPending.size) return;
  if (Date.now() < wikiBlockedUntil) {
    wikiTimer = setTimeout(runWiki, wikiBlockedUntil - Date.now());
    return;
  }
  wikiBusy = true;
  // monta um pedido com até 50 nomes (cada título leva suas variações)
  const ask = new Map<string, string>(); // nome pedido -> chave
  const keys: string[] = [];
  for (const [k, { t }] of wikiPending) {
    const v = wikiVariants(t);
    if (ask.size + v.length > 50 && keys.length) break;
    v.forEach((x) => !ask.has(x) && ask.set(x, k));
    keys.push(k);
  }
  let ok = false;
  try {
    const got = await askWiki([...ask.keys()]);
    // por chave, os artigos achados (a ordem das variações: a mais parecida com o nome vem antes)
    const cands: Record<string, WikiPage[]> = {};
    for (const [name, k] of ask) {
      const pages = got.get(name);
      if (pages) cands[k] = [...(cands[k] || []), ...pages];
    }
    const found: Record<string, string> = {};
    const upgrade: { k: string; title: string; year: number; from: string }[] = [];
    for (const k of keys) {
      const list = cands[k];
      if (!list?.length) continue;
      const { year } = wikiPending.get(k)!;
      const pick = (year && list.find((p) => pageYear(p) >= year)) || list[0];
      found[k] = pick.thumbnail!.source;
      // console novo e o artigo é de um jogo mais velho: procura o remake ("... (2019 video game)")
      if (year && pageYear(pick) && pageYear(pick) < year) upgrade.push({ k, title: pick.title.replace(/\s*\([^)]*\)$/, ''), year, from: pick.title });
    }
    // remakes: "Título (AAAA video game)" pra cada ano desde o lançamento do console
    const thisYear = new Date().getFullYear();
    const upgraded = new Set<string>();
    for (let i = 0; i < upgrade.length; ) {
      const names = new Map<string, string>();
      const origPage: Record<string, string> = {};
      for (; i < upgrade.length && names.size < 40; i++) {
        origPage[upgrade[i].k] = upgrade[i].from;
        for (let y = upgrade[i].year; y <= thisYear; y++) names.set(upgrade[i].title + ' (' + y + ' video game)', upgrade[i].k);
      }
      await new Promise((res) => setTimeout(res, 800));
      const more = await askWiki([...names.keys()]);
      for (const [name, k] of names) {
        // "Super Mario RPG (2023 video game)" só redireciona pro artigo de 1996: não é remake com capa própria
        const pages = more.get(name)?.filter((p) => p.title !== origPage[k]);
        if (pages?.[0]) {
          found[k] = pages[0].thumbnail!.source;
          upgraded.add(k);
        }
      }
    }
    // "Metroid Prime Remastered" no Switch e só existe o artigo de 2002: a capa seria a do GameCube.
    // Melhor ficar sem capa (o card mostra o título) do que mostrar a do jogo antigo.
    upgrade.forEach(({ k }) => {
      if (!upgraded.has(k) && REMASTER.test(wikiPending.get(k)!.t)) delete found[k];
    });
    const mem = wm();
    const now = Date.now();
    keys.forEach((k) => {
      mem[k] = { u: found[k] || '', t: now };
      wikiPending.delete(k);
    });
    storage.set(WIKI_KEY, mem);
    ok = true;
    if (Object.keys(found).length) notify();
  } catch {
    // bloqueado ou sem rede: tenta de novo daqui a 10 minutos, sem marcar nada como "sem capa"
    wikiBlockedUntil = Date.now() + 10 * 60e3;
  }
  wikiBusy = false;
  if (wikiPending.size) wikiTimer = setTimeout(runWiki, ok ? 1500 : wikiBlockedUntil - Date.now());
}

/* As capas originais são PNGs grandes (centenas de KB cada). Passamos pelo wsrv.nl,
   um redimensionador público e gratuito, que devolve WebP do tamanho certo (~10–20 KB).
   Se ele falhar, fica o cartão colorido: cair no PNG original fazia o navegador
   decodificar centenas de imagens enormes e travava a página. */
const IMG_PROXY = 'https://wsrv.nl/?url=';
const sized = (raw: string, w: number, extra = '') => IMG_PROXY + encodeURIComponent(raw) + '&w=' + w + '&output=webp&q=72' + extra;

/** URLs a tentar, em ordem. w = largura em px; blur = imagem minúscula pra fundo desfocado. */
export function coverUrls(g: Game, w = 320, blur = false): string[] {
  const fromWiki = (): string[] => {
    // Switch e Switch 2: primeiro a capa oficial da eShop; a Wikipédia só se a eShop não tiver
    const e = eshopCover(g);
    if (e) return blur ? [sized(e, 64, '&blur=2')] : [sized(e, w)];
    if (e === undefined) return []; // ainda perguntando à eShop
    const u = wikiCover(g);
    // miniatura da Wikipédia já é pequena: se o redimensionador falhar, dá pra usar ela direto
    return u ? (blur ? [sized(u, 64, '&blur=2')] : [sized(u, w), u]) : [];
  };
  if (!g.sys) return fromWiki();
  const repo = 'https://raw.githubusercontent.com/libretro-thumbnails/' + repoName(g.sys) + '/master/Named_Boxarts/';
  const raw = (n: string) => repo + encodeURIComponent(n.replace(/[&*/:`<>?\\|"]/g, '_')) + '.png';
  const px = (n: string) => (blur ? sized(raw(n), 64, '&blur=2') : sized(raw(n), w));
  const hit = findCover(g);
  if (hit) return [px(hit)]; // só o que existe de verdade no acervo
  if (hit === null) return fromWiki(); // o libretro não tem: tenta a Wikipédia
  // a lista ainda está chegando (esperar evita dezenas de tentativas que dão 404)
  if (COVER_IDX[g.sys] !== null) return [];
  // Lista indisponível: tenta só o nome exato e a versão americana (poucas tentativas, pra não encher a rede de 404).
  const clean = g.base.replace(TAGS_RE, '').trim();
  return [...[...new Set([g.base, clean + ' (USA)'])].map(px), ...fromWiki()];
}

/* De onde vêm as listas de nomes:
   1. covers/<sistema>.json, gerado no build (scripts/fetch-covers.mjs) e servido pelo próprio site.
      Sem limite de requisições e com cache do navegador.
   2. Reserva: API do GitHub, guardada no localStorage por 14 dias. Ela aceita só 60 chamadas
      por hora por IP — numa rede compartilhada estoura fácil, por isso não é mais o caminho principal. */
async function fetchStatic(sys: string): Promise<string[] | null> {
  try {
    const r = await fetch(import.meta.env.BASE_URL + 'covers/' + encodeURIComponent(repoName(sys)) + '.json');
    if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) return null;
    const names = await r.json();
    return Array.isArray(names) ? names : null;
  } catch {
    return null;
  }
}

async function fetchFromGitHub(sys: string): Promise<string[]> {
  const apiUrl = 'https://api.github.com/repos/libretro-thumbnails/' + repoName(sys) + '/git/trees/';
  const json = async (url: string) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error('GitHub ' + r.status);
    return r.json();
  };
  const root = await json(apiUrl + 'master');
  const bx = (root.tree as { path: string; sha: string }[]).find((e) => e.path === 'Named_Boxarts');
  if (!bx) return [];
  const sub = await json(apiUrl + bx.sha);
  return ((sub.tree || []) as { path: string }[]).map((e) => e.path).filter((p) => /\.png$/i.test(p));
}

async function loadNames(sys: string): Promise<string[]> {
  const fromSite = await fetchStatic(sys);
  if (fromSite) {
    storage.remove('arc-capas-v1:' + sys); // cópia antiga no localStorage não é mais necessária
    return fromSite;
  }
  const cached = storage.get<{ t: number; names: string } | null>('arc-capas-v1:' + sys, null);
  if (cached && Date.now() - cached.t < COVER_CACHE_DAYS * 864e5) return cached.names.split('\n');
  const names = await fetchFromGitHub(sys);
  storage.set('arc-capas-v1:' + sys, { t: Date.now(), names: names.join('\n') });
  return names;
}

/* Assinatura de uma lista (quantidade:soma dos tamanhos). O script do build grava a mesma conta
   em covers/manifest.json; é assim que o site percebe que uma lista mudou sem precisar baixá-la. */
const signature = (names: string[]) => names.length + ':' + names.reduce((n, x) => n + x.length, 0);

let notify: () => void = () => {};
const queue: string[] = [];
let running = 0;

/** Pede a lista de um sistema (uma vez só). Quando ela chega, as telas são avisadas pra redesenhar. */
function needList(sys: string): void {
  if (own(COVER_IDX, sys)) return;
  COVER_IDX[sys] = 'loading';
  queue.push(sys);
  pump();
}

function pump(): void {
  while (running < 4 && queue.length) {
    const sys = queue.shift()!;
    running++;
    loadNames(sys)
      .then((names) => {
        // a lista mudou desde a última visita? então as capas já casadas podem estar velhas
        const sig = signature(names);
        if (storage.get<string>('arc-capas-sig:' + sys, '') !== sig) {
          forgetMatches(sys);
          storage.set('arc-capas-sig:' + sys, sig);
        }
        COVER_IDX[sys] = { names };
      })
      .catch((e) => {
        console.warn('capas', sys, e);
        COVER_IDX[sys] = null;
      })
      .then(() => {
        running--;
        notify();
        pump();
      });
  }
}

/** Liga o aviso de "chegou capa nova" e confere se alguma lista mudou desde a última visita. */
export function initCovers(onChange: () => void): void {
  notify = onChange;
  // casamentos e capas de versões anteriores (antes das correções do "&" e das sequências): recalculados
  try {
    Object.keys(localStorage)
      .filter((k) => /^arc-match-v[12]:|^arc-eshop-v1$/.test(k))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* sem acesso ao localStorage */
  }
  fetch(import.meta.env.BASE_URL + 'covers/manifest.json')
    .then((r) => (r.ok && (r.headers.get('content-type') || '').includes('json') ? r.json() : null))
    .then((manifest: Record<string, string> | null) => {
      if (!manifest) return;
      let changed = false;
      for (const sys of Object.keys(manifest)) {
        const seen = storage.get<string>('arc-capas-sig:' + sys, '');
        if (!seen || seen === manifest[sys]) continue;
        // Lista nova no site: esquece o que estava casado e deixa resolver de novo com ela.
        forgetMatches(sys);
        storage.remove('arc-capas-sig:' + sys);
        if (COVER_IDX[sys] !== 'loading') delete COVER_IDX[sys];
        changed = true;
      }
      if (changed) notify();
    })
    .catch(() => {
      /* sem manifesto (ou sem rede): segue com o que já está guardado */
    });
}

/* Resolve em segundo plano a capa de todos os jogos, nos momentos em que o navegador está à toa.
   Depois disso tudo fica guardado e as próximas visitas não precisam de lista nenhuma. */
let warmRun = 0;
const whenIdle: (fn: (d?: IdleDeadline) => void) => void =
  typeof requestIdleCallback === 'function' ? (fn) => requestIdleCallback(fn, { timeout: 2000 }) : (fn) => setTimeout(fn, 60);

export function warmCovers(games: Game[]): void {
  const run = ++warmRun;
  let todo = games.filter((g) => g.sys && !own(matchMem(g.sys), g.base));
  if (!todo.length) return;
  const step = (deadline?: IdleDeadline): void => {
    if (run !== warmRun) return; // chegou um acervo mais novo: essa rodada não vale mais
    const until = performance.now() + 8;
    const waiting: Game[] = [];
    let i = 0;
    for (; i < todo.length; i++) {
      if (deadline ? deadline.timeRemaining() < 1 : performance.now() > until) break;
      // undefined = lista ainda chegando: tenta de novo depois (se a lista falhou, desiste desse jogo)
      if (findCover(todo[i]) === undefined && COVER_IDX[todo[i].sys!] !== null) waiting.push(todo[i]);
    }
    const rest = todo.slice(i);
    todo = waiting.concat(rest);
    if (!todo.length) return;
    // só sobrou jogo esperando lista? dá um tempo pra rede antes de olhar de novo
    if (rest.length) whenIdle(step);
    else setTimeout(() => whenIdle(step), 400);
  };
  whenIdle(step);
}
