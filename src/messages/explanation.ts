// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

/** Toda parada do Conferente responde a três perguntas: o que é, o que houve e o que fazer. */
export interface Explanation {
  title: string;
  reason: string;
  action: string;
}

export function explanationToText({ title, reason, action }: Explanation): string {
  return `${title}\n\nO que houve\n${reason}\n\nO que fazer\n${action}\n`;
}
