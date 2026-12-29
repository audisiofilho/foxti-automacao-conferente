// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { WorkbookProblem } from '../spreadsheet/workbook-problem.ts';
import type { Explanation } from './explanation.ts';

/** Explica o que impede a planilha de ser usada. Nada se perde: a nota espera na pasta. */
export function explainWorkbookProblem(problem: WorkbookProblem): Explanation {
  switch (problem.kind) {
    case 'not-a-workbook':
      return {
        title: 'Não consegui abrir a planilha',
        reason: 'O arquivo Estoque.xlsx está danificado ou não é uma planilha.',
        action:
          'Pegue a cópia mais nova na pasta copias e ponha no lugar dela, com o nome Estoque.xlsx.',
      };
    case 'old-or-protected':
      return {
        title: 'A planilha tem senha ou está no formato antigo',
        reason: 'O Conferente só lê o formato .xlsx, sem senha para abrir.',
        action: 'Abra no Excel, tire a senha e salve como Pasta de Trabalho do Excel (.xlsx).',
      };
    case 'missing-sheet':
      return {
        title: `Falta a aba ${problem.sheet}`,
        reason: 'Ela foi apagada ou mudou de nome.',
        action: `Volte o nome da aba para "${problem.sheet}", salve e feche a planilha.`,
      };
    case 'missing-column':
      return {
        title: `Falta a coluna ${problem.column}`,
        reason: `Não achei este título na aba ${problem.sheet}. A coluna foi apagada ou mudou de nome.`,
        action: `Volte o título para "${problem.column}", salve e feche a planilha.`,
      };
    case 'bad-cell':
      return {
        title: `Não entendi a célula ${problem.cell}`,
        reason: `Na aba ${problem.sheet}, a coluna ${problem.column} tem "${problem.text}" nesta célula.`,
        action: 'Corrija o valor da célula, salve e feche a planilha.',
      };
    case 'formula-in-the-way':
      return {
        title: `Há uma fórmula na célula ${problem.cell}`,
        reason: `O Conferente precisa escrever a coluna ${problem.column} da aba ${problem.sheet}, e não quis apagar a sua fórmula.`,
        action: 'Passe a fórmula para outra coluna, salve e feche a planilha.',
      };
    case 'row-in-the-way':
      return {
        title: `A linha ${problem.row} está ocupada`,
        reason: `Na aba ${problem.sheet}, há algo escrito logo abaixo da linha de totais, e a tabela precisa crescer.`,
        action: 'Passe o que está escrito ali para outro lugar, salve e feche a planilha.',
      };
    case 'repeated-code':
      return {
        title: `O código ${problem.code} aparece duas vezes`,
        reason: `Na aba ${problem.sheet}, ele está nas células ${problem.cells.join(' e ')}. Não dá para saber qual produto recebe a mercadoria.`,
        action: 'Mude um dos códigos ou apague a linha que sobra, salve e feche a planilha.',
      };
  }
}
