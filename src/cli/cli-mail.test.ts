// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { execFile } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, expect, it } from 'vitest';
import {
  composeMessage,
  startMailbox,
  startPostOffice,
  TEST_PASSWORD,
  TEST_USER,
} from '../mail/test-servers.ts';

const PROGRAM = join(import.meta.dirname, 'main.ts');

let folder = '';
beforeEach(async () => {
  folder = join(await mkdtemp(join(tmpdir(), 'conferente-correio-')), 'loja');
});
afterEach(() => rm(join(folder, '..'), { recursive: true, force: true }));

/** Sem parar o teste enquanto roda: os servidores de e-mail vivem neste mesmo processo. */
async function run(command: string): Promise<string> {
  const running = promisify(execFile)(process.execPath, [PROGRAM, command, `--loja=${folder}`], {
    env: { ...process.env, NO_COLOR: '1' },
  });
  return (await running.catch((error: unknown) => error as { stdout: string })).stdout;
}

const filesIn = (name: string): Promise<string[]> => readdir(join(folder, name));

/** Tira uma nota da pasta entrada para mandar por e-mail. As outras saem do caminho. */
async function takeNoteOutOfInbox(): Promise<{ name: string; content: string }> {
  const inbox = join(folder, 'entrada');
  const [name = '', ...others] = (await readdir(inbox)).sort();
  const content = await readFile(join(inbox, name), 'utf8');
  for (const fileName of [name, ...others]) await rm(join(inbox, fileName));
  return { name, content };
}

async function turnMailOn(inboxPort: number, outboxPort: number): Promise<void> {
  const path = join(folder, 'conferente.ini');
  const settings = await readFile(path, 'utf8');
  await writeFile(
    path,
    settings
      .replace('usuário =', `usuário = ${TEST_USER}`)
      .replace('servidor de entrada =', `servidor de entrada = localhost:${inboxPort}`)
      .replace('servidor de saída =', `servidor de saída = localhost:${outboxPort}`)
      .replace('mandar o resumo para =', 'mandar o resumo para = dono@exemplo.com'),
  );
}

it('a nota chega por e-mail, vira estoque, e o resumo vai para o dono', async () => {
  await run('exemplo');
  const note = await takeNoteOutOfInbox();
  const inbox = await startMailbox([composeMessage('Nota do pedido', [note])]);
  const outbox = await startPostOffice();
  try {
    await turnMailOn(inbox.port, outbox.port);
    expect(await run('conferir')).toContain('Falta a senha do e-mail.');
    await writeFile(join(folder, '.env'), `EMAIL_SENHA=${TEST_PASSWORD}\n`);

    const output = await run('conferir');
    expect(output).toContain('1 nota chegou por e-mail.');
    expect(output).toContain(`ENTROU   ${note.name}`);
    expect(output).toContain('1 resumo saiu por e-mail.');
    expect(await filesIn('copias')).toHaveLength(1);
    expect(outbox.delivered.map(({ to }) => to)).toEqual([['dono@exemplo.com']]);

    expect(await run('conferir')).toContain('A pasta entrada está vazia.');
    expect(outbox.delivered).toHaveLength(1);
    expect(inbox.mailbox.listMessages('INBOX')).toHaveLength(1);
  } finally {
    await inbox.close();
    await outbox.close();
  }
}, 30_000);

it('com o e-mail fora do ar, avisa e confere a pasta do mesmo jeito', async () => {
  await run('exemplo');
  await turnMailOn(1, 1);
  await writeFile(join(folder, '.env'), `EMAIL_SENHA=${TEST_PASSWORD}\n`);
  const output = await run('conferir');
  expect(output).toContain('Não consegui falar com o e-mail.');
  expect(output).toContain('4 notas entraram e 6 arquivos pararam.');
  expect(await filesIn('.conferente/resumos-para-enviar')).toHaveLength(4);
}, 30_000);
