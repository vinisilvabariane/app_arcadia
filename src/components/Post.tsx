import { Gamepad2, Heart, MessageCircle, MoreHorizontal, Play, Send, Trophy } from 'lucide-react';
import { memo, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { playCore, playPath } from '../lib/play';
import { useLibrary } from '../store/library';
import { isMine, postId, useSocial } from '../store/social';
import { useUi } from '../store/ui';
import type { Comment, Review } from '../types';
import { Avatar } from './Avatar';
import { Poster, useBlurBg } from './Poster';
import { ago, Stars } from './Reviews';

/* Um post da comunidade, no formato de rede social: quem, a capa grande, curtir e comentar. */

const profilePath = (nick: string) => '/perfil/' + encodeURIComponent(nick);
const EMPTY: never[] = [];

export const Post = memo(function Post({ r }: { r: Review }) {
  const g = useLibrary((s) => s.byKey[r.jogo]);
  const bg = useBlurBg(g);
  const me = useSocial((s) => s.me);
  const post = postId(r);
  const likes = useSocial((s) => s.likes[post] || EMPTY);
  const comments = useSocial((s) => s.comments[post] || EMPTY);
  const toggleLike = useSocial((s) => s.toggleLike);
  const open = useUi((s) => s.openGame);
  const liked = likes.some((n) => isMine({ nick: n }, me));
  const mine = isMine(r, me);
  const [burst, setBurst] = useState(0);
  const [pop, setPop] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const like = () => {
    toggleLike(post);
    setPop((n) => n + 1);
  };
  // toque duplo na imagem: curte (nunca descurte) e mostra o coração grande
  const doubleTap = () => {
    if (!liked) toggleLike(post);
    setBurst((n) => n + 1);
  };

  return (
    <article className="overflow-hidden border-y-2 border-edge bg-ink-2 sm:rounded-lg sm:border-2">
      {/* cabeçalho */}
      <header className="flex items-center gap-3 px-3 py-2.5">
        <Link to={profilePath(r.nick)}>
          <Avatar nick={r.nick} size={36} />
        </Link>
        <div className="min-w-0 flex-1 leading-tight">
          <Link to={profilePath(r.nick)} className="text-sm font-bold hover:underline">
            {r.nick}
          </Link>
          <div className="truncate text-xs text-muted">
            {r.zerou ? 'zerou e avaliou' : 'avaliou'} · {ago(r.t)}
          </div>
        </div>
        <span className="rounded px-1.5 py-0.5 font-mono text-[11px] font-bold text-white" style={{ background: g?.color || '#555' }}>
          {r.console}
        </span>
        {mine && g && <PostMenu onEdit={() => open(g.key)} />}
      </header>

      {/* imagem: fundo borrado da capa, capa no meio */}
      <div className="relative aspect-square cursor-pointer overflow-hidden select-none" onDoubleClick={doubleTap}>
        <div aria-hidden className="absolute inset-0 scale-110 bg-cover bg-center blur-xl" style={bg ? { backgroundImage: `url('${bg}')` } : { background: g?.color || 'var(--color-ink-3)' }} />
        <div aria-hidden className="absolute inset-0 bg-black/25" />
        <div className="absolute inset-0 grid place-items-center p-[10%]">
          {g ? (
            <div className="w-[58%] max-w-[260px] shadow-(--sh-4)">
              <Poster game={g} />
            </div>
          ) : (
            <div className="display px-6 text-center text-3xl text-white">{r.titulo}</div>
          )}
        </div>
        <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 backdrop-blur">
          <Stars n={r.nota} size={14} />
        </div>
        {r.zerou && (
          <div className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-extrabold text-black uppercase">
            <Trophy size={12} strokeWidth={2.8} />
            Zerou
          </div>
        )}
        {burst > 0 && (
          <Heart key={burst} aria-hidden size={110} className="pointer-events-none absolute top-1/2 left-1/2 -mt-[55px] -ml-[55px] animate-heart fill-white text-white drop-shadow-[0_4px_20px_rgba(0,0,0,.5)]" />
        )}
      </div>

      {/* ações */}
      <div className="flex items-center gap-1 px-1.5 pt-1.5">
        <button onClick={like} aria-pressed={liked} aria-label={liked ? 'Descurtir' : 'Curtir'} className="grid size-11 place-items-center rounded-full transition hover:bg-ink-3">
          <Heart key={pop} size={25} strokeWidth={2.1} className={(liked ? 'fill-heart text-heart ' : '') + (pop ? 'animate-pop' : '')} />
        </button>
        <button onClick={() => input.current?.focus()} aria-label="Comentar" className="grid size-11 place-items-center rounded-full transition hover:bg-ink-3">
          <MessageCircle size={24} strokeWidth={2.1} className="-scale-x-100" />
        </button>
        {g && (
          <div className="ml-auto flex items-center">
            {playCore(g) && (
              <Link to={playPath(g)} aria-label={'Jogar ' + g.title} className="grid size-11 place-items-center rounded-full transition hover:bg-ink-3">
                <Play size={23} strokeWidth={2.1} />
              </Link>
            )}
            <button onClick={() => open(g.key)} aria-label={'Ver ' + g.title} className="grid size-11 place-items-center rounded-full transition hover:bg-ink-3">
              <Gamepad2 size={24} strokeWidth={2.1} />
            </button>
          </div>
        )}
      </div>

      <div className="space-y-1.5 px-3.5 pb-3">
        <LikesLine likes={likes} />
        {/* legenda */}
        <div className="text-sm leading-snug">
          <button onClick={() => g && open(g.key)} disabled={!g} className="font-display text-base font-bold enabled:hover:underline">
            {r.titulo}
          </button>
          {r.texto && (
            <p className="mt-0.5 break-words whitespace-pre-line">
              <Link to={profilePath(r.nick)} className="mr-1.5 font-bold">
                {r.nick}
              </Link>
              {r.texto}
            </p>
          )}
        </div>
        <Comments list={comments} postOwner={r.nick} />
        <CommentBox post={post} inputRef={input} />
      </div>
    </article>
  );
});

function LikesLine({ likes }: { likes: string[] }) {
  const me = useSocial((s) => s.me);
  if (!likes.length) return <div className="text-sm text-muted">Seja o primeiro a curtir</div>;
  const other = likes.find((n) => !isMine({ nick: n }, me)) || likes[0];
  const rest = likes.length - 1;
  return (
    <div className="text-sm">
      Curtido por{' '}
      <Link to={profilePath(other)} className="font-bold">
        {isMine({ nick: other }, me) ? 'você' : other}
      </Link>
      {rest > 0 && (
        <>
          {' '}
          e <b>{rest === 1 ? 'mais 1 pessoa' : 'mais ' + rest + ' pessoas'}</b>
        </>
      )}
    </div>
  );
}

function Comments({ list, postOwner }: { list: Comment[]; postOwner: string }) {
  const me = useSocial((s) => s.me);
  const uncomment = useSocial((s) => s.uncomment);
  const [all, setAll] = useState(false);
  const shown = all ? list : list.slice(-2);
  return (
    <>
      {list.length > 2 && !all && (
        <button onClick={() => setAll(true)} className="text-sm text-muted hover:text-fg">
          Ver todos os {list.length} comentários
        </button>
      )}
      {shown.map((c) => (
        <div key={c.id} className="group/c flex items-baseline gap-2 text-sm leading-snug">
          <p className="min-w-0 flex-1 break-words">
            <Link to={profilePath(c.nick)} className="mr-1.5 font-bold">
              {c.nick}
            </Link>
            {c.texto}
            <span className="ml-2 text-xs text-muted">{ago(c.t)}</span>
          </p>
          {(isMine(c, me) || isMine({ nick: postOwner }, me)) && (
            <button
              onClick={() => confirm('Apagar este comentário?') && uncomment(c)}
              className="shrink-0 text-xs font-semibold text-muted opacity-0 transition group-hover/c:opacity-100 hover:text-tag focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
            >
              apagar
            </button>
          )}
        </div>
      ))}
    </>
  );
}

function CommentBox({ post, inputRef }: { post: string; inputRef: React.RefObject<HTMLInputElement | null> }) {
  const comment = useSocial((s) => s.comment);
  const me = useSocial((s) => s.me);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    const m = await comment(post, text);
    setBusy(false);
    setErr(m);
    if (!m) setText('');
  };

  return (
    <form onSubmit={send} className="flex items-center gap-2 border-t border-line pt-2.5">
      {me && <Avatar nick={me.nick} size={26} />}
      <input
        ref={inputRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={500}
        placeholder="Adicione um comentário…"
        aria-label="Comentário"
        className="min-w-0 flex-1 bg-transparent py-1 text-sm outline-none placeholder:text-muted"
      />
      {text.trim() && (
        <button disabled={busy} aria-label="Publicar comentário" className="flex items-center gap-1 text-sm font-bold text-tint-hi disabled:opacity-50">
          <Send size={15} strokeWidth={2.4} />
          {busy ? '…' : 'Publicar'}
        </button>
      )}
      {err && <span className="text-xs font-semibold text-tag">{err}</span>}
    </form>
  );
}

/** Menu "…" do próprio post: editar (abre o jogo, onde fica a avaliação). */
function PostMenu({ onEdit }: { onEdit: () => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen((v) => !v)} aria-label="Opções do post" className="grid size-9 place-items-center rounded-full text-muted hover:bg-ink-3 hover:text-fg">
        <MoreHorizontal size={20} />
      </button>
      {open && (
        <div className="absolute top-10 right-0 z-20 w-48 animate-rise rounded-lg border-2 border-edge bg-ink p-1.5 shadow-(--sh-3)">
          <button
            onClick={() => {
              setOpen(false);
              onEdit();
            }}
            className="w-full rounded-md px-3 py-2 text-left text-sm font-semibold hover:bg-ink-2"
          >
            Editar ou apagar
          </button>
        </div>
      )}
    </div>
  );
}
