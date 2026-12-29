import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { accentShades, hexToRgbChannels } from './accent.ts';

describe('hexToRgbChannels', () => {
  it('turns the chosen accent into channels the theme can paint', () => {
    assert.equal(hexToRgbChannels('#3B82F6'), '59 130 246');
    assert.equal(hexToRgbChannels('#F0611A'), '240 97 26');
    assert.equal(hexToRgbChannels('nope'), '240 97 26');
  });
});

describe('accentShades', () => {
  it('derives every flame tone from the chosen accent', () => {
    const blue = accentShades('#3B82F6');
    assert.equal(blue['--accent-rgb'], '59 130 246');
    assert.equal(blue['--accent-soft-rgb'], '118 168 249');
    assert.deepEqual(Object.keys(blue), Object.keys(accentShades('#F0611A')));
  });
});
