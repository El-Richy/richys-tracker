import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// Si falta cualquiera de las dos piezas, Capacitor abre la galería en vez de la cámara, sin avisar.
describe('native camera path', () => {
  const manifest = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
  const paths = readFileSync('android/app/src/main/res/xml/file_paths.xml', 'utf8');
  const chrome = readFileSync(
    'node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/BridgeWebChromeClient.java',
    'utf8',
  );

  it('lets the app see the camera on Android 11 and later', () => {
    assert.match(manifest, /<queries>[\s\S]*android\.media\.action\.IMAGE_CAPTURE[\s\S]*<\/queries>/);
  });

  it('shares the folder where Capacitor stores the photo', () => {
    assert.match(chrome, /getExternalFilesDir\(Environment\.DIRECTORY_PICTURES\)/);
    assert.match(paths, /<external-files-path [^>]*path="Pictures\/"/);
  });

  it('does not declare the CAMERA permission, which would require asking for it', () => {
    assert.doesNotMatch(manifest, /android\.permission\.CAMERA/);
  });
});
