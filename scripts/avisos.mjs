// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
//
// Põe o aviso de direitos autorais na primeira linha dos arquivos de código.
//   node scripts/avisos.mjs             escreve o aviso onde falta
//   node scripts/avisos.mjs --conferir  só confere, e falha se faltar em algum
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const NOTICE = '© 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.';
const IGNORED_FOLDERS = new Set(['node_modules', 'dist', 'test-results', 'playwright-report']);
const COMMENT_BY_EXTENSION = {
  '.ts': `// ${NOTICE}`,
  '.tsx': `// ${NOTICE}`,
  '.js': `// ${NOTICE}`,
  '.mjs': `// ${NOTICE}`,
  '.css': `/* ${NOTICE} */`,
  '.sql': `-- ${NOTICE}`,
};

async function* codeFiles(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) {
      const isHidden = entry.name.startsWith('.');
      if (!isHidden && !IGNORED_FOLDERS.has(entry.name)) yield* codeFiles(path);
    } else if (extname(entry.name) in COMMENT_BY_EXTENSION) {
      yield path;
    }
  }
}

async function findFilesWithoutNotice() {
  const missing = [];
  for await (const path of codeFiles(ROOT)) {
    const content = await readFile(path, 'utf8');
    const notice = COMMENT_BY_EXTENSION[extname(path)];
    if (content.split('\n', 1)[0] !== notice) missing.push({ path, content, notice });
  }
  return missing;
}

const onlyCheck = process.argv.includes('--conferir');
const missing = await findFilesWithoutNotice();
const names = missing.map(({ path }) => `  ${relative(ROOT, path)}`).join('\n');

if (missing.length === 0) {
  console.log('Direitos autorais: todos os arquivos de código têm o aviso.');
} else if (onlyCheck) {
  console.error(`Falta o aviso de direitos autorais em:\n${names}\nRode "npm run avisos".`);
  process.exitCode = 1;
} else {
  for (const { path, content, notice } of missing) await writeFile(path, `${notice}\n${content}`);
  console.log(`Aviso de direitos autorais incluído em:\n${names}`);
}
