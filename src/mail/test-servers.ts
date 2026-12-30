// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { AddressInfo } from 'node:net';
import { buffer } from 'node:stream/consumers';
import imapkit from 'imapkit';
import { SMTPServer } from 'smtp-server';

/** Servidores de e-mail de verdade, na memória, só para os testes. Nenhuma mensagem sai daqui. */

export const TEST_USER = 'loja@exemplo.com';
export const TEST_PASSWORD = 'senha-de-teste';

export interface TestAttachment {
  name: string;
  content: string;
}

export function composeMessage(subject: string, attachments: readonly TestAttachment[]): string {
  const parts = attachments.map(
    ({ name, content }) =>
      `--parte\r\nContent-Type: application/octet-stream; name="${name}"\r\n` +
      `Content-Disposition: attachment; filename="${name}"\r\nContent-Transfer-Encoding: base64\r\n\r\n` +
      `${Buffer.from(content).toString('base64')}\r\n`,
  );
  return (
    `From: fornecedor@exemplo.com\r\nTo: ${TEST_USER}\r\nSubject: ${subject}\r\n` +
    `Date: ${new Date().toUTCString()}\r\nMessage-ID: <${subject.length}@exemplo.com>\r\nMIME-Version: 1.0\r\n` +
    'Content-Type: multipart/mixed; boundary="parte"\r\n\r\n' +
    '--parte\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nSegue a nota.\r\n' +
    `${parts.join('')}--parte--\r\n`
  );
}

/** Caixa de entrada (IMAP). O servidor recusa cliente que fala fora do padrão. */
export async function startMailbox(messages: readonly string[]) {
  const server = imapkit({
    users: { [TEST_USER]: { password: TEST_PASSWORD } },
    storage: { INBOX: { messages: messages.map((raw) => ({ raw, internaldate: new Date() })) } },
  });
  await server.start(0);
  return {
    port: (server.address() as AddressInfo).port,
    mailbox: server.control,
    close: () => server.stop(),
  };
}

export interface DeliveredEmail {
  to: string[];
  raw: string;
}

/** Correio de saída (SMTP) que guarda o que recebeu em vez de entregar. */
export async function startPostOffice() {
  const delivered: DeliveredEmail[] = [];
  const server = new SMTPServer({
    disabledCommands: ['STARTTLS'],
    allowInsecureAuth: true,
    onAuth: ({ username, password }, _session, callback) => {
      const isRight = username === TEST_USER && password === TEST_PASSWORD;
      callback(
        isRight ? null : new Error('Senha errada'),
        isRight ? { user: TEST_USER } : undefined,
      );
    },
    onData: (stream, session, callback) => {
      void buffer(stream).then((content) => {
        const to = session.envelope.rcptTo.map(({ address }) => address);
        delivered.push({ to, raw: content.toString('utf8') });
        callback();
      });
    },
  });
  await new Promise<void>((resolve) => {
    server.listen(0, 'localhost', resolve);
  });
  return {
    port: (server.server.address() as AddressInfo).port,
    delivered,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          resolve();
        });
      }),
  };
}
