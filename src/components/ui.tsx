import type { CSSProperties, ReactNode } from 'react';
import { useUi } from '../store/ui';
import type { SortKey } from '../types';

/* Peças pequenas reaproveitadas pelas páginas. */

const btnBase =
  'inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md px-4 text-sm font-bold whitespace-nowrap border-2 border-edge shadow-(--sh-1) transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-40 disabled:pointer-events-none';
/** botão principal (Baixar) */
export const btnPlay = btnBase + ' bg-fg text-ink hover:opacity-85';
/** botão "Jogar": na cor da página, pra não brigar com o Baixar */
export const btnGo = btnBase + ' bg-tag text-on-tag hover:brightness-110';
/** botão secundário */
export const btnSoft = btnBase + ' bg-ink text-fg hover:bg-ink-2';

/** variável CSS --c num style (o TypeScript não conhece variáveis soltas) */
export const cvar = (color: string, extra?: CSSProperties) => ({ '--c': color, ...extra }) as CSSProperties;

export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={'text-sm font-semibold text-tint-hi ' + className}>{children}</div>;
}

/** Cabeçalho de página: uma linha curta, o título e (opcional) a etiqueta amarela com a contagem. */
export function PageHero({ eyebrow, title, tag, children }: { eyebrow?: string; title: string; tag?: ReactNode; children?: ReactNode }) {
  return (
    <section className="gutter max-w-4xl animate-rise pt-10 pb-2 sm:pt-14">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h1 className="display mt-2 mb-4 text-[clamp(52px,9vw,124px)]">
        {title}
        {tag && <span className="sticker ml-4 -translate-y-[.8em] skew-x-[calc(var(--skew)*-1)] align-middle text-[clamp(13px,1.4vw,17px)]">{tag}</span>}
      </h1>
      {children && <p className="max-w-[60ch] text-base leading-relaxed text-muted [&_b]:font-semibold [&_b]:text-fg">{children}</p>}
    </section>
  );
}

export function SectionHead({ title, note, children }: { title?: string; note?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-2">
      {title && <h3 className="font-display text-xl font-bold sm:text-2xl">{title}</h3>}
      {note != null && <span className="font-mono text-xs text-muted">{note}</span>}
      {children && <div className="ml-auto">{children}</div>}
    </div>
  );
}

/** Grupo de botões "um ligado por vez" (ordenação). */
export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-md border-2 border-edge bg-ink p-0.5">
      {options.map(([v, text]) => (
        <button
          key={v}
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={'rounded-md px-3 py-1.5 text-[13px] font-semibold transition ' + (value === v ? 'bg-fg text-ink' : 'text-muted hover:text-fg')}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

const SORTS: [SortKey, string][] = [
  ['az', 'A–Z'],
  ['recent', 'Recentes'],
  ['size', 'Tamanho'],
];
export function SortTabs() {
  const sort = useUi((s) => s.sort);
  const setSort = useUi((s) => s.setSort);
  return <Segmented label="Ordenar" value={sort} onChange={setSort} options={SORTS} />;
}

export function EmptyBox({ children }: { children: ReactNode }) {
  return <div className="rounded-md border-2 border-dashed border-edge/40 px-6 py-12 text-center text-muted [&_b]:text-fg">{children}</div>;
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="rounded-sm border border-edge/30 px-2 py-0.5 text-xs font-semibold text-fg">{children}</span>;
}

export function PtFlag({ className = '' }: { className?: string }) {
  return <span className={'rounded bg-emerald-500 px-1.5 py-0.5 text-[10px] leading-none font-bold tracking-wide text-black ' + className}>PT-BR</span>;
}
