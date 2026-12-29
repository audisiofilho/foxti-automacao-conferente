// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { copyFile, mkdir, open, readdir, readFile, rename, rm, stat } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { WorkbookBusyError } from '../app/store-files.ts';
import { hasErrorCode, writeTemporary } from './safe-write.ts';

/** Códigos que o Windows dá para arquivo aberto em outro programa. */
const LOCKED_CODES = ['EBUSY', 'EPERM', 'EACCES'];
const KEPT_COPIES = 60;

/**
 * O arquivo Estoque.xlsx no disco. Lembra como ele estava na leitura: se a loja salvar por cima
 * enquanto a nota é conferida, a troca é recusada e a conferência recomeça com o que ela mudou.
 */
export class WorkbookFile {
  readonly #path: string;
  readonly #copiesFolder: string;
  readonly #timestamp: () => string;
  #versionRead: string | null = null;

  constructor(path: string, copiesFolder: string, timestamp: () => string) {
    this.#path = path;
    this.#copiesFolder = copiesFolder;
    this.#timestamp = timestamp;
  }

  async read(): Promise<Uint8Array | null> {
    await this.#refuseIfOpen();
    this.#versionRead = await this.#currentVersion();
    return this.#versionRead === null ? null : new Uint8Array(await readFile(this.#path));
  }

  async replace(content: Uint8Array): Promise<void> {
    await this.#refuseIfOpen();
    if ((await this.#currentVersion()) !== this.#versionRead) {
      throw new WorkbookBusyError('A planilha mudou durante a conferência.');
    }
    const temporaryPath = await writeTemporary(this.#path, content);
    if (this.#versionRead !== null) await this.#keepCopy();
    try {
      await rename(temporaryPath, this.#path);
    } catch (error) {
      await rm(temporaryPath, { force: true });
      if (hasErrorCode(error, ...LOCKED_CODES)) throw new WorkbookBusyError('Planilha aberta.');
      throw error;
    }
    this.#versionRead = await this.#currentVersion();
  }

  async #keepCopy(): Promise<void> {
    await mkdir(this.#copiesFolder, { recursive: true });
    await copyFile(this.#path, join(this.#copiesFolder, `Estoque ${this.#timestamp()}.xlsx`));
    const copies = (await readdir(this.#copiesFolder))
      .filter((name) => /^Estoque \d{4}-\d{2}-\d{2} .*\.xlsx$/.test(name))
      .sort();
    for (const oldCopy of copies.slice(0, -KEPT_COPIES)) {
      await rm(join(this.#copiesFolder, oldCopy), { force: true });
    }
  }

  async #currentVersion(): Promise<string | null> {
    try {
      const { mtimeMs, size } = await stat(this.#path);
      return `${mtimeMs}-${size}`;
    } catch (error) {
      if (hasErrorCode(error, 'ENOENT')) return null;
      throw error;
    }
  }

  async #refuseIfOpen(): Promise<void> {
    const isOpen =
      process.platform === 'win32' ? await this.#isLockedByWindows() : await this.#hasLockFile();
    if (isOpen) throw new WorkbookBusyError('Planilha aberta.');
  }

  async #isLockedByWindows(): Promise<boolean> {
    try {
      await (await open(this.#path, 'r+')).close();
      return false;
    } catch (error) {
      if (hasErrorCode(error, 'ENOENT')) return false;
      if (hasErrorCode(error, ...LOCKED_CODES)) return true;
      throw error;
    }
  }

  /** No Mac e no Linux o arquivo aberto não fica preso, mas Excel e LibreOffice deixam um aviso. */
  async #hasLockFile(): Promise<boolean> {
    const name = basename(this.#path);
    const lockNames = new Set([`~$${name}`, `.~lock.${name}#`]);
    try {
      return (await readdir(dirname(this.#path))).some((entry) => lockNames.has(entry));
    } catch (error) {
      if (hasErrorCode(error, 'ENOENT')) return false;
      throw error;
    }
  }
}
