// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

/** Larguras em módulos, alternando barra e espaço, começando por barra. */
export type BarWidths = readonly number[];

export function totalWidth(widths: BarWidths): number {
  return widths.reduce((sum, width) => sum + width, 0);
}

/** Desenha as barras como um caminho de SVG, em que cada módulo tem uma unidade de largura. */
export function barsToPath(widths: BarWidths, height: number): string {
  let position = 0;
  let path = '';
  widths.forEach((width, index) => {
    const isBar = index % 2 === 0;
    if (isBar) path += `M${position} 0h${width}v${height}h-${width}z`;
    position += width;
  });
  return path;
}
