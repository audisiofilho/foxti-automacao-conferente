// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { useCallback } from 'react';

/** Conta para o estilo a altura do elemento, que o CSS sozinho não sabe. */
export function useMeasuredHeight(property: `--${string}`) {
  return useCallback(
    (element: HTMLElement | null) => {
      if (!element) return;
      const observer = new ResizeObserver(() => {
        element.style.setProperty(property, `${element.offsetHeight}px`);
      });
      observer.observe(element);
      return () => {
        observer.disconnect();
      };
    },
    [property],
  );
}
