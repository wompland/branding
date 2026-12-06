// Build gate: every HTML page in dist/ links its markdown version with
// <link rel="alternate" type="text/markdown" href="...">, and that file is in dist/.
// Runs after every other closeBundle hook (brand-pages writes the brand guides there).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { relative, resolve } from 'node:path';

const ALTERNATE = /<link\b(?=[^>]*\brel="alternate")(?=[^>]*\btype="text\/markdown")[^>]*\bhref="([^"]+)"/;

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = resolve(dir, e.name);
    return e.isDirectory() ? htmlFiles(p) : e.name.endsWith('.html') ? [p] : [];
  });
}

export default function markdownAlternates() {
  let outDir = 'dist';
  return {
    name: 'wompland:markdown-alternates',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle: {
      order: 'post',
      sequential: true,
      handler() {
        const problems = htmlFiles(outDir).flatMap((file) => {
          const page = '/' + relative(outDir, file);
          const href = ALTERNATE.exec(readFileSync(file, 'utf8'))?.[1];
          if (!href) return [`${page}: no <link rel="alternate" type="text/markdown">`];
          if (!href.startsWith('/') || !existsSync(resolve(outDir, href.slice(1)))) return [`${page}: markdown alternate ${href} is not in the build`];
          return [];
        });
        if (problems.length) throw new Error(`Every page needs its markdown version:\n  ${problems.join('\n  ')}`);
      },
    },
  };
}
