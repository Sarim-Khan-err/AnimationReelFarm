import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { writeCatalog } from './factory/conductor.js';
import { copyVoice } from './scripts/copy-voice.mjs';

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
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const page = html
          .replace(/<!-- (local|pages) -->([\s\S]*?)<!-- end -->/g, (_, edition, content) =>
            (edition === 'pages') === pages ? content : '',
          )
          // The voice worker imports this pinned module. Its runtime builds a JS module in memory.
          .replace(
            "script-src 'self' 'wasm-unsafe-eval'",
            "script-src 'self' 'wasm-unsafe-eval' blob: https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2",
          );
        if (pages) {
          const free = page.replace(
            /connect-src [^";]+/,
            "connect-src 'self' blob: data: https://huggingface.co https://*.hf.co https://cdn.jsdelivr.net",
          );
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
        return page;
      },
    },
    writeBundle({ dir }) {
      // A standalone Pages build starts from a fresh checkout without npm's local prebuild step.
      if (pages) {
        copyVoice(dir);
        writeCatalog(dir);
      }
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
  build: { target: 'es2022', rolldownOptions: { input: [at('./index.html'), at('./category.html')] } },
});
