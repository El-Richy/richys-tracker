const CHUNK_LENGTH = 1024 * 1024;

/**
 * El mismo JSON de siempre, en trozos de alrededor de 1 MB: con muchas fotos,
 * un solo texto llenaría la memoria del celular. Solo corta entre filas.
 */
export function* backupChunks(payload: object): Generator<string> {
  let chunk = '{';
  let firstKey = true;
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined) continue;
    chunk += `${firstKey ? '' : ',\n'}${JSON.stringify(key)}:`;
    firstKey = false;
    if (!Array.isArray(value)) {
      chunk += JSON.stringify(value);
      continue;
    }
    chunk += '[';
    for (let i = 0; i < value.length; i++) {
      chunk += `${i === 0 ? '\n' : ',\n'}${JSON.stringify(value[i])}`;
      if (chunk.length >= CHUNK_LENGTH) {
        yield chunk;
        chunk = '';
      }
    }
    chunk += ']';
  }
  yield `${chunk}}\n`;
}

interface WithPhotos {
  id: string;
  fotos: string[];
}

/** El respaldo sin fotos, marcado para que al importarlo no borre las del teléfono. */
export function withoutPhotos<T extends { journal: WithPhotos[] }>(payload: T): T & { sinFotos: true } {
  return { ...payload, sinFotos: true, journal: payload.journal.map((entry) => ({ ...entry, fotos: [] })) };
}

/** Devuelve a cada entrada las fotos que ya tenía en este dispositivo. */
export function keepPhotos<T extends WithPhotos>(incoming: T[], current: WithPhotos[]): T[] {
  const photos = new Map(current.map((entry) => [entry.id, entry.fotos]));
  return incoming.map((entry) => ({ ...entry, fotos: photos.get(entry.id) ?? entry.fotos }));
}
