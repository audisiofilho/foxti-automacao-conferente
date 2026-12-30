// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { readdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { hasErrorCode, writeSafely } from '../store-folder/safe-write.ts';

export interface QueuedEmail {
  subject: string;
  html: string;
  text: string;
}

const EXTENSION = '.json';

/** Resumos esperando para sair. Sem internet, eles ficam aqui e vão quando ela voltar. */
export class EmailQueue {
  readonly #folder: string;

  constructor(folder: string) {
    this.#folder = folder;
  }

  async add(name: string, email: QueuedEmail): Promise<void> {
    await writeSafely(join(this.#folder, name + EXTENSION), JSON.stringify(email));
  }

  /** Tira da fila só depois que o envio deu certo. */
  async sendAll(send: (email: QueuedEmail, name: string) => Promise<void>): Promise<number> {
    const names = await this.#names();
    for (const name of names) {
      const path = join(this.#folder, name);
      await send(JSON.parse(await readFile(path, 'utf8')) as QueuedEmail, name);
      await rm(path);
    }
    return names.length;
  }

  async #names(): Promise<string[]> {
    try {
      return (await readdir(this.#folder)).filter((name) => name.endsWith(EXTENSION)).sort();
    } catch (error) {
      if (hasErrorCode(error, 'ENOENT')) return [];
      throw error;
    }
  }
}
