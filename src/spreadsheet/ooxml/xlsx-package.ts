// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';
import { WorkbookProblemError } from '../workbook-problem.ts';

const ZIP_SIGNATURE = [0x50, 0x4b];
/** Formato antigo (.xls) e planilha com senha para abrir começam assim. */
const COMPOUND_FILE_SIGNATURE = [0xd0, 0xcf];

/** Data fixa dentro do zip, para o mesmo conteúdo gerar sempre os mesmos bytes. */
const FIXED_DATE = new Date('2026-01-01T12:00:00Z');

/**
 * O .xlsx é um zip de arquivos XML. Aqui só se troca o que muda: gráfico, imagem, comentário,
 * tabela dinâmica e tudo o que o Conferente não conhece saem como entraram, byte por byte.
 */
export class XlsxPackage {
  readonly #parts: Map<string, Uint8Array>;

  constructor(parts: Iterable<readonly [string, Uint8Array]>) {
    this.#parts = new Map(parts);
  }

  static open(content: Uint8Array): XlsxPackage {
    if (startsWith(content, COMPOUND_FILE_SIGNATURE)) {
      throw new WorkbookProblemError({ kind: 'old-or-protected' });
    }
    if (!startsWith(content, ZIP_SIGNATURE)) {
      throw new WorkbookProblemError({ kind: 'not-a-workbook' });
    }
    try {
      return new XlsxPackage(Object.entries(unzipSync(content)));
    } catch {
      throw new WorkbookProblemError({ kind: 'not-a-workbook' });
    }
  }

  get partNames(): string[] {
    return [...this.#parts.keys()];
  }

  has(path: string): boolean {
    return this.#parts.has(path);
  }

  readText(path: string): string {
    const part = this.#parts.get(path);
    if (!part) throw new WorkbookProblemError({ kind: 'not-a-workbook' });
    return strFromU8(part);
  }

  writeText(path: string, text: string): void {
    this.#parts.set(path, strToU8(text));
  }

  remove(path: string): void {
    this.#parts.delete(path);
  }

  toBytes(): Uint8Array {
    const files: Zippable = {};
    for (const [path, content] of this.#parts) files[path] = [content, { mtime: FIXED_DATE }];
    return zipSync(files);
  }
}

function startsWith(content: Uint8Array, signature: readonly number[]): boolean {
  return signature.every((byte, position) => content[position] === byte);
}
