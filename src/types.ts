/** O que o Apps Script devolve. */
export interface ApiConsole {
  id: string;
  name: string;
}
export interface ApiFile {
  id: string;
  file: string;
  size?: number;
  updated: number;
  folder?: boolean;
  path?: string[];
  /** nome verdadeiro do arquivo no Drive, quando a API manda outro pra exibir (arcade: "kof2002.zip") */
  real?: string;
}

/** Avaliação de um jogo, como o Apps Script guarda na planilha. */
export interface Review {
  /** quando (ms) */
  t: number;
  nick: string;
  /** id do jogo no Drive (= Game.key) */
  jogo: string;
  /** título e console no momento da avaliação: servem se o jogo sumir do acervo */
  titulo: string;
  console: string;
  /** 1 a 5 */
  nota: number;
  zerou: boolean;
  texto: string;
}

export interface Comment {
  id: string;
  t: number;
  nick: string;
  /** post = "apelido em minúsculas|id do jogo" (ver postId) */
  post: string;
  texto: string;
}

/** O que o Apps Script devolve em getFeed. */
export interface FeedData {
  avaliacoes: Review[];
  curtidas: { nick: string; post: string }[];
  comentarios: Comment[];
}

/** Quem está logado neste navegador. */
export interface Account {
  nick: string;
  token: string;
}

export interface ConsoleInfo {
  /** sigla curta: "SNES", "PS2" */
  short: string;
  color: string;
  /** nome do sistema no libretro-thumbnails; null = sem capas */
  sys: string | null;
}

export interface Game {
  id: string;
  key: string;
  file: string;
  /** nome verdadeiro do arquivo no Drive (arcade); sem ele, vale "file" */
  real?: string;
  size: number;
  updated: number;
  folder: boolean;
  /** subpastas dentro do console */
  path: string[];
  /** nome do arquivo sem extensão */
  base: string;
  ext: string;
  title: string;
  tags: string[];
  consoleId: string;
  consoleName: string;
  short: string;
  color: string;
  sys: string | null;
  pt: boolean;
  /** texto de busca; só é montado na primeira busca (ver searchGames) */
  searchKey?: string;
}

export interface GameConsole {
  id: string;
  name: string;
  info: ConsoleInfo;
  ptbr: boolean;
  /** null enquanto a lista ainda não chegou do Drive */
  games: Game[] | null;
}

export interface Emulator {
  name: string;
  url: string;
  for: string;
  color: string;
  wide?: boolean;
  desc: string;
  covers: string[];
  os: string;
}

export interface Franchise {
  id: string;
  name: string;
  color: string;
  re: RegExp;
  /** jogos que casam com re mas não são da franquia */
  not?: RegExp;
}

export type SortKey = 'az' | 'recent' | 'size';
