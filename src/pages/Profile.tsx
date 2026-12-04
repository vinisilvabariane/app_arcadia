import { Grid3x3, Rows3, Trophy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { Post } from '../components/Post';
import { Poster } from '../components/Poster';
import { Stars } from '../components/Reviews';
import { useTint } from '../lib/useTint';
import { useLibrary } from '../store/library';
import { isMine, postId, useSocial } from '../store/social';
import { useUi } from '../store/ui';

/* Perfil de uma pessoa: números, grade de capas e os posts dela. */

export function ProfilePage() {
  useTint('#f5a524');
  const { nick = '' } = useParams();
  const me = useSocial((s) => s.me);
  const allReviews = useSocial((s) => s.reviews);
  const likes = useSocial((s) => s.likes);
  const status = useSocial((s) => s.status);
  const load = useSocial((s) => s.load);
  const byKey = useLibrary((s) => s.byKey);
  const open = useUi((s) => s.openGame);
  const [view, setView] = useState<'grid' | 'posts'>('grid');

  useEffect(() => {
    load();
  }, [load]);

  const reviews = useMemo(() => allReviews.filter((r) => r.nick.toLowerCase() === nick.toLowerCase()), [allReviews, nick]);
  const name = reviews[0]?.nick || (isMine({ nick }, me) ? me!.nick : nick);
  const done = reviews.filter((r) => r.zerou).length;
  const got = reviews.reduce((n, r) => n + (likes[postId(r)]?.length || 0), 0);
  const avg = reviews.length ? reviews.reduce((n, r) => n + r.nota, 0) / reviews.length : 0;

  const stat = (n: number, label: string) => (
    <div className="text-center">
      <div className="text-lg leading-tight font-extrabold">{n}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
  const tab = (on: boolean) => 'flex flex-1 items-center justify-center gap-2 border-t-2 py-3 text-xs font-bold tracking-wide uppercase transition ' + (on ? 'border-fg text-fg' : 'border-transparent text-muted hover:text-fg');

  return (
    <div className="mx-auto max-w-[600px] pt-8 sm:px-4 sm:pt-12">
      <header className="flex items-center gap-5 px-4 sm:gap-8 sm:px-0">
        <span className="rounded-full bg-linear-to-tr from-amber-400 via-tag to-fuchsia-600 p-[3px]">
          <span className="block rounded-full bg-ink p-[3px]">
            <Avatar nick={name} size={84} className="ring-0" />
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="display truncate text-[clamp(28px,7vw,44px)]">{name}</h1>
          <div className="mt-2 flex gap-5 sm:gap-8">
            {stat(reviews.length, reviews.length === 1 ? 'avaliação' : 'avaliações')}
            {stat(done, done === 1 ? 'zerado' : 'zerados')}
            {stat(got, got === 1 ? 'curtida' : 'curtidas')}
          </div>
        </div>
      </header>
      {reviews.length > 0 && (
        <div className="mt-4 flex items-center gap-2 px-4 text-sm text-muted sm:px-0">
          Nota média <Stars n={avg} size={14} /> <b className="text-fg">{avg.toFixed(1).replace('.', ',')}</b>
        </div>
      )}

      <div className="mt-6 flex border-b border-line">
        <button className={tab(view === 'grid')} onClick={() => setView('grid')} aria-pressed={view === 'grid'}>
          <Grid3x3 size={15} strokeWidth={2.4} /> Grade
        </button>
        <button className={tab(view === 'posts')} onClick={() => setView('posts')} aria-pressed={view === 'posts'}>
          <Rows3 size={15} strokeWidth={2.4} /> Posts
        </button>
      </div>

      {status === 'loading' && !reviews.length && <p className="px-4 py-6 text-sm text-muted">Carregando…</p>}
      {status === 'ok' && !reviews.length && (
        <p className="px-6 py-14 text-center text-sm text-muted">{isMine({ nick }, me) ? 'Você ainda não avaliou nenhum jogo. Abra um e dê sua nota!' : name + ' ainda não avaliou nenhum jogo.'}</p>
      )}

      {view === 'grid' ? (
        <div className="mt-0.5 grid grid-cols-3 gap-0.5">
          {reviews.map((r) => {
            const g = byKey[r.jogo];
            return (
              <button key={r.jogo} onClick={() => g && open(g.key)} disabled={!g} aria-label={r.titulo} className="group relative">
                {g ? <Poster game={g} className="border-0" /> : <div className="grid aspect-[3/4] place-items-center bg-ink-3 p-2 text-center text-xs font-bold">{r.titulo}</div>}
                <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-linear-to-t from-black/80 to-transparent px-1.5 pt-6 pb-1.5">
                  <Stars n={r.nota} size={11} />
                  {r.zerou && <Trophy size={13} strokeWidth={2.6} className="text-amber-400" aria-label="zerou" />}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-4 space-y-4 sm:space-y-6">
          {reviews.map((r) => (
            <Post key={r.jogo} r={r} />
          ))}
        </div>
      )}
    </div>
  );
}
