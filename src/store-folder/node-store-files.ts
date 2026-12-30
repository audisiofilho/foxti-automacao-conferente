// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { access, mkdir, readdir, readFile, rename, rm, stat } from 'node:fs/promises';
import { dirname, join, parse } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import type { LaunchOutputs, PendingLaunch, StoreFiles } from '../app/store-files.ts';
import { safeFileName } from '../app/archive-names.ts';
import type { EmailQueue } from '../mail/email-queue.ts';
import { hasErrorCode, writeSafely } from './safe-write.ts';
import { WorkbookFile } from './workbook-file.ts';

export const STORE_FOLDERS = {
  inbox: 'entrada',
  problems: 'com-problema',
  copies: 'copias',
  summaries: 'resumos',
  labels: 'etiquetas',
  state: '.conferente',
} as const;

export const WORKBOOK_NAME = 'Estoque.xlsx';
const PENDING_LAUNCH_NAME = 'nota-em-andamento.json';

/** Download pela metade, arquivo oculto e arquivo de trabalho do Office não são de ninguém ainda. */
const TEMPORARY_FILE = /^[.~]|\.(?:crdownload|part|tmp|download|novo)$/i;

/** Tempo para ver se o arquivo parou de crescer, no caso de a cópia para a pasta ainda estar indo. */
const SETTLING_MILLISECONDS = 250;

export class NodeStoreFiles implements StoreFiles {
  readonly #root: string;
  readonly #workbook: WorkbookFile;
  readonly #settlingMilliseconds: number;
  readonly #emailQueue: EmailQueue | null;

  /** Com fila de e-mail, cada resumo gravado também entra nela. */
  constructor(
    root: string,
    timestamp: () => string,
    options: { settlingMilliseconds?: number; emailQueue?: EmailQueue | null } = {},
  ) {
    this.#root = root;
    this.#settlingMilliseconds = options.settlingMilliseconds ?? SETTLING_MILLISECONDS;
    this.#emailQueue = options.emailQueue ?? null;
    this.#workbook = new WorkbookFile(
      join(root, WORKBOOK_NAME),
      join(root, STORE_FOLDERS.copies),
      timestamp,
    );
  }

  async listInbox(): Promise<string[]> {
    const before = await this.#inboxSizes();
    if (before.size === 0) return [];
    await wait(this.#settlingMilliseconds);
    const after = await this.#inboxSizes();
    return [...after]
      .filter(([name, size]) => before.get(name) === size)
      .map(([name]) => name)
      .sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
  }

  async readInvoice(inboxName: string): Promise<Uint8Array> {
    return new Uint8Array(await readFile(this.#inInbox(inboxName)));
  }

  readWorkbook(): Promise<Uint8Array | null> {
    return this.#workbook.read();
  }

  replaceWorkbook(content: Uint8Array): Promise<void> {
    return this.#workbook.replace(content);
  }

  savePendingLaunch(pending: PendingLaunch): Promise<void> {
    return writeSafely(this.#pendingLaunchPath, JSON.stringify(pending));
  }

  async readPendingLaunch(): Promise<PendingLaunch | null> {
    try {
      return JSON.parse(await readFile(this.#pendingLaunchPath, 'utf8')) as PendingLaunch;
    } catch (error) {
      if (hasErrorCode(error, 'ENOENT')) return null;
      throw error;
    }
  }

  clearPendingLaunch(): Promise<void> {
    return rm(this.#pendingLaunchPath, { force: true });
  }

  /** Põe na entrada um arquivo que veio por e-mail, sem cobrir outro de mesmo nome. */
  async addToInbox(fileName: string, content: Uint8Array): Promise<void> {
    const folder = join(this.#root, STORE_FOLDERS.inbox);
    await writeSafely(await freePath(folder, safeFileName(fileName) || 'nota.xml'), content);
  }

  async saveOutputs(outputs: LaunchOutputs): Promise<void> {
    const { baseName, subject, summaryHtml, summaryText, labelsHtml } = outputs;
    const summary = join(this.#root, STORE_FOLDERS.summaries, baseName);
    await writeSafely(`${summary}.html`, summaryHtml);
    await writeSafely(`${summary}.txt`, summaryText);
    if (labelsHtml !== null) {
      await writeSafely(join(this.#root, STORE_FOLDERS.labels, `${baseName}.html`), labelsHtml);
    }
    await this.#emailQueue?.add(baseName, { subject, html: summaryHtml, text: summaryText });
  }

  async archiveInvoice(inboxName: string, archivePath: string): Promise<void> {
    const destination = join(this.#root, archivePath);
    await mkdir(dirname(destination), { recursive: true });
    try {
      await rename(this.#inInbox(inboxName), destination);
    } catch (error) {
      if (!hasErrorCode(error, 'ENOENT')) throw error;
    }
  }

  async rejectInvoice(inboxName: string, explanation: string): Promise<void> {
    const destination = await freePath(join(this.#root, STORE_FOLDERS.problems), inboxName);
    await writeSafely(`${destination}.txt`, explanation);
    await rename(this.#inInbox(inboxName), destination);
  }

  get #pendingLaunchPath(): string {
    return join(this.#root, STORE_FOLDERS.state, PENDING_LAUNCH_NAME);
  }

  #inInbox(name: string): string {
    return join(this.#root, STORE_FOLDERS.inbox, name);
  }

  async #inboxSizes(): Promise<Map<string, number>> {
    const sizes = new Map<string, number>();
    const entries = await readdir(join(this.#root, STORE_FOLDERS.inbox), { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile() && !TEMPORARY_FILE.test(entry.name)) {
        sizes.set(entry.name, (await stat(this.#inInbox(entry.name))).size);
      }
    }
    return sizes;
  }
}

/** Não cobre um arquivo que já tenha o mesmo nome: numera, como o Windows faz. */
async function freePath(folder: string, fileName: string): Promise<string> {
  const { name, ext } = parse(fileName);
  for (let copy = 1; ; copy += 1) {
    const candidate = join(folder, copy === 1 ? fileName : `${name} (${copy})${ext}`);
    if (!(await exists(candidate))) return candidate;
  }
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}
