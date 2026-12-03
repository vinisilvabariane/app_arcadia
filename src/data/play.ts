/* "Jogar no navegador": o que pode rodar e com qual núcleo do EmulatorJS.

   Uso pessoal: o método só funciona com arquivos do Drive compartilhados como
   "qualquer pessoa com o link". Não divulgue o endereço do site. */

/** Chave de API do Google, restrita no Google Cloud a "Drive API" e ao endereço do site.
    Ela é pública por natureza (vai junto com o site); a proteção são essas restrições.
    Vazia = recurso desligado: o botão Jogar não aparece e o resto do site segue igual. */
const DEFAULT_DRIVE_API_KEY = 'AIzaSyCmUarVwsvzxoqkixihNQRrf8u9ylS2eO0';
export const DRIVE_API_KEY: string = import.meta.env.VITE_DRIVE_API_KEY || DEFAULT_DRIVE_API_KEY;

/** Só no `npm run dev`: usa este arquivo local no lugar do Drive, pra testar sem chave.
    Ex.: VITE_PLAY_DEV_ROM=_poc/snes.zip no .env.local. Não existe na versão publicada. */
export const DEV_ROM_URL: string = import.meta.env.DEV ? import.meta.env.VITE_PLAY_DEV_ROM || '' : '';

/** EmulatorJS numa versão fixa (não "stable"): o site usa um evento interno dele
    (saveSaveFiles) que pode mudar entre versões. Pra atualizar, troque o número e teste os saves. */
export const EJS_DATA = 'https://cdn.emulatorjs.org/4.2.3/data/';

export interface PlayCore {
  /** nome do sistema no EmulatorJS (EJS_core) */
  core: string;
  /** roda, mas pode ficar pesado ou ter falhas */
  experimental?: boolean;
  /** BIOS opcional (URL). Sem ela o núcleo usa a emulação embutida. */
  bios?: string;
  /** BIOS que fica na mesma pasta do console no Drive (ex.: neogeo.zip); vai junto com o jogo */
  biosFile?: string;
}

/** sigla do console (ConsoleInfo.short) -> núcleo. O que não está aqui não ganha botão Jogar. */
export const PLAY_CORES: Record<string, PlayCore> = {
  NES: { core: 'nes' },
  SNES: { core: 'snes' },
  GB: { core: 'gb' },
  GBC: { core: 'gb' },
  GBA: { core: 'gba' },
  MD: { core: 'segaMD' },
  SMS: { core: 'segaMS' },
  GG: { core: 'segaGG' },
  DS: { core: 'nds' },
  PCE: { core: 'pce' },
  '2600': { core: 'atari2600' },
  N64: { core: 'n64' },
  PS1: { core: 'psx' },
  // FBNeo: precisa do neogeo.zip (BIOS) e do nome curto do arquivo (kof2002.zip)
  NEO: { core: 'arcade', biosFile: 'neogeo.zip' },
  // FBNeo também: CPS1/CPS2 e afins, pelo nome curto (1942.zip)
  ARC: { core: 'arcade' },
  // MAME 2003-Plus: romsets de versões novas do MAME podem não abrir
  MAME: { core: 'mame', experimental: true },
  '5200': { core: 'atari5200', experimental: true },
  '7800': { core: 'atari7800' },
};

/** Arquivo de BIOS solto na pasta do console ("[BIOS] Atari 7800.a78", "airlbios.zip"): não é jogo. */
export const isBiosFile = (name: string): boolean => /\[bios\]|\bbios\b|bios\.zip$/i.test(name);

const MB = 1024 * 1024;
/** Limite padrão do cache de ROMs. */
export const ROM_CACHE_LIMIT = 1024 * MB;
/** Opções de limite que o usuário pode escolher. */
export const ROM_CACHE_LIMITS: [number, string][] = [
  [256 * MB, '256 MB'],
  [512 * MB, '512 MB'],
  [1024 * MB, '1 GB'],
  [2048 * MB, '2 GB'],
  [4096 * MB, '4 GB'],
];
