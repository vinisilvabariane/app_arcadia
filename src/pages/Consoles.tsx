import { useMemo } from 'react';
import { GameRail } from '../components/Rail';
import { Tile, tileGrid, TileSkeletons } from '../components/Tile';
import { PageHero, PtFlag } from '../components/ui';
import { HOME_TINT } from '../data/consoles';
import { fmtNum, plural } from '../lib/format';
import { consolePath, pickCovers } from '../lib/games';
import { useTint } from '../lib/useTint';
import { useLibrary, useStillLoading } from '../store/library';

export function Consoles() {
  useTint(HOME_TINT);
  const consoles = useLibrary((s) => s.shelf);
  const all = useLibrary((s) => s.all);
  const coverTick = useLibrary((s) => s.coverTick);
  const loading = useStillLoading();
  // capas do leque de cada console: calcula uma vez por mudança, não a cada redesenho
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fans = useMemo(() => new Map(consoles.map((c) => [c.id, c.games ? pickCovers(c.games, 3) : []])), [consoles, coverTick]);

  return (
    <>
      <PageHero title="Qual console hoje?" tag={consoles.length ? fmtNum(consoles.reduce((n, c) => n + (c.games?.length || 0), 0)) + ' jogos' : undefined}>
        {consoles.length ? (
          <>
            <b>{consoles.length} consoles</b> na estante{loading && ', e ainda chegando mais'}.
          </>
        ) : (
          'Lendo suas pastas no Drive…'
        )}
      </PageHero>
      <section className={'gutter mt-6 ' + tileGrid}>
        {consoles.length ? (
          consoles.map((c) => (
            <Tile
              key={c.id}
              to={consolePath(c.id)}
              color={c.info.color}
              covers={fans.get(c.id)}
              title={c.info.short}
              subtitle={c.name.replace(/\([^)]*\)/g, '').trim()}
              count={c.games ? plural(c.games.length, 'jogo', 'jogos') : 'carregando…'}
              corner={c.ptbr ? <PtFlag /> : undefined}
            />
          ))
        ) : (
          <TileSkeletons />
        )}
      </section>
    </>
  );
}
