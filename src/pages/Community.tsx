import { RefreshCw, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { Post } from '../components/Post';
import { Segmented } from '../components/ui';
import { useTint } from '../lib/useTint';
import { isMine, useSocial } from '../store/social';

/* Comunidade: o que a galera avaliou, no formato de rede social. */

type Filter = 'all' | 'done';
const PAGE = 10;

export function CommunityPage() {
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

  const list = useMemo(() => (filter === 'done' ? reviews.filter((r) => r.zerou) : reviews), [reviews, filter]);

  // quem posta: você primeiro, depois quem postou mais recente
  const people = useMemo(() => {
    const seen = new Map<string, string>();
    if (me) seen.set(me.nick.toLowerCase(), me.nick);
    reviews.forEach((r) => {
      if (!seen.has(r.nick.toLowerCase())) seen.set(r.nick.toLowerCase(), r.nick);
    });
    return [...seen.values()];
  }, [reviews, me]);

  return (
    <div className="mx-auto max-w-[600px] pt-6 sm:px-4 sm:pt-10">
      <div className="mb-4 flex items-end justify-between gap-3 px-4 sm:px-0">
        <h1 className="display text-[clamp(40px,8vw,64px)]">Comunidade</h1>
        <button
          onClick={() => load(true)}
          disabled={status === 'loading'}
          aria-label="Atualizar"
          title="Atualizar"
          className="mb-2 grid size-10 shrink-0 place-items-center rounded-lg text-muted ring-1 ring-line transition hover:bg-ink-3 hover:text-fg"
        >
          <RefreshCw size={17} strokeWidth={2.3} className={status === 'loading' ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* quem está na comunidade, como os stories */}
      <div className="no-scrollbar mb-4 flex gap-4 overflow-x-auto px-4 pb-1 sm:px-0">
        {people.map((nick) => (
          <Link key={nick} to={'/perfil/' + encodeURIComponent(nick)} className="flex w-16 shrink-0 flex-col items-center gap-1.5">
            <span className="rounded-full bg-linear-to-tr from-amber-400 via-tag to-fuchsia-600 p-[3px]">
              <span className="block rounded-full bg-ink p-[2px]">
                <Avatar nick={nick} size={54} className="ring-0" />
              </span>
            </span>
            <span className="w-full truncate text-center text-xs">{isMine({ nick }, me) ? 'Você' : nick}</span>
          </Link>
        ))}
      </div>

      <div className="mb-4 px-4 sm:px-0">
        <Segmented
          label="Mostrar"
          value={filter}
          onChange={setFilter}
          options={[
            ['all', 'Tudo'],
            ['done', 'Zerados'],
          ]}
        />
      </div>

      {status === 'error' && !reviews.length && <p className="mx-4 rounded-lg bg-ink-2 px-4 py-3 text-sm text-muted ring-1 ring-line sm:mx-0">Não deu pra carregar: {error}</p>}
      {status === 'loading' && !reviews.length && <p className="px-4 text-sm text-muted sm:px-0">Carregando…</p>}
      {status === 'ok' && !list.length && (
        <div className="px-6 py-14 text-center text-muted">
          <Users size={44} className="mx-auto opacity-50" />
          <p className="mt-3 font-semibold text-fg">{filter === 'all' ? 'Nada por aqui ainda' : 'Ninguém zerou nada ainda'}</p>
          <p className="mt-1 text-sm">Abra um jogo e dê sua nota: ela aparece aqui pra galera curtir e comentar.</p>
        </div>
      )}

      <div className="space-y-4 sm:space-y-6">
        {list.slice(0, shown).map((r) => (
          <Post key={r.nick + r.jogo} r={r} />
        ))}
      </div>
      {list.length > shown && (
        <button onClick={() => setShown((n) => n + PAGE)} className="mx-auto mt-6 block rounded-md px-5 py-2.5 text-sm font-bold text-muted ring-1 ring-line hover:text-fg">
          Carregar mais
        </button>
      )}
    </div>
  );
}
