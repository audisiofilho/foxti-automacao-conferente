// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { describeMailError } from './describe-mail-error.ts';
import { MissingPasswordError } from './mail-password.ts';
import { MailRoutine } from './mail-routine.ts';
import type { MailSettings } from './mail-settings.ts';
import {
  composeMessage,
  startMailbox,
  startPostOffice,
  TEST_PASSWORD,
  TEST_USER,
} from './test-servers.ts';

const NOTE = '<?xml version="1.0" encoding="UTF-8"?><nfeProc>nota ção</nfeProc>';
const MINUTE = 60_000;

let folder = '';
let closeServers: (() => Promise<unknown>)[] = [];

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'conferente-email-'));
  await mkdir(join(folder, 'estado'));
  await writeFile(join(folder, '.env'), `EMAIL_SENHA=${TEST_PASSWORD}\n`);
});
afterEach(async () => {
  for (const close of closeServers) await close();
  closeServers = [];
  await rm(folder, { recursive: true, force: true });
});

async function closingLater<Server extends { close: () => Promise<unknown> }>(
  starting: Promise<Server>,
): Promise<Server> {
  const server = await starting;
  closeServers.push(server.close);
  return server;
}

function openRoutine(changes: Partial<MailSettings>, now?: () => number): Promise<MailRoutine> {
  return MailRoutine.open({
    settings: { user: TEST_USER, incoming: null, outgoing: null, ...changes },
    storeFolder: folder,
    stateFolder: join(folder, 'estado'),
    ...(now && { now }),
  });
}

const failureOf = (attempt: Promise<unknown>): Promise<string> =>
  attempt.then(() => 'deu certo', describeMailError);

describe('notas que chegam por e-mail', () => {
  const withNote = composeMessage('Nota 123', [
    { name: 'danfe.pdf', content: '%PDF-1.7' },
    { name: '../../nota 123.XML', content: NOTE },
  ]);
  const withoutNote = composeMessage('Oferta da semana', [
    { name: 'oferta.pdf', content: '%PDF-1.7' },
  ]);
  const incomingAt = (port: number): NonNullable<MailSettings['incoming']> => ({
    host: 'localhost',
    port,
    folder: 'INBOX',
    intervalMinutes: 10,
  });

  async function receive(routine: MailRoutine): Promise<[name: string, text: string][]> {
    const received: [string, string][] = [];
    const count = await routine.receive((name, content) => {
      received.push([name, new TextDecoder().decode(content)]);
      return Promise.resolve();
    });
    expect(count).toBe(received.length);
    return received;
  }

  it('baixa só o XML, inteiro e com acento', async () => {
    const { port } = await closingLater(startMailbox([withNote, withoutNote]));
    const received = await receive(await openRoutine({ incoming: incomingAt(port) }));
    expect(received).toEqual([['../../nota 123.XML', NOTE]]);
  });

  it('não apaga nem marca como lida: põe a própria marca', async () => {
    const { port, mailbox } = await closingLater(startMailbox([withNote, withoutNote]));
    await receive(await openRoutine({ incoming: incomingAt(port) }));
    const messages = mailbox.listMessages('INBOX');
    expect(messages).toHaveLength(2);
    for (const { flags } of messages) {
      expect(flags).toContain('Conferente');
      expect(flags).not.toContain('\\Seen');
      expect(flags).not.toContain('\\Deleted');
    }
  });

  it('não baixa duas vezes, nem quando alguém tira a marca', async () => {
    const { port, mailbox } = await closingLater(startMailbox([withNote]));
    expect(await receive(await openRoutine({ incoming: incomingAt(port) }))).toHaveLength(1);
    const uids = mailbox.listMessages('INBOX').map(({ uid }) => uid);
    mailbox.setFlags('INBOX', uids, []);
    expect(await receive(await openRoutine({ incoming: incomingAt(port) }))).toEqual([]);
  });

  it('se não conseguiu guardar o arquivo, baixa a mesma mensagem de novo', async () => {
    const { port } = await closingLater(startMailbox([withNote]));
    const routine = await openRoutine({ incoming: incomingAt(port) });
    const diskFull = routine.receive(() => Promise.reject(new Error('disco cheio')));
    await expect(diskFull).rejects.toThrow('disco cheio');
    expect(await receive(await openRoutine({ incoming: incomingAt(port) }))).toHaveLength(1);
  });

  it('só olha a caixa de novo depois do intervalo', async () => {
    let clock = 1_000_000;
    const { port, mailbox } = await closingLater(startMailbox([]));
    const routine = await openRoutine({ incoming: incomingAt(port) }, () => clock);
    await receive(routine);
    mailbox.addMessage('INBOX', { raw: withNote });
    clock += 9 * MINUTE;
    expect(await receive(routine)).toEqual([]);
    clock += MINUTE;
    expect(await receive(routine)).toHaveLength(1);
  });

  it('explica a senha errada e a pasta que não existe', async () => {
    const { port } = await closingLater(startMailbox([]));
    const incoming = { ...incomingAt(port), folder: 'Notas fiscais' };
    expect(await failureOf(receive(await openRoutine({ incoming })))).toContain(
      'Resposta do servidor',
    );
    await writeFile(join(folder, '.env'), 'EMAIL_SENHA=outra\n');
    const wrongPassword = receive(await openRoutine({ incoming: incomingAt(port) }));
    expect(await failureOf(wrongPassword)).toContain('recusou o usuário ou a senha');
  });
});

describe('senha do e-mail', () => {
  it('cria o .env vazio, pronto para preencher, e não mexe no que já existe', async () => {
    const secretsPath = join(folder, '.env');
    await rm(secretsPath);
    await expect(openRoutine({})).rejects.toThrow(MissingPasswordError);
    const secrets = await readFile(secretsPath, 'utf8');
    expect(secrets.endsWith('\nEMAIL_SENHA=\n')).toBe(true);

    await writeFile(secretsPath, secrets.replace('EMAIL_SENHA=', 'EMAIL_SENHA="abcd #1"'));
    await expect(openRoutine({})).resolves.toBeInstanceOf(MailRoutine);
    expect(await readFile(secretsPath, 'utf8')).toContain('EMAIL_SENHA="abcd #1"');
  });
});

describe('resumo por e-mail', () => {
  const email = { subject: 'Nota 18342', html: '<p>Chegou ção</p>', text: 'Chegou ção' };
  const outgoingAt = (port: number): NonNullable<MailSettings['outgoing']> => ({
    host: 'localhost',
    port,
    recipients: ['dono@exemplo.com', 'zefa@exemplo.com'],
  });
  const waiting = (): Promise<string[]> => readdir(join(folder, 'estado', 'resumos-para-enviar'));

  it('sai da fila para todos os destinatários, em texto e em página', async () => {
    const { delivered, port } = await closingLater(startPostOffice());
    const routine = await openRoutine({ outgoing: outgoingAt(port) });
    await routine.queue?.add('2026-12-29 nota 18342', email);
    expect(await routine.send()).toBe(1);
    expect(await waiting()).toEqual([]);
    expect(delivered).toHaveLength(1);
    expect(delivered[0]?.to).toEqual(['dono@exemplo.com', 'zefa@exemplo.com']);
    for (const expected of ['Subject: Nota 18342', 'text/plain', 'text/html']) {
      expect(delivered[0]?.raw).toContain(expected);
    }
  });

  it('sem conexão, espera na fila até conseguir', async () => {
    const nobodyHome = await openRoutine({ outgoing: outgoingAt(1) });
    await nobodyHome.queue?.add('nota', email);
    expect(await failureOf(nobodyHome.send())).toContain('tento de novo depois');
    expect(await waiting()).toEqual(['nota.json']);

    const { delivered, port } = await closingLater(startPostOffice());
    await (await openRoutine({ outgoing: outgoingAt(port) })).send();
    expect(delivered).toHaveLength(1);
    expect(await waiting()).toEqual([]);
  });

  it('quem não manda e-mail não junta fila', async () => {
    expect((await openRoutine({})).queue).toBeNull();
  });
});
