// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { decodeText } from '../encoding/decode-text.ts';
import { readSettings, type ConferenteSettings } from '../settings/read-settings.ts';
import { settingsTemplate } from '../settings/settings-template.ts';
import { MailRoutine } from '../mail/mail-routine.ts';
import { hasErrorCode } from '../store-folder/safe-write.ts';
import { NodeStoreFiles, STORE_FOLDERS } from '../store-folder/node-store-files.ts';
import { timestamp } from '../app/clock.ts';

export const SETTINGS_NAME = 'conferente.ini';

export interface OpenStore {
  folder: string;
  settings: ConferenteSettings;
  files: NodeStoreFiles;
  /** Nulo quando a loja não usa e-mail. */
  mail: MailRoutine | null;
}

/** A pasta ainda não é de nenhuma loja. O Conferente deixa o arquivo pronto para preencher. */
export class NewStoreError extends Error {
  override readonly name = 'NewStoreError';
  readonly settingsPath: string;

  constructor(settingsPath: string) {
    super(`Preencha ${settingsPath}`);
    this.settingsPath = settingsPath;
  }
}

export async function openStore(folder: string): Promise<OpenStore> {
  const settingsPath = join(folder, SETTINGS_NAME);
  let text: string;
  try {
    text = decodeText(await readFile(settingsPath));
  } catch (error) {
    if (!hasErrorCode(error, 'ENOENT')) throw error;
    await createFolders(folder);
    await writeFile(
      settingsPath,
      settingsTemplate({ name: '', taxId: '', acceptsTestInvoices: false }),
    );
    throw new NewStoreError(settingsPath);
  }
  const settings = readSettings(text);
  await createFolders(folder);
  const mail =
    settings.mail &&
    (await MailRoutine.open({
      settings: settings.mail,
      storeFolder: folder,
      stateFolder: join(folder, STORE_FOLDERS.state),
    }));
  const files = new NodeStoreFiles(folder, () => timestamp(), { emailQueue: mail?.queue ?? null });
  return { folder, settings, files, mail };
}

export async function createFolders(folder: string): Promise<void> {
  for (const name of Object.values(STORE_FOLDERS)) {
    await mkdir(join(folder, name), { recursive: true });
  }
}
