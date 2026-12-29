// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

/** O que impede o Conferente de usar a planilha. A nota espera na pasta até a loja arrumar. */
export type WorkbookProblem =
  | { kind: 'not-a-workbook' }
  | { kind: 'old-or-protected' }
  | { kind: 'missing-sheet'; sheet: string }
  | { kind: 'missing-column'; sheet: string; column: string }
  | { kind: 'bad-cell'; sheet: string; cell: string; column: string; text: string }
  | { kind: 'formula-in-the-way'; sheet: string; cell: string; column: string }
  | { kind: 'row-in-the-way'; sheet: string; row: number }
  | { kind: 'repeated-code'; sheet: string; code: string; cells: readonly string[] };

export class WorkbookProblemError extends Error {
  override readonly name = 'WorkbookProblemError';
  readonly problem: WorkbookProblem;

  constructor(problem: WorkbookProblem) {
    super(`Planilha com problema: ${problem.kind}`);
    this.problem = problem;
  }
}
