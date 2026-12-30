// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { readFile, writeFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { decodeText } from '../encoding/decode-text.ts';
import { hasErrorCode } from '../store-folder/safe-write.ts';

export const PASSWORD_KEY = 'EMAIL_SENHA';

const EMPTY_SECRETS = `# Senha do e-mail da loja. Ela só existe neste arquivo: não mande para ninguém.
# No Gmail, crie uma senha de aplicativo: https://support.google.com/mail/answer/185833
# Se a senha tiver espaço ou #, escreva entre aspas.
${PASSWORD_KEY}=
`;

/** O e-mail está ligado no conferente.ini, mas ninguém escreveu a senha no .env ainda. */
export class MissingPasswordError extends Error {
  override readonly name = 'MissingPasswordError';
  readonly secretsPath: string;

  constructor(secretsPath: string) {
    super(`Falta ${PASSWORD_KEY} em ${secretsPath}`);
    this.secretsPath = secretsPath;
  }
}

/** Se o arquivo não existe, deixa um pronto: no Windows, criar um ".env" à mão é difícil. */
export async function readMailPassword(secretsPath: string): Promise<string> {
  let secrets = '';
  try {
    secrets = decodeText(await readFile(secretsPath));
  } catch (error) {
    if (!hasErrorCode(error, 'ENOENT')) throw error;
    await writeFile(secretsPath, EMPTY_SECRETS);
  }
  const password = parseEnv(secrets)[PASSWORD_KEY];
  if (!password) throw new MissingPasswordError(secretsPath);
  return password;
}
