/* Temas do site. As cores e formas de cada um ficam no src/index.css, em [data-theme='id'];
   aqui fica só o que o seletor mostra (nome, descrição, amostra) e a cor da barra do navegador.
   O primeiro é o padrão e não usa data-theme. */

export interface ThemeInfo {
  id: string;
  name: string;
  desc: string;
  /** amostra do seletor: fundo, texto, tarja, moldura */
  swatch: { ink: string; fg: string; tag: string; edge: string };
  /** fonte das chamadas, pra amostra */
  font: string;
  /** <meta name="theme-color">: cor da barra do navegador e do app instalado */
  meta: string;
}

export const THEMES: ThemeInfo[] = [
  {
    id: 'detonado',
    name: 'Detonado',
    desc: 'Revista de games dos anos 90: papel branco, chamadas em vermelho, capas tortas.',
    swatch: { ink: '#ffffff', fg: '#111111', tag: '#e3001b', edge: '#111111' },
    font: "'Anton', Impact, sans-serif",
    meta: '#ffffff',
  },
  {
    id: 'locadora',
    name: 'Locadora',
    desc: 'Prateleira de fitas à noite: carvão quente e o amarelo da etiqueta de preço.',
    swatch: { ink: '#15130f', fg: '#f3ede0', tag: '#ffcc33', edge: '#4a4236' },
    font: "'Anybody', sans-serif",
    meta: '#15130f',
  },
  {
    id: 'fliperama',
    name: 'Fliperama',
    desc: 'Salão de arcade no escuro: molduras ciano e brilho neon rosa.',
    swatch: { ink: '#0b0716', fg: '#f4eeff', tag: '#ff2bd6', edge: '#22e6ff' },
    font: "'Teko', sans-serif",
    meta: '#0b0716',
  },
  {
    id: 'cartucho',
    name: 'Cartucho',
    desc: 'Tela verde do portátil de 1989: quatro tons de verde e letra de pixel.',
    swatch: { ink: '#c4cfa1', fg: '#0f380f', tag: '#306230', edge: '#0f380f' },
    font: "'Jersey 10', monospace",
    meta: '#c4cfa1',
  },
  {
    id: '16bit',
    name: '16-bit',
    desc: 'Caixa de jogo dos anos 90: preto com grade, faixa vermelha e chamadas em itálico.',
    swatch: { ink: '#0a0a0d', fg: '#f3f3f6', tag: '#e10600', edge: '#4a4a57' },
    font: "'Russo One', sans-serif",
    meta: '#0a0a0d',
  },
  {
    id: 'lanhouse',
    name: 'Lan House',
    desc: 'Computador de 2003: janelas bege, barra de título azul e o botão verde de Iniciar.',
    swatch: { ink: '#dbe6f6', fg: '#0b1a33', tag: '#0058ee', edge: '#0054e3' },
    font: "'Trebuchet MS', sans-serif",
    meta: '#0058ee',
  },
  {
    id: 'manual',
    name: 'Manual',
    desc: 'Encarte de instruções do cartucho: papel creme, tinta marrom e títulos com serifa.',
    swatch: { ink: '#f3ead7', fg: '#2b2118', tag: '#a8261d', edge: '#2b2118' },
    font: "'Fraunces', Georgia, serif",
    meta: '#f3ead7',
  },
];

export const DEFAULT_THEME = THEMES[0].id;
/** chave no localStorage (o index.html lê a mesma, antes do site carregar, pra não piscar) */
export const THEME_KEY = 'arc-tema';
