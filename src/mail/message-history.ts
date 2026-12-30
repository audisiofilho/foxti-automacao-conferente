// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { readFile } from 'node:fs/promises';
import { hasErrorCode, writeSafely } from '../store-folder/safe-write.ts';

const REMEMBERED_MESSAGES = 5000;

/** Mensagens já lidas. Vale para a caixa que não aceita marcação própria do programa. */
export class MessageHistory {
  readonly #path: string;
  readonly #ids: Set<string>;

  private constructor(path: string, ids: Iterable<string>) {
    this.#path = path;
    this.#ids = new Set(ids);
  }

  static async open(path: string): Promise<MessageHistory> {
    try {
      return new MessageHistory(path, JSON.parse(await readFile(path, 'utf8')) as string[]);
    } catch (error) {
      if (hasErrorCode(error, 'ENOENT')) return new MessageHistory(path, []);
      throw error;
    }
  }

  has(id: string): boolean {
    return this.#ids.has(id);
  }

  async add(id: string): Promise<void> {
    this.#ids.add(id);
    const recent = [...this.#ids].slice(-REMEMBERED_MESSAGES);
    await writeSafely(this.#path, JSON.stringify(recent));
  }
}
