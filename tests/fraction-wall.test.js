import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { fractionWall, fractionWallOk } from '../src/assets/js/modules/player.js';

const require = createRequire(import.meta.url);
const { murFractions } = require('../src/assets/js/generators/fractions-decimaux.js');

describe('fraction wall (fraction-wall type, murFractions)', () => {
  it('the generated solution fills the target exactly and passes the player check', () => {
    for (const mode of ['une', 'libre', 'deux', 'moins'])
      for (const dens of [
        [2, 4, 8],
        [2, 3, 4, 6, 12],
        [2, 5, 10],
      ])
        for (let k = 0; k < 50; k++) {
          const { fw } = murFractions.generate({ mode, dens });
          const [n, d] = fw.target.split('/').map(Number);
          const input = fw.askDen ? String((n * fw.askDen) / d) : '';
          expect(fractionWall(fw, fw.solution).status).toBe('exact');
          expect(fractionWallOk(fw, fw.solution, input)).toBe(true);
          // one piece short, or one too many: not exact
          expect(fractionWallOk(fw, fw.solution.slice(1), input)).toBe(false);
          expect(fractionWallOk(fw, [...fw.solution, fw.solution[0]], input)).toBe(false);
        }
  });
  it('the rules: only the asked pieces, two kinds, the fewest, the numerator', () => {
    const half = { target: '1/2', pieces: [4, 8, 2] };
    expect(fractionWallOk({ ...half, use: [4], askDen: 4 }, [4, 4], '2')).toBe(true);
    expect(fractionWallOk({ ...half, use: [4], askDen: 4 }, [4, 4], '1')).toBe(false);
    expect(fractionWallOk({ ...half, use: [4], askDen: 4 }, [4, 8, 8], '2')).toBe(false);
    expect(fractionWallOk({ ...half, kinds: 2 }, [4, 8, 8], '')).toBe(true);
    expect(fractionWallOk({ ...half, kinds: 2 }, [2], '')).toBe(false);
    expect(fractionWallOk({ ...half, fewest: 1 }, [2], '')).toBe(true);
    expect(fractionWallOk({ ...half, fewest: 1 }, [4, 4], '')).toBe(false);
    expect(fractionWall(half, [2, 8]).status).toBe('over');
  });
});
