// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { STORE_FOLDERS } from '../store-folder/node-store-files.ts';
import { hasErrorCode } from '../store-folder/safe-write.ts';

const LOCK_NAME = 'aberto.txt';

/** Dois Conferentes na mesma loja se atropelariam, e dois cliques no atalho é o que mais acontece. */
export class AlreadyRunningError extends Error {
  override readonly name = 'AlreadyRunningError';
}

export function lockStore(folder: string): void {
  const path = join(folder, STORE_FOLDERS.state, LOCK_NAME);
  const owner = readOwner(path);
  if (owner !== null && owner !== process.pid && isRunning(owner)) throw new AlreadyRunningError();
  writeFileSync(path, String(process.pid));
  process.once('exit', () => {
    rmSync(path, { force: true });
  });
}

function readOwner(path: string): number | null {
  try {
    const pid = Number(readFileSync(path, 'utf8'));
    return Number.isInteger(pid) && pid > 0 ? pid : null;
  } catch (error) {
    if (hasErrorCode(error, 'ENOENT')) return null;
    throw error;
  }
}

/** O sinal 0 não encerra nada: só pergunta se o processo existe. */
function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return hasErrorCode(error, 'EPERM');
  }
}
