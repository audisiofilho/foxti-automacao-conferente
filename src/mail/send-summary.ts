// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { createHash } from 'node:crypto';
import { createTransport } from 'nodemailer';
import type { QueuedEmail } from './email-queue.ts';
import {
  isLocalServer,
  SERVER_TIMEOUT_MILLISECONDS,
  type MailCredentials,
  type MailSettings,
} from './mail-settings.ts';

const TLS_PORT = 465;

/** Manda um resumo para o dono, da conta da própria loja. */
export async function sendSummary(
  outgoing: NonNullable<MailSettings['outgoing']>,
  { user, password }: MailCredentials,
  email: QueuedEmail,
  name: string,
): Promise<void> {
  const secure = outgoing.port === TLS_PORT;
  const transport = createTransport({
    host: outgoing.host,
    port: outgoing.port,
    secure,
    requireTLS: !secure && !isLocalServer(outgoing),
    auth: { user, pass: password },
    connectionTimeout: SERVER_TIMEOUT_MILLISECONDS,
    greetingTimeout: SERVER_TIMEOUT_MILLISECONDS,
    socketTimeout: SERVER_TIMEOUT_MILLISECONDS,
  });
  await transport.sendMail({
    from: { name: 'Conferente', address: user },
    to: [...outgoing.recipients],
    subject: email.subject,
    text: email.text,
    html: email.html,
    // O mesmo resumo tem sempre o mesmo número: se sair duas vezes, o programa de e-mail junta.
    messageId: `<${createHash('sha256').update(name).digest('hex').slice(0, 32)}@conferente>`,
  });
}
