import type { Franchise } from '../types';

/* Franquias: agrupam jogos pelo nome, em qualquer console.
   "re" é testado no título em minúsculas, sem acento e só com letras/números/espaços.
   "not" tira quem só divide o nome com a franquia (Mario Andretti, Sonic Wings, Bare Knuckle - Ikari no Tekken). */
/* Fora de qualquer franquia: não é o jogo em si.
   Vídeos do GBA (episódios de desenho), cartões do e-Reader, discos de códigos de trapaça
   e discos de demonstração com vários jogos ("Rival Schools + Resident Evil 2 + ..."). */
export const NOT_A_GAME =
  /\bgame boy advance video\b|\b(animal crossing|mario party|nes|kirby slide puzzle) e\b|\be reader\b|\baction replay\b|\brival schools resident evil\b|\bhi octane ridge racer\b|\bfade to black\b/;

export const FRANCHISES: Franchise[] = [
  { id: 'mario', name: 'Super Mario', color: '#e52521', re: /\b(mario|luigi)\b/, not: /\bmario (andretti|lemieux|mushano)\b|\bnba street\b|\bssx\b/ },
  { id: 'zelda', name: 'The Legend of Zelda', color: '#2e8b57', re: /\bzelda\b/ },
  { id: 'pokemon', name: 'Pokémon', color: '#f2b807', re: /\bpokemon\b/ },
  { id: 'sonic', name: 'Sonic', color: '#1f5fd6', re: /\bsonic\b/, not: /\bsonic (wings|blast man|council|spike|patrol car)\b|\bsuper sonic racer\b|\baero fighters\b/ },
  { id: 'ff', name: 'Final Fantasy', color: '#4a5fa8', re: /\bfinal fantasy\b|\bdissidia\b/ },
  { id: 'dq', name: 'Dragon Quest', color: '#2b6cc4', re: /\bdragon (quest|warrior)\b/ },
  { id: 'kh', name: 'Kingdom Hearts', color: '#7a4fc9', re: /\bkingdom hearts\b/ },
  { id: 'castlevania', name: 'Castlevania', color: '#8e1b2c', re: /\b(castlevania|akumajou?)\b/ },
  { id: 'metroid', name: 'Metroid', color: '#d9661f', re: /\bmetroid\b/ },
  { id: 'dk', name: 'Donkey Kong', color: '#8a5a2b', re: /\bdonkey kong\b/ },
  { id: 'kirby', name: 'Kirby', color: '#e86aa6', re: /\bkirby\b/ },
  { id: 'yoshi', name: 'Yoshi', color: '#3fae49', re: /\byoshi\b/ },
  { id: 'starfox', name: 'Star Fox', color: '#2a7bb8', re: /\bstar ?fox\b/ },
  { id: 'fe', name: 'Fire Emblem', color: '#b8333a', re: /\bfire emblem\b/ },
  { id: 'megaman', name: 'Mega Man', color: '#1e88e5', re: /\b(mega ?man|rock ?man)\b/ },
  { id: 'sf', name: 'Street Fighter', color: '#d9480f', re: /\bstreet fighter\b/ },
  { id: 'mk', name: 'Mortal Kombat', color: '#b8860b', re: /\bmortal kombat\b/ },
  { id: 'kof', name: 'The King of Fighters', color: '#c0392b', re: /\bking of fighters\b/, not: /\bfatal fury\b/ },
  { id: 'tekken', name: 'Tekken', color: '#8b1e1e', re: /\btekken\b/, not: /\b(bare knuckle|dokapon|ikari no tekken)\b/ },
  { id: 're', name: 'Resident Evil', color: '#7d1515', re: /\b(resident evil|biohazard)\b/, not: /\bbiohazard battle\b/ },
  { id: 'sh', name: 'Silent Hill', color: '#5c5c5c', re: /\bsilent hill\b/ },
  { id: 'mgs', name: 'Metal Gear', color: '#4f6b4a', re: /\bmetal gear\b/ },
  { id: 'gow', name: 'God of War', color: '#a32020', re: /\bgod of war\b/ },
  { id: 'crash', name: 'Crash Bandicoot', color: '#e8701a', re: /\bcrash (bandicoot|team|nitro|bash|twinsanity|of the titans|mind over)\b/ },
  { id: 'spyro', name: 'Spyro', color: '#7b3fb5', re: /\bspyro\b/ },
  { id: 'dbz', name: 'Dragon Ball', color: '#f08c00', re: /\bdragon ball\b/ },
  { id: 'naruto', name: 'Naruto', color: '#f07d1a', re: /\bnaruto\b/ },
  { id: 'yugioh', name: 'Yu-Gi-Oh!', color: '#a0782c', re: /\byu ?gi ?oh\b/ },
  { id: 'persona', name: 'Persona e Shin Megami Tensei', color: '#d4202a', re: /\b(persona|shin megami tensei|megami tensei)\b/ },
  { id: 'tales', name: 'Tales of', color: '#2f8f8f', re: /\btales of (destiny|eternia|phantasia|symphonia|graces|hearts|innocence|legendia|rebirth|vesperia|xillia|zestiria|berseria|arise|the abyss|the world|the tempest|the heroes|fandom|vs|link|the rays|crestoria|mobile)\b/ },
  { id: 'mh', name: 'Monster Hunter', color: '#8f6a2a', re: /\bmonster hunter\b/, not: /\b(dokapon|cross hunter)\b/ },
  { id: 'gta', name: 'Grand Theft Auto', color: '#3d8f3d', re: /\b(grand theft auto|gta)\b/ },
  { id: 'contra', name: 'Contra', color: '#b03a2e', re: /\bcontra\b/, not: /\bcontra (los|las|el|la)\b/ },
  { id: 'metalslug', name: 'Metal Slug', color: '#9a7b3c', re: /\bmetal slug\b/ },
  { id: 'bomberman', name: 'Bomberman', color: '#3a6fd8', re: /\bbomberman\b/ },
  { id: 'pacman', name: 'Pac-Man', color: '#f2c200', re: /\bpac ?man\b/ },
  { id: 'xmen', name: 'X-Men', color: '#2b5fa8', re: /\b(x ?men|wolverine)\b/ },
  { id: 'tmnt', name: 'Tartarugas Ninja', color: '#2f9a47', re: /\b(teenage mutant|ninja turtles|tmnt)\b/ },
  { id: 'halo', name: 'Halo', color: '#4b7a5a', re: /\bhalo\b/ },
  { id: 'gt', name: 'Gran Turismo', color: '#3a4f8f', re: /\bgran turismo\b/ },
  { id: 'nfs', name: 'Need for Speed', color: '#d1a10f', re: /\bneed for speed\b/ },
  { id: 'th', name: 'Tony Hawk', color: '#c43c2c', re: /\btony hawk\b/ }
];
