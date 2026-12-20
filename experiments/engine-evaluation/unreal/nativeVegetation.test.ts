import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '@hexlands/engine';
import { nativeCropCover, nativeWoodland } from './nativeVegetation';

test('native vegetation uses deterministic shared world placements and respects concealment', () => {
  const game = createGame({ seed: 42851 });
  const forest = nativeWoodland(game.world);
  assert.ok(forest.length > 0);
  assert.deepEqual(forest, nativeWoodland(game.world));
  const cover = nativeCropCover(game.world, game.structures);
  assert.ok(cover.some(p => p.kind === 'wheat'));
  assert.ok(cover.some(p => p.kind === 'grass'));
  assert.deepEqual(cover, nativeCropCover(game.world, game.structures));
  const hidden = new Set(Object.keys(game.world.tiles));
  assert.deepEqual(nativeCropCover(game.world, game.structures, hidden), []);
  assert.deepEqual(nativeWoodland(game.world).map(p => p.id), forest.map(p => p.id));
});
