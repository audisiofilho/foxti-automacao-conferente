// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { useMemo } from 'react';
import { barsToPath, totalWidth } from '../../../src/barcodes/bars.ts';
import { encodeCode128 } from '../../../src/barcodes/code-128.ts';

/** O código de barras da chave de acesso é de verdade: um leitor lê direto da tela. */
export function KeyBarcode({ accessKey }: { accessKey: string }) {
  const { path, width } = useMemo(() => {
    const widths = encodeCode128(accessKey);
    return { path: barsToPath(widths, 1), width: totalWidth(widths) };
  }, [accessKey]);
  return (
    <svg
      className="key-barcode"
      viewBox={`0 0 ${width} 1`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      role="img"
      aria-label="Código de barras da chave de acesso"
    >
      <path d={path} />
    </svg>
  );
}
