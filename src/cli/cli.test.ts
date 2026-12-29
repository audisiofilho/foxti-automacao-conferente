// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const PROGRAM = join(import.meta.dirname, 'main.ts');

let folder = '';
beforeEach(async () => {
  folder = join(await mkdtemp(join(tmpdir(), 'conferente cli ção ')), 'loja');
});
afterEach(() => rm(join(folder, '..'), { recursive: true, force: true }));

function run(...args: string[]): { text: string; exitCode: number | null } {
  const { stdout, stderr, status } = spawnSync(
    process.execPath,
    [PROGRAM, ...args, `--loja=${folder}`],
    { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } },
  );
  return { text: stdout + stderr, exitCode: status };
}

const filesIn = (name: string): string[] => readdirSync(join(folder, name));

describe('programa na linha de comando', () => {
  it('monta a loja de exemplo, confere as notas e, na segunda vez, não faz nada de novo', () => {
    expect(run('exemplo')).toMatchObject({ exitCode: 0 });
    expect(filesIn('entrada')).toHaveLength(10);

    const first = run('conferir');
    expect(first.exitCode).toBe(0);
    expect(first.text).toContain('4 notas entraram e 6 arquivos pararam.');
    expect(filesIn('entrada')).toEqual([]);
    const workbook = readFileSync(join(folder, 'Estoque.xlsx'));

    expect(run('conferir').text).toContain('A pasta entrada está vazia.');
    expect(readFileSync(join(folder, 'Estoque.xlsx')).equals(workbook)).toBe(true);
  });

  it('na primeira vez cria a pasta e pede o CNPJ', () => {
    const { text, exitCode } = run('conferir');
    expect(exitCode).toBe(1);
    expect(text).toContain('preencha o nome e o CNPJ');
    expect(run('conferir').text).toContain('Linha 7: em "nome", está em branco.');
  });

  it('não monta o exemplo por cima de uma loja de verdade', () => {
    run('conferir');
    const { text, exitCode } = run('exemplo');
    expect(exitCode).toBe(1);
    expect(text).toContain('Já existe uma loja');
    expect(existsSync(join(folder, 'Estoque.xlsx'))).toBe(false);
  });

  it('lê a configuração salva pelo Bloco de Notas antigo, em Windows-1252', async () => {
    run('exemplo');
    const path = join(folder, 'conferente.ini');
    await writeFile(path, Buffer.from(readFileSync(path, 'utf8'), 'latin1'));
    expect(run('conferir').text).toContain('Mercadinho Caçuá');
  });

  it('vigia a pasta, e um segundo Conferente na mesma loja não abre', async () => {
    run('exemplo');
    const watcher = spawn(process.execPath, [PROGRAM, 'vigiar', `--loja=${folder}`]);
    try {
      await vi.waitFor(
        () => {
          expect(filesIn('entrada')).toEqual([]);
        },
        { timeout: 15_000, interval: 100 },
      );
      expect(filesIn('resumos')).toHaveLength(8);
      expect(run('vigiar').text).toContain('Já há um Conferente aberto nesta loja.');
    } finally {
      watcher.kill();
    }
  }, 20_000);
});
