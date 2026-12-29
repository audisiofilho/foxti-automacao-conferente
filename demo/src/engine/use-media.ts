// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { useSyncExternalStore } from 'react';

/** Acompanha uma condição de tela, como movimento reduzido ou largura. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => {
        media.removeEventListener('change', onChange);
      };
    },
    () => window.matchMedia(query).matches,
  );
}

/** Abaixo disto a nota e as vias ficam uma embaixo da outra. A mesma medida está nos estilos. */
export const NARROW_SCREEN = '(max-width: 999px)';
export const PREFERS_STILL = '(prefers-reduced-motion: reduce)';
