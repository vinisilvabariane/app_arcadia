import { Check, Palette } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { THEMES, type ThemeInfo } from '../data/themes';
import { useTheme } from '../store/theme';

/* Botão de paleta na barra de cima: abre a lista de temas, cada um com uma amostra. */
export function ThemePicker() {
  const theme = useTheme((s) => s.theme);
  const setTheme = useTheme((s) => s.setTheme);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // clique fora fecha
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  return (
    <div
      ref={box}
      className="relative shrink-0"
      onKeyDown={(e) => {
        // Esc fecha a lista sem subir de página (o Layout usa Esc pra voltar)
        if (e.key === 'Escape' && open) {
          e.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <button
        onClick={() => setOpen((v) => !v)}
        title="Tema do site"
        aria-label="Tema do site"
        aria-expanded={open}
        aria-haspopup="true"
        className="grid size-10 place-items-center rounded-lg text-muted ring-1 ring-line transition hover:bg-ink-3 hover:text-fg"
      >
        <Palette size={17} strokeWidth={2.2} />
      </button>
      {open && (
        <div role="group" aria-label="Escolha o tema" className="fixed inset-x-4 top-[76px] max-h-[calc(100dvh-160px-env(safe-area-inset-bottom))] z-50 animate-rise overflow-y-auto overscroll-contain sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-80 sm:max-h-[calc(100dvh-140px)] xl:max-h-[calc(100dvh-80px)] rounded-lg border-2 border-edge bg-ink p-2 shadow-(--sh-3)">
          <div className="px-2 pt-1 pb-2 text-xs font-bold tracking-wide text-muted uppercase">Tema</div>
          {THEMES.map((t) => (
            <ThemeOption
              key={t.id}
              t={t}
              on={t.id === theme}
              pick={() => {
                setTheme(t.id);
                setOpen(false);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ThemeOption({ t, on, pick }: { t: ThemeInfo; on: boolean; pick: () => void }) {
  const s = t.swatch;
  return (
    <button aria-pressed={on} onClick={pick} className={'flex w-full items-center gap-3 rounded-md p-2 text-left transition ' + (on ? 'bg-ink-3' : 'hover:bg-ink-2')}>
      {/* amostra: fundo do tema, tarja e moldura de capa, com a letra das chamadas */}
      <span aria-hidden className="relative grid h-12 w-16 shrink-0 place-items-center overflow-hidden rounded-sm" style={{ background: s.ink, boxShadow: `inset 0 0 0 2px ${s.edge}` }}>
        <span className="absolute inset-x-0 top-0 h-2.5" style={{ background: s.tag }} />
        <span className="mt-2 text-2xl leading-none" style={{ color: s.fg, fontFamily: t.font }}>
          Aa
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-sm font-bold">
          {t.name}
          {on && <Check size={15} strokeWidth={3} className="text-tint-hi" />}
        </span>
        <span className="mt-0.5 block text-xs leading-snug text-muted">{t.desc}</span>
      </span>
    </button>
  );
}
