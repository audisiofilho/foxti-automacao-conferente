// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { MissingPasswordError, PASSWORD_KEY } from '../mail/mail-password.ts';
import { SettingsError } from '../settings/read-settings.ts';
import { confer, createSample, openFolder, watch } from './commands.ts';
import { ConsoleReport } from './console-report.ts';
import { AlreadyRunningError } from './instance-lock.ts';
import { NewStoreError, SETTINGS_NAME } from './store.ts';

const DEFAULT_FOLDER = 'loja';

const HELP = `Conferente: a nota fiscal do fornecedor vira estoque, preço e contas a pagar.

  npm run exemplo    monta uma loja de teste, com notas na pasta entrada
  npm run conferir   confere as notas da pasta entrada e termina
  npm run vigiar     fica de olho na pasta e confere cada nota que chegar
  npm run abrir      abre a pasta da loja

Outra pasta no lugar de "${DEFAULT_FOLDER}": npm run conferir -- --loja=C:\\MinhaLoja`;

const report = new ConsoleReport();

try {
  await runCommand();
} catch (error) {
  process.exitCode = 1;
  if (error instanceof NewStoreError) {
    report.line(`Criei a pasta da loja. Abra o arquivo ${error.settingsPath},`);
    report.line('preencha o nome e o CNPJ, salve e rode de novo.');
  } else if (error instanceof SettingsError) {
    report.line(`O arquivo ${SETTINGS_NAME} precisa de conserto:\n${error.message}`);
  } else if (error instanceof MissingPasswordError) {
    report.line(`Falta a senha do e-mail. Abra o arquivo ${error.secretsPath}`);
    report.line(`no Bloco de Notas, escreva a senha depois de ${PASSWORD_KEY}= e salve.`);
  } else if (error instanceof AlreadyRunningError) {
    report.line('Já há um Conferente aberto nesta loja. Use a janela que está aberta.');
  } else {
    throw error;
  }
}

async function runCommand(): Promise<void> {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { loja: { type: 'string', default: DEFAULT_FOLDER } },
  });
  const folder = resolve(values.loja);
  switch (positionals[0]) {
    case 'exemplo':
      return createSample(folder, report);
    case 'conferir':
      return confer(folder, report);
    case 'vigiar':
      return watch(folder, report);
    case 'abrir':
      openFolder(folder);
      return;
    default:
      report.line(HELP);
  }
}
