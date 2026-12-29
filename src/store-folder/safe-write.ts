// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { mkdir, open, rename } from 'node:fs/promises';
import { dirname } from 'node:path';

const TEMPORARY_SUFFIX = '.novo';

/**
 * Grava em um arquivo ao lado, espera o disco confirmar e só então troca. Quem abrir vai ver o
 * arquivo velho inteiro ou o novo inteiro, nunca um pedaço.
 */
export async function writeSafely(path: string, content: Uint8Array | string): Promise<void> {
  const temporaryPath = await writeTemporary(path, content);
  await rename(temporaryPath, path);
}

export async function writeTemporary(path: string, content: Uint8Array | string): Promise<string> {
  await mkdir(dirname(path), { recursive: true });
  const temporaryPath = path + TEMPORARY_SUFFIX;
  const file = await open(temporaryPath, 'w');
  try {
    await file.writeFile(content);
    await file.sync();
  } finally {
    await file.close();
  }
  return temporaryPath;
}

export function hasErrorCode(error: unknown, ...codes: string[]): boolean {
  return error instanceof Error && 'code' in error && codes.includes(String(error.code));
}
