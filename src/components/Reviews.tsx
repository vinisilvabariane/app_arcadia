import { LogOut, Star, Trophy } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { USE_MOCK } from '../lib/api';
import { useLibrary } from '../store/library';
import { isMine, useSocial } from '../store/social';
import { useUi } from '../store/ui';
import type { Game, Review } from '../types';
import { Poster, THUMB_IMG_W } from './Poster';
import { Rail } from './Rail';
import { btnGo, btnSoft } from './ui';

/* Avaliações: estrelas, card do feed, login e o bloco que vai no detalhe do jogo. */

const MIN = 60e3;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
/** "agora", "há 5 min", "há 3 h", "ontem", "há 4 dias", "12/03/2025" */
export function ago(t: number): string {
  const d = Date.now() - t;
  if (d < MIN) return 'agora';
  if (d < HOUR) return 'há ' + Math.floor(d / MIN) + ' min';
  if (d < DAY) return 'há ' + Math.floor(d / HOUR) + ' h';
  if (d < 2 * DAY) return 'ontem';
  if (d < 30 * DAY) return 'há ' + Math.floor(d / DAY) + ' dias';
  return new Date(t).toLocaleDateString('pt-BR');
}

/** Estrelas só pra mostrar (aceita meia, pra média). */
export function Stars({ n, size = 15 }: { n: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={n.toFixed(1).replace('.', ',') + ' de 5 estrelas'} role="img">
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, n - i + 1));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star size={size} strokeWidth={2} className="absolute inset-0 text-muted/50" />
            {fill > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: fill * size }}>
                <Star size={size} strokeWidth={2} className="fill-amber-400 text-amber-500" />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

/** Estrelas clicáveis (1 a 5). */
function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  const labels = ['', 'Ruim', 'Fraco', 'Bom', 'Muito bom', 'Obra-prima'];
  return (
    <div className="flex items-center gap-3">
      <div role="radiogroup" aria-label="Nota" className="flex" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === i}
            aria-label={i + (i === 1 ? ' estrela' : ' estrelas')}
            onMouseEnter={() => setHover(i)}
            onClick={() => onChange(i)}
            className="grid size-10 place-items-center transition active:scale-90"
          >
            <Star size={28} strokeWidth={2} className={i <= shown ? 'fill-amber-400 text-amber-500' : 'text-muted/60'} />
          </button>
        ))}
      </div>
      <span className="text-sm font-semibold text-muted">{labels[shown]}</span>
    </div>
  );
}

const input =
  'h-11 w-full rounded-md border-2 border-edge bg-ink px-3 text-sm outline-none transition placeholder:text-muted focus:bg-ink-2';

/** Entrar ou criar conta: apelido + senha de números. */
export function LoginCard({ compact }: { compact?: boolean }) {
  const login = useSocial((s) => s.login);
  const [nick, setNick] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr(await login(nick, pin));
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className={'rounded-lg border-2 border-edge bg-ink-2 shadow-(--sh-2) ' + (compact ? 'p-4' : 'p-5 sm:p-6')}>
      <h3 className="font-display text-xl font-bold">Entrar</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Primeira vez? Escolha um apelido e uma senha de 4 a 8 números: a conta é criada na hora.
        {USE_MOCK && ' (Dados de exemplo: senha 1234.)'}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_10rem_auto]">
        <input className={input} value={nick} onChange={(e) => setNick(e.target.value)} placeholder="Apelido" aria-label="Apelido" maxLength={20} autoComplete="username" required />
        <input
          className={input + ' font-mono tracking-[.3em]'}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
          placeholder="Senha"
          aria-label="Senha de 4 a 8 números"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          minLength={4}
          required
        />
        <button className={btnGo} disabled={busy || nick.trim().length < 2 || pin.length < 4}>
          {busy ? 'Entrando…' : 'Entrar'}
        </button>
      </div>
      {err && <p role="alert" className="mt-3 text-sm font-semibold text-tag">{err}</p>}
    </form>
  );
}

/** Linha "Você é Fulano · Sair". */
export function WhoAmI() {
  const me = useSocial((s) => s.me);
  const logout = useSocial((s) => s.logout);
  if (!me) return null;
  return (
    <div className="flex items-center gap-2 text-sm text-muted">
      <span className="grid size-8 place-items-center rounded-full bg-tag font-bold text-on-tag uppercase">{me.nick.charAt(0)}</span>
      <span>
        Você é <b className="text-fg">{me.nick}</b>
      </span>
      <button onClick={logout} className="ml-1 inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold transition hover:bg-ink-3 hover:text-fg">
        <LogOut size={14} strokeWidth={2.4} />
        Sair
      </button>
    </div>
  );
}

/** Uma avaliação no feed. Com `withGame`, mostra a capa e o nome do jogo. */
export function ReviewCard({ r, withGame }: { r: Review; withGame?: boolean }) {
  const g = useLibrary((s) => s.byKey[r.jogo]);
  const open = useUi((s) => s.openGame);
  const me = useSocial((s) => s.me);
  return (
    <article className="flex gap-4 rounded-lg border-2 border-edge bg-ink-2 p-3 sm:p-4">
      {withGame && (
        <button onClick={() => g && open(g.key)} disabled={!g} aria-label={'Ver ' + r.titulo} className="w-16 shrink-0 sm:w-20">
          {g ? <Poster game={g} w={THUMB_IMG_W} /> : <div className="aspect-[3/4] border-(length:--bw) border-edge bg-ink-3" />}
        </button>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <b className={isMine(r, me) ? 'text-tint-hi' : ''}>{r.nick}</b>
          <Stars n={r.nota} />
          {r.zerou && (
            <span className="inline-flex items-center gap-1 rounded bg-amber-400/15 px-1.5 py-0.5 text-[11px] font-bold text-amber-600 uppercase">
              <Trophy size={11} strokeWidth={2.6} />
              Zerou
            </span>
          )}
          <span className="ml-auto text-xs text-muted">{ago(r.t)}</span>
        </div>
        {withGame && (
          <button onClick={() => g && open(g.key)} disabled={!g} className="mt-1 block max-w-full truncate text-left font-display text-lg leading-tight font-bold enabled:hover:underline">
            {r.titulo}
            <span className="ml-2 font-mono text-xs font-normal text-muted">{r.console}</span>
          </button>
        )}
        {r.texto && <p className="mt-1.5 text-sm leading-relaxed break-words whitespace-pre-line">{r.texto}</p>}
      </div>
    </article>
  );
}

/** Fileira "Da galera" na home: avaliações da última semana. Sem nada novo, não aparece. */
export function FriendsRail() {
  const reviews = useSocial((s) => s.reviews);
  const load = useSocial((s) => s.load);
  const byKey = useLibrary((s) => s.byKey);
  const open = useUi((s) => s.openGame);
  useEffect(() => {
    load();
  }, [load]);

  const recent = reviews.filter((r) => Date.now() - r.t < 7 * DAY && byKey[r.jogo]).slice(0, 10);
  if (!recent.length) return null;
  return (
    <Rail title="Da galera" more="/feed" moreLabel="Ver o feed">
      {recent.map((r) => {
        const g = byKey[r.jogo];
        return (
          <button
            key={r.nick + r.jogo}
            onClick={() => open(g.key)}
            className="flex w-72 shrink-0 snap-start gap-3 rounded-lg border-2 border-edge bg-ink-2 p-3 text-left transition hover:bg-ink-3"
          >
            <div className="w-16 shrink-0">
              <Poster game={g} w={THUMB_IMG_W} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[13px]">
                <b className="truncate">{r.nick}</b>
                {r.zerou && <Trophy size={13} strokeWidth={2.6} className="shrink-0 text-amber-500" aria-label="zerou" />}
                <span className="ml-auto shrink-0 text-[11px] text-muted">{ago(r.t)}</span>
              </div>
              <div className="mt-0.5 truncate text-sm font-bold">{g.title}</div>
              <Stars n={r.nota} size={13} />
              {r.texto && <p className="mt-1 line-clamp-2 text-xs leading-snug text-muted">{r.texto}</p>}
            </div>
          </button>
        );
      })}
    </Rail>
  );
}

/** Média e quantidade de avaliações de um jogo. */
export function useGameScore(key: string | undefined) {
  const reviews = useSocial((s) => s.reviews);
  const list = key ? reviews.filter((r) => r.jogo === key) : [];
  const avg = list.length ? list.reduce((a, r) => a + r.nota, 0) / list.length : 0;
  return { list, avg };
}

/** Bloco "Avaliações" no detalhe do jogo: média, formulário e o que a galera disse. */
export function GameReviews({ game: g }: { game: Game }) {
  const me = useSocial((s) => s.me);
  const status = useSocial((s) => s.status);
  const load = useSocial((s) => s.load);
  const rate = useSocial((s) => s.rate);
  const unrate = useSocial((s) => s.unrate);
  const close = useUi((s) => s.closeGame);
  const { list, avg } = useGameScore(g.key);
  const mine = list.find((r) => isMine(r, me));

  const [nota, setNota] = useState(0);
  const [texto, setTexto] = useState('');
  const [zerou, setZerou] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    load();
  }, [load]);

  // trocou de jogo ou a avaliação chegou: o formulário começa com o que você já tinha dado
  useEffect(() => {
    setNota(mine?.nota || 0);
    setTexto(mine?.texto || '');
    setZerou(!!mine?.zerou);
    setErr('');
    setEditing(false);
  }, [g.key, mine]);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!nota || busy) return;
    setBusy(true);
    const m = await rate(g, nota, texto, zerou);
    setErr(m);
    setBusy(false);
  };
  const remove = async () => {
    setBusy(true);
    setErr(await unrate(g));
    setBusy(false);
  };

  const others = list.filter((r) => r !== mine);
  const showForm = me && (!mine || editing);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <h4 className="font-display text-lg font-bold">Avaliações</h4>
        {list.length > 0 && (
          <span className="flex items-center gap-2 text-sm text-muted">
            <Stars n={avg} />
            <b className="text-fg">{avg.toFixed(1).replace('.', ',')}</b>
            de {list.length} {list.length === 1 ? 'pessoa' : 'pessoas'}
          </span>
        )}
      </div>

      {!me && (
        <p className="mb-3 rounded-lg bg-ink px-3 py-2.5 text-sm text-muted ring-1 ring-line">
          <Link to="/feed" onClick={close} className="font-semibold text-fg underline">
            Entre no Feed
          </Link>{' '}
          pra dar sua nota.
        </p>
      )}

      {me && mine && !editing && (
        <div className="mb-3 space-y-2">
          <ReviewCard r={mine} />
          <div className="flex gap-2">
            <button className={btnSoft + ' h-9 text-[13px]'} onClick={() => setEditing(true)}>
              Editar
            </button>
            <button className={btnSoft + ' h-9 text-[13px]'} onClick={remove} disabled={busy}>
              Apagar
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <form onSubmit={save} className="mb-4 space-y-3 rounded-lg border-2 border-edge bg-ink p-3 sm:p-4">
          <StarInput value={nota} onChange={setNota} />
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="O que achou? (opcional)"
            aria-label="Comentário"
            className="w-full resize-y rounded-md border-2 border-edge bg-ink-2 px-3 py-2 text-sm outline-none placeholder:text-muted focus:bg-ink-3"
          />
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={zerou} onChange={(e) => setZerou(e.target.checked)} className="size-4 accent-(--color-tag)" />
              Zerei
            </label>
            <span className="ml-auto font-mono text-[11px] text-muted">{texto.length}/500</span>
            {editing && (
              <button type="button" className={btnSoft + ' h-10'} onClick={() => setEditing(false)}>
                Cancelar
              </button>
            )}
            <button className={btnGo + ' h-10'} disabled={!nota || busy}>
              {busy ? 'Salvando…' : mine ? 'Salvar' : 'Avaliar'}
            </button>
          </div>
          {err && <p role="alert" className="text-sm font-semibold text-tag">{err}</p>}
        </form>
      )}

      {status === 'loading' && !list.length && <p className="text-sm text-muted">Carregando avaliações…</p>}
      {status === 'error' && <p className="text-sm text-muted">Não deu pra carregar as avaliações agora.</p>}
      {status === 'ok' && !list.length && <p className="text-sm text-muted">Ninguém avaliou ainda. Seja o primeiro!</p>}
      {others.length > 0 && (
        <div className="space-y-2">
          {others.map((r) => (
            <ReviewCard key={r.nick + r.jogo} r={r} />
          ))}
        </div>
      )}
    </div>
  );
}
