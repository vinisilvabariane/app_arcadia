import { MessageSquare, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Poster, CARD_IMG_W } from '../components/Poster';
import { LoginCard, ReviewCard, Stars, WhoAmI } from '../components/Reviews';
import { PageHero, Segmented, SectionHead } from '../components/ui';
import { plural } from '../lib/format';
import { useTint } from '../lib/useTint';
import { useLibrary } from '../store/library';
import { isMine, useSocial } from '../store/social';
import { useUi } from '../store/ui';

type Filter = 'all' | 'mine' | 'done';
const PAGE = 30;

export function FeedPage() {
  useTint('#f5a524');
  const me = useSocial((s) => s.me);
  const reviews = useSocial((s) => s.reviews);
  const status = useSocial((s) => s.status);
  const error = useSocial((s) => s.error);
  const load = useSocial((s) => s.load);
  const [filter, setFilter] = useState<Filter>('all');
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => setShown(PAGE), [filter]);

  const list = useMemo(
    () => reviews.filter((r) => (filter === 'mine' ? isMine(r, me) : filter === 'done' ? r.zerou : true)),
    [reviews, filter, me],
  );
  const people = useMemo(() => new Set(reviews.map((r) => r.nick.toLowerCase())).size, [reviews]);

  return (
    <>
      <PageHero title="Feed" tag={reviews.length ? plural(reviews.length, 'avaliação', 'avaliações') : undefined}>
        O que a galera anda jogando. Abra um jogo e dê sua nota no detalhe dele.
        {people > 1 && ` ${people} pessoas avaliando.`}
      </PageHero>

      <section className="gutter mt-6 max-w-4xl space-y-6">
        {me ? <WhoAmI /> : <LoginCard />}

        <TopRated />

        <div>
          <SectionHead title="Últimas avaliações">
            <button
              onClick={() => load(true)}
              disabled={status === 'loading'}
              aria-label="Atualizar o feed"
              title="Atualizar"
              className="grid size-9 place-items-center rounded-lg text-muted ring-1 ring-line transition hover:bg-ink-3 hover:text-fg"
            >
              <RefreshCw size={16} strokeWidth={2.3} className={status === 'loading' ? 'animate-spin' : ''} />
            </button>
          </SectionHead>
          <div className="mb-4">
            <Segmented
              label="Mostrar"
              value={filter}
              onChange={setFilter}
              options={[['all', 'Todas'], ...(me ? ([['mine', 'Minhas']] as [Filter, string][]) : []), ['done', 'Zerados']]}
            />
          </div>

          {status === 'error' && !reviews.length && (
            <p className="rounded-lg bg-ink-2 px-4 py-3 text-sm text-muted ring-1 ring-line">Não deu pra carregar o feed: {error}</p>
          )}
          {status === 'loading' && !reviews.length && <p className="text-sm text-muted">Carregando…</p>}
          {status === 'ok' && !list.length && (
            <div className="py-10 text-center text-muted">
              <MessageSquare size={40} className="mx-auto opacity-50" />
              <p className="mt-3 text-sm">{filter === 'all' ? 'Ninguém avaliou nada ainda. Abra um jogo e seja o primeiro!' : 'Nada por aqui ainda.'}</p>
            </div>
          )}

          <div className="space-y-3">
            {list.slice(0, shown).map((r) => (
              <ReviewCard key={r.nick + r.jogo} r={r} withGame />
            ))}
          </div>
          {list.length > shown && (
            <button onClick={() => setShown((n) => n + PAGE)} className="mx-auto mt-5 block rounded-md px-4 py-2 text-sm font-bold text-muted ring-1 ring-line hover:text-fg">
              Mostrar mais
            </button>
          )}
        </div>
      </section>
    </>
  );
}

/** Os mais bem avaliados (só jogos com 2 notas ou mais, pra uma nota sozinha não dominar). */
function TopRated() {
  const reviews = useSocial((s) => s.reviews);
  const byKey = useLibrary((s) => s.byKey);
  const open = useUi((s) => s.openGame);
  const top = useMemo(() => {
    const m = new Map<string, { sum: number; n: number }>();
    reviews.forEach((r) => {
      const x = m.get(r.jogo) || { sum: 0, n: 0 };
      x.sum += r.nota;
      x.n++;
      m.set(r.jogo, x);
    });
    return [...m.entries()]
      .filter(([k, x]) => x.n >= 2 && byKey[k])
      .map(([k, x]) => ({ g: byKey[k], avg: x.sum / x.n, n: x.n }))
      .sort((a, b) => b.avg - a.avg || b.n - a.n)
      .slice(0, 8);
  }, [reviews, byKey]);

  if (!top.length) return null;
  return (
    <div>
      <SectionHead title="Mais bem avaliados" />
      <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
        {top.map(({ g, avg, n }) => (
          <button key={g.key} onClick={() => open(g.key)} className="w-28 shrink-0 text-left sm:w-32">
            <Poster game={g} w={CARD_IMG_W} />
            <div className="mt-1.5 line-clamp-2 text-[13px] leading-tight font-bold">{g.title}</div>
            <div className="mt-1 flex items-center gap-1 text-xs text-muted">
              <Stars n={avg} size={12} />
              <span>{n}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
