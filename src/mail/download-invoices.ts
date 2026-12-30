// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { buffer } from 'node:stream/consumers';
import { ImapFlow, type MessageStructureObject } from 'imapflow';
import {
  isLocalServer,
  SERVER_TIMEOUT_MILLISECONDS,
  type MailCredentials,
  type MailServer,
  type MailSettings,
} from './mail-settings.ts';
import type { MessageHistory } from './message-history.ts';

const TLS_PORT = 993;
const DAYS_TO_LOOK_BACK = 30;
const MILLISECONDS_IN_DAY = 86_400_000;
const LARGEST_ATTACHMENT_BYTES = 8 * 1024 * 1024;

/** Marca própria do programa. A mensagem continua na caixa, e continua não lida se estava. */
const READ_MARK = 'Conferente';

type SaveInvoice = (fileName: string, content: Uint8Array) => Promise<void>;

interface Attachment {
  part: string;
  fileName: string;
}

/** Baixa os XML das mensagens novas. Nunca apaga, move nem abre mensagem de ninguém. */
export async function downloadInvoices(
  incoming: NonNullable<MailSettings['incoming']>,
  credentials: MailCredentials,
  history: MessageHistory,
  save: SaveInvoice,
): Promise<number> {
  const client = connectTo(incoming, credentials);
  await client.connect();
  try {
    const lock = await client.getMailboxLock(incoming.folder);
    try {
      return await readNewMessages(client, history, save);
    } finally {
      lock.release();
    }
  } finally {
    await client.logout();
  }
}

function connectTo(server: MailServer, { user, password }: MailCredentials): ImapFlow {
  const secure = server.port === TLS_PORT;
  const client = new ImapFlow({
    host: server.host,
    port: server.port,
    secure,
    ...(secure || isLocalServer(server) ? {} : { doSTARTTLS: true }),
    auth: { user, pass: password },
    connectionTimeout: SERVER_TIMEOUT_MILLISECONDS,
    greetingTimeout: SERVER_TIMEOUT_MILLISECONDS,
    socketTimeout: SERVER_TIMEOUT_MILLISECONDS,
    logger: false,
  });
  // O erro já rejeita a operação em andamento. Sem isto, ele também derrubaria o programa.
  client.on('error', () => undefined);
  return client;
}

async function readNewMessages(
  client: ImapFlow,
  history: MessageHistory,
  save: SaveInvoice,
): Promise<number> {
  const mailbox = client.mailbox;
  if (!mailbox) return 0;
  const since = new Date(Date.now() - DAYS_TO_LOOK_BACK * MILLISECONDS_IN_DAY);
  const found = await client.search({ since, unKeyword: READ_MARK }, { uid: true });
  const idOf = (uid: number): string => `${mailbox.uidValidity}:${uid}`;
  if (!found) return 0;
  const newMessages = found.filter((uid) => !history.has(idOf(uid)));
  if (newMessages.length === 0) return 0;

  const canMark = mailbox.permanentFlags?.has('\\*') ?? false;
  const messages = await client.fetchAll(
    newMessages,
    { uid: true, bodyStructure: true },
    { uid: true },
  );
  let saved = 0;
  for (const { uid, bodyStructure } of messages) {
    for (const { part, fileName } of bodyStructure ? findInvoices(bodyStructure) : []) {
      const download = await client.download(String(uid), part, { uid: true });
      if (!download.content) continue;
      await save(fileName, new Uint8Array(await buffer(download.content)));
      saved += 1;
    }
    // Só depois de salvar: se cair a internet no meio, a mensagem é lida de novo.
    if (canMark) await client.messageFlagsAdd(String(uid), [READ_MARK], { uid: true });
    await history.add(idOf(uid));
  }
  return saved;
}

function findInvoices(node: MessageStructureObject): Attachment[] {
  const children = (node.childNodes ?? []).flatMap(findInvoices);
  const fileName = node.dispositionParameters?.filename ?? node.parameters?.name ?? '';
  const isXml = /\.xml$/i.test(fileName) || /\/xml$/i.test(node.type);
  const isTooLarge = (node.size ?? 0) > LARGEST_ATTACHMENT_BYTES;
  if (!isXml || isTooLarge) return children;
  return [...children, { part: node.part ?? '1', fileName: fileName || 'nota.xml' }];
}
