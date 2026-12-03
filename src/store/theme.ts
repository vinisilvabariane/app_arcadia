import { create } from 'zustand';
import { DEFAULT_THEME, THEME_KEY, THEMES } from '../data/themes';

/* Tema escolhido: fica no localStorage e vira data-theme no <html>.
   O index.html já aplica o tema salvo antes do React carregar; aqui só lemos e trocamos. */

function saved(): string {
  try {
    const id = localStorage.getItem(THEME_KEY);
    if (id && THEMES.some((t) => t.id === id)) return id;
  } catch {
    /* sem acesso ao localStorage: fica no padrão */
  }
  return DEFAULT_THEME;
}

function apply(id: string) {
  const root = document.documentElement;
  if (id === DEFAULT_THEME) delete root.dataset.theme;
  else root.dataset.theme = id;
  const meta = document.querySelector('meta[name="theme-color"]');
  const info = THEMES.find((t) => t.id === id);
  if (meta && info) meta.setAttribute('content', info.meta);
}

interface ThemeState {
  theme: string;
  setTheme: (id: string) => void;
}

export const useTheme = create<ThemeState>((set) => ({
  theme: saved(),
  setTheme: (id) => {
    if (!THEMES.some((t) => t.id === id)) return;
    try {
      localStorage.setItem(THEME_KEY, id);
    } catch {
      /* não salvou: vale só até fechar a aba */
    }
    apply(id);
    set({ theme: id });
  },
}));
