import { mockCall, mockPost } from '../data/mock';
import type { Account, ApiConsole, ApiFile, Review } from '../types';

/* Ponte com o Apps Script que lê as pastas do Drive.
   Dá pra trocar a URL (ou ligar os dados de exemplo) pelo .env.local — veja .env.example. */
const DEFAULT_API_URL =
  'https://script.google.com/macros/s/AKfycbwS_SaH2yreIzvdqHo41-R1UGR3KS4CH3c0DanwNQxeFdmpsCwLI7iZLhYE0a7E3QO3Lw/exec';

const API_URL: string = import.meta.env.VITE_API_URL || DEFAULT_API_URL;
export const USE_MOCK: boolean = import.meta.env.VITE_USE_MOCK === '1';

const TIMEOUT_MS = 120_000;

async function call<T>(fn: string, a?: string | boolean, b?: string | boolean): Promise<T> {
  if (USE_MOCK) return mockCall(fn, a) as Promise<T>;

  let url = API_URL + '?fn=' + encodeURIComponent(fn);
  if (a !== undefined) url += '&a=' + encodeURIComponent(a);
  if (b !== undefined) url += '&b=' + encodeURIComponent(b);

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    if (j && j.error) throw new Error(j.error);
    return j as T;
  } finally {
    clearTimeout(timer);
  }
}

/* Gravações vão por POST, com o corpo em texto puro: assim o navegador não faz a consulta
   prévia de CORS (que o Apps Script não responde) e a senha não aparece no endereço. */
async function post<T>(body: Record<string, unknown>): Promise<T> {
  if (USE_MOCK) return mockPost(body) as Promise<T>;
  let r: Response;
  try {
    r = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  } catch {
    throw new Error('Sem conexão com o servidor. Tente de novo.');
  }
  if (!r.ok) throw new Error('O servidor respondeu com erro ' + r.status + '.');
  const j = await r.json();
  if (j && j.error) throw new Error(j.error);
  return j as T;
}

export const api = {
  /** force = manda o Apps Script esquecer o cache e reler o Drive */
  consoles: (force = false) => call<ApiConsole[]>(force ? 'clearCache' : 'getConsoles', false),
  games: (consoleId: string) => call<ApiFile[]>('getGames', consoleId, false),
  feed: () => call<Review[]>('getFeed'),
  /** entra com o apelido; se ele não existe, cria a conta */
  login: (nick: string, pin: string) => post<Account & { novo: boolean }>({ fn: 'entrar', nick, pin }),
  rate: (token: string, r: Pick<Review, 'jogo' | 'titulo' | 'console' | 'nota' | 'zerou' | 'texto'>) => post<Review>({ fn: 'avaliar', token, ...r }),
  unrate: (token: string, jogo: string) => post<{ ok: true }>({ fn: 'apagarAvaliacao', token, jogo }),
};
