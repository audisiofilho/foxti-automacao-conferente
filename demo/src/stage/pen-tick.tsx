// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

/** Três jeitos do mesmo tique. Mão nenhuma repete o traço igual. */
const STROKES = [
  'M3 15.5C5 17.5 7.5 21 9.2 24.4 13.5 15.6 19 8.6 27.5 2.6',
  'M2.6 13.8C5.4 16 8 19.6 9.6 23.8 12.8 16.4 18.8 9 26.8 4',
  'M3.4 16.6C5.2 18 7 20.8 8.6 24.6 13 16 19.8 7.4 28 3.4',
];

interface PenTickProps {
  isDone: boolean;
  variant: number;
}

export function PenTick({ isDone, variant }: PenTickProps) {
  return (
    <svg className="tick" data-done={isDone} viewBox="0 0 30 27" aria-hidden="true">
      <path d={STROKES[variant % STROKES.length]} pathLength={1} />
    </svg>
  );
}
