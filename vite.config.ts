// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const BASE = '/foxti-automacao-conferente/';

const COPYRIGHT_NOTICE =
  '/*! © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE. */\n';

/** Repõe o aviso de direitos autorais depois da minificação, na primeira linha de cada arquivo. */
function copyrightNotice(): Plugin {
  return {
    name: 'aviso-de-direitos-autorais',
    generateBundle(_options, bundle) {
      for (const file of Object.values(bundle)) {
        if (file.type === 'chunk') file.code = COPYRIGHT_NOTICE + file.code;
        else if (file.fileName.endsWith('.css')) {
          const css =
            typeof file.source === 'string' ? file.source : new TextDecoder().decode(file.source);
          file.source = COPYRIGHT_NOTICE + css;
        }
      }
    },
  };
}

/** Pede a fonte junto com a página, para o título não trocar de letra depois de aparecer. */
function preloadFont(): Plugin {
  return {
    name: 'fonte-antes-de-tudo',
    transformIndexHtml: {
      order: 'post',
      handler: (_html, { bundle }) =>
        Object.keys(bundle ?? {})
          .filter((fileName) => fileName.endsWith('.woff2'))
          .map((fileName) => ({
            tag: 'link',
            attrs: { rel: 'preload', as: 'font', crossorigin: '', href: BASE + fileName },
            injectTo: 'head-prepend',
          })),
    },
  };
}

/** O GitHub Pages mostra o 404.html para endereço que não existe. Aqui ele abre a demonstração. */
function notFoundPage(): Plugin {
  return {
    name: 'pagina-404',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const index = bundle['index.html'];
      if (index?.type !== 'asset') return;
      this.emitFile({ type: 'asset', fileName: '404.html', source: index.source });
    },
  };
}

export default defineConfig({
  root: 'demo',
  base: BASE,
  build: { outDir: '../dist', emptyOutDir: true },
  plugins: [react(), copyrightNotice(), preloadFont(), notFoundPage()],
});
