// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

export interface MailServer {
  host: string;
  port: number;
}

/** O e-mail da loja. A senha não está aqui: ela só existe no arquivo .env. */
export interface MailSettings {
  user: string;
  /** Caixa de onde vêm os XML (IMAP). Nulo se a loja só usa a pasta. */
  incoming: (MailServer & { folder: string; intervalMinutes: number }) | null;
  /** Por onde sai o resumo (SMTP). Nulo se a loja só lê na pasta resumos. */
  outgoing: (MailServer & { recipients: readonly string[] }) | null;
}

export interface MailCredentials {
  user: string;
  password: string;
}

/** Quanto esperar por um servidor que não responde. As notas da pasta não podem ficar paradas. */
export const SERVER_TIMEOUT_MILLISECONDS = 20_000;

/** Só um servidor deste mesmo computador pode ficar sem criptografia, e serve para os testes. */
export function isLocalServer({ host }: MailServer): boolean {
  return host === 'localhost' || host === '127.0.0.1';
}
