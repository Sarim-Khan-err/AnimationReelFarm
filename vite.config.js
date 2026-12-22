import { fileURLToPath } from 'node:url';
import { cpSync } from 'node:fs';
import { basename } from 'node:path';
import { defineConfig } from 'vite';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));

// One template, two distributions. The public page cannot ask for credentials or connect to a provider.
function editions() {
  let pages;
  let github;
  return {
    name: 'reel-editions',
    config(_, { mode }) {
      github = mode === 'github';
      pages = github || mode === 'pages';
      if (pages) return { build: { copyPublicDir: false } };
    },
    load(id) {
      // Keep the optional worker and model loader out of the static bundle, including lazy chunks.
      if (pages && id.endsWith('/modules/voice/builtin.js')) return 'export const open = () => {};';
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const page = html.replace(/<!-- (local|pages) -->([\s\S]*?)<!-- end -->/g, (_, edition, content) =>
          (edition === 'pages') === pages ? content : '',
        );
        if (pages) {
          const free = page.replace(/connect-src [^";]+/, "connect-src 'self' blob: data:");
          if (!github) return free;
          // The published site points to the tested release. A local preview carries its own ZIP.
          const repo = process.env.GITHUB_REPOSITORY || 'imagine-art/AnimationReelFarm';
          if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Expected a GitHub owner and repository name');
          const url = `https://github.com/${repo}`;
          const [owner, name] = repo.split('/');
          const home = `${owner.toLowerCase()}.github.io`;
          const site = `https://${home}${name.toLowerCase() === home ? '' : '/' + name}`;
          return free
            .replace('https://github.com/imagine-art/AnimationReelFarm', url)
            .replace('https://imagine-art.github.io/AnimationReelFarm/social.png', `${site}/social.png`)
            .replace('./AnimationReelFarm-local.zip', `${url}/releases/latest/download/AnimationReelFarm-local.zip`);
        }
        // The local voice worker imports this pinned module. Its runtime builds a JS module in memory.
        return page.replace(
          "script-src 'self' 'wasm-unsafe-eval'",
          "script-src 'self' 'wasm-unsafe-eval' blob: https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2",
        );
      },
    },
    writeBundle({ dir }) {
      if (pages)
        cpSync(at('./public'), dir, {
          recursive: true,
          filter: (file) => !['headtts', 'cores-worker.js'].includes(basename(file)),
        });
    },
  };
}

export default defineConfig({
  plugins: [editions()],
  base: './', // works on github.io/<repo>/ and on any other host
  resolve: {
    alias: {
      '@collage': at('./vendor/collage-motion'),
    },
  },
  build: { target: 'es2022' },
});
