import { create } from 'zustand';
import { api } from '../lib/api';
import { storage } from '../lib/format';
import type { Account, Game, Review } from '../types';
import { useUi } from './ui';

/* Conta (apelido + senha numérica) e avaliações de todo mundo.
   As avaliações vêm da planilha pelo Apps Script; a conta fica salva neste navegador. */
const KEY = 'arc-conta-v1';

interface SocialState {
  me: Account | null;
  reviews: Review[];
  status: 'idle' | 'loading' | 'ok' | 'error';
  error: string;
  /** baixa as avaliações (uma vez por visita, ou de novo com force) */
  load: (force?: boolean) => Promise<void>;
  /** entra ou cria a conta; devolve a mensagem de erro, ou '' se deu certo */
  login: (nick: string, pin: string) => Promise<string>;
  logout: () => void;
  /** salva a avaliação de quem está logado; devolve a mensagem de erro, ou '' */
  rate: (g: Game, nota: number, texto: string, zerou: boolean) => Promise<string>;
  unrate: (g: Game) => Promise<string>;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const msg = (e: unknown) => {
  const m = e instanceof Error ? e.message : String(e);
  // Apps Script antigo (sem getFeed/doPost): avisa o que fazer em vez de "função inválida"
  return /função inválida|doPost|Unexpected token|JSON/i.test(m) ? 'O servidor ainda não tem o Feed: publique a versão nova do Apps Script.' : m;
};

export const useSocial = create<SocialState>((set, get) => {
  /** sessão inválida (o segredo do script mudou, por exemplo): sai pra pessoa entrar de novo */
  const fail = (e: unknown) => {
    const m = msg(e);
    if (/sessão expirou/i.test(m)) get().logout();
    return m;
  };

  return {
    me: storage.get<Account | null>(KEY, null),
    reviews: [],
    status: 'idle',
    error: '',

    async load(force = false) {
      if (get().status === 'loading' || (get().status === 'ok' && !force)) return;
      set({ status: 'loading', error: '' });
      try {
        set({ reviews: await api.feed(), status: 'ok' });
      } catch (e) {
        set({ status: 'error', error: msg(e) });
      }
    },

    async login(nick, pin) {
      try {
        const r = await api.login(nick.trim(), pin);
        const me = { nick: r.nick, token: r.token };
        storage.set(KEY, me);
        set({ me });
        useUi.getState().toast(r.novo ? 'Conta criada. Bem-vindo, ' + r.nick + '!' : 'Oi de novo, ' + r.nick + '!');
        return '';
      } catch (e) {
        return msg(e);
      }
    },

    logout() {
      storage.remove(KEY);
      set({ me: null });
    },

    async rate(g, nota, texto, zerou) {
      const me = get().me;
      if (!me) return 'Entre pra avaliar.';
      try {
        const r = await api.rate(me.token, { jogo: g.key, titulo: g.title, console: g.short, nota, zerou, texto: texto.trim() });
        set({ reviews: [r, ...get().reviews.filter((x) => !(x.jogo === g.key && same(x.nick, me.nick)))] });
        useUi.getState().toast('Avaliação salva');
        return '';
      } catch (e) {
        return fail(e);
      }
    },

    async unrate(g) {
      const me = get().me;
      if (!me) return 'Entre pra avaliar.';
      try {
        await api.unrate(me.token, g.key);
        set({ reviews: get().reviews.filter((x) => !(x.jogo === g.key && same(x.nick, me.nick))) });
        useUi.getState().toast('Avaliação apagada');
        return '';
      } catch (e) {
        return fail(e);
      }
    },
  };
});

export const isMine = (r: Review, me: Account | null) => !!me && same(r.nick, me.nick);
