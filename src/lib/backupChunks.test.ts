import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { backupChunks, keepPhotos, withoutPhotos } from './backupChunks.ts';
import { validateBackupRecord } from './backupValidate.ts';

const entry = (id: string, fotos: string[] = []) => ({ id, texto: `Día "${id}" 💧\ncon tilde`, fotos });

describe('backupChunks', () => {
  it('joins back into the same JSON', () => {
    const payload = { version: '2.0.0', usuario: undefined, habitos: [], journal: [entry('a'), entry('b')], tasks: [{ id: 't' }] };
    const parsed = JSON.parse([...backupChunks(payload)].join(''));
    assert.deepEqual(parsed, { version: '2.0.0', habitos: [], journal: payload.journal, tasks: payload.tasks });
    assert.deepEqual(JSON.parse([...backupChunks({})].join('')), {});
  });

  it('splits photos into several chunks without breaking characters', () => {
    const photo = `data:image/jpeg;base64,${'A'.repeat(400_000)}`;
    const payload = { journal: Array.from({ length: 10 }, (_, i) => entry(String(i), [photo])) };
    const chunks = [...backupChunks(payload)];
    assert.ok(chunks.length >= 3);
    assert.ok(chunks.every((chunk) => chunk.length < 1_600_000 && chunk.isWellFormed()));
    assert.deepEqual(JSON.parse(chunks.join('')), payload);
  });
});

describe('text-only backup', () => {
  const photo = 'data:image/jpeg;base64,QQ==';

  it('keeps every entry and drops only the photos', () => {
    const original = { journal: [entry('a', [photo]), entry('b')] };
    const light = withoutPhotos(original);
    assert.deepEqual(light.journal, [entry('a'), entry('b')]);
    assert.deepEqual(original.journal[0].fotos, [photo]);
    assert.equal(validateBackupRecord(light).sinFotos, true);
    assert.equal(validateBackupRecord({ ...original }).sinFotos, false);
  });

  it('gives back the photos this device already had', () => {
    const merged = keepPhotos([entry('a'), entry('nueva')], [entry('a', [photo]), entry('borrada', [photo])]);
    assert.deepEqual(merged, [entry('a', [photo]), entry('nueva')]);
  });
});
