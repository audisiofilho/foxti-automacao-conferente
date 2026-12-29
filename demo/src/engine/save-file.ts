// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
/** O navegador precisa de um tempo para começar a ler o endereço antes de ele ser desfeito. */
const TIME_TO_OPEN_MILLISECONDS = 60_000;

export function downloadWorkbook(content: Uint8Array): void {
  const link = document.createElement('a');
  link.href = temporaryAddress(new Blob([new Uint8Array(content)], { type: XLSX_TYPE }));
  link.download = 'Estoque.xlsx';
  link.click();
}

/** Abre em outra aba uma página gerada aqui, como a folha de etiquetas. */
export function openPage(html: string): void {
  window.open(temporaryAddress(new Blob([html], { type: 'text/html;charset=utf-8' })), '_blank');
}

function temporaryAddress(blob: Blob): string {
  const address = URL.createObjectURL(blob);
  setTimeout(() => {
    URL.revokeObjectURL(address);
  }, TIME_TO_OPEN_MILLISECONDS);
  return address;
}
