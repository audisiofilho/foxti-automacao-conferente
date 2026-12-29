// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import './own-invoice.css';

interface OwnInvoiceProps {
  isDisabled: boolean;
  onFile: (file: File) => void;
  children: ReactNode;
}

/** Para quem quer ver a própria nota: escolher o arquivo ou soltar em qualquer lugar da página. */
export function OwnInvoice({ isDisabled, onFile, children }: OwnInvoiceProps) {
  const input = useRef<HTMLInputElement>(null);
  const isDragging = useFileDrop(isDisabled ? null : onFile);
  return (
    <div className="own-invoice">
      <button
        type="button"
        className="link-button"
        disabled={isDisabled}
        onClick={() => input.current?.click()}
      >
        Usar um XML meu
      </button>
      {children}
      <p>Nota é documento sério: ela é lida aqui e não sai do seu aparelho.</p>
      <input
        ref={input}
        type="file"
        accept=".xml,text/xml,application/xml"
        aria-label="Escolher o XML de uma nota"
        className="visually-hidden"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = '';
        }}
      />
      {isDragging && <p className="own-invoice__drop">Solte o XML da nota</p>}
    </div>
  );
}

function useFileDrop(onFile: ((file: File) => void) | null): boolean {
  const [isDragging, setIsDragging] = useState(false);
  useEffect(() => {
    if (!onFile) return;
    const hover = (event: DragEvent): void => {
      if (!event.dataTransfer?.types.includes('Files')) return;
      event.preventDefault();
      setIsDragging(true);
    };
    const leave = (event: DragEvent): void => {
      if (event.relatedTarget === null) setIsDragging(false);
    };
    const drop = (event: DragEvent): void => {
      const file = event.dataTransfer?.files[0];
      setIsDragging(false);
      if (!file) return;
      event.preventDefault();
      onFile(file);
    };
    window.addEventListener('dragover', hover);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragover', hover);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
    };
  }, [onFile]);
  return isDragging;
}
