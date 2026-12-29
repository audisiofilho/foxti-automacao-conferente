// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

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

export default defineConfig({
  root: 'demo',
  base: '/foxti-automacao-conferente/',
  build: { outDir: '../dist', emptyOutDir: true },
  plugins: [react(), copyrightNotice()],
});
