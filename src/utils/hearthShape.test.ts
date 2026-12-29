import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { coalsFor, flameHeight, flamePath, litCoals } from './hearthShape.ts';

describe('fogata', () => {
  it('dibuja una brasa por hábito, hasta nueve, sin salirse de la caja', () => {
    for (const total of [0, 1, 2, 5, 9, 30]) {
      const coals = coalsFor(total);
      assert.equal(coals.length, Math.min(9, total));
      for (const { x, y, rx, ry } of coals) {
        assert.ok(x - rx > 0 && x + rx < 340 && y - ry > 150 && y + ry < 232, `${total}: ${x}, ${y}`);
      }
    }
  });

  it('solo enciende todo con el día completo', () => {
    assert.equal(litCoals(2, 5), 2);
    assert.equal(litCoals(1, 30), 1);
    assert.equal(litCoals(29, 30), 8);
    assert.equal(litCoals(30, 30), 9);
  });

  it('crece con el avance y se apaga sin hábitos hechos', () => {
    assert.equal(flameHeight(0, 5), 0);
    assert.equal(flameHeight(0, 0), 0);
    assert.ok(flameHeight(1, 5) < flameHeight(4, 5));
    assert.equal(flameHeight(5, 5), 160);
    assert.equal(flamePath(20, 0, 0), '');
  });
});
