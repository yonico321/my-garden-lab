import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

function offlinePrecacheManifestPlugin() {
  return {
    name: 'offline-precache-manifest',
    writeBundle(options, bundle) {
      const outDir = options.dir || 'dist';
      const assets = [
        './',
        './index.html',
        './manifest.json',
        './favicon.png',
        './apple-touch-icon.png',
        './icon-192.png',
        './icon-512.png',
        ...Object.keys(bundle)
          .filter((fileName) => !fileName.endsWith('.map'))
          .map((fileName) => `./${fileName}`),
      ];
      const uniqueAssets = Array.from(new Set(assets));
      fs.writeFileSync(
        path.join(outDir, 'sw-assets.json'),
        JSON.stringify({ version: Date.now(), assets: uniqueAssets }, null, 2),
        'utf8'
      );
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), offlinePrecacheManifestPlugin()],
  server: {
    host: '127.0.0.1',
    port: Number(process.env.PORT) || 8080,
  },
});
