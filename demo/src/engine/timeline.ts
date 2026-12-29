// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

/** A conferência em passos: um por item, depois o total, os boletos e o carimbo. */
const CLOSING_STEPS = ['total', 'bills', 'stamp'] as const;
export type ClosingStep = (typeof CLOSING_STEPS)[number];

const LONGEST_ITEM_MILLISECONDS = 650;
/** Nota de sessenta itens não pode levar um minuto: a caneta anda mais depressa. */
const ALL_ITEMS_MILLISECONDS = 3600;
const CLOSING_MILLISECONDS: Readonly<Record<ClosingStep, number>> = {
  total: 450,
  bills: 450,
  stamp: 1500,
};

export interface Timeline {
  itemCount: number;
  totalSteps: number;
}

export function createTimeline(itemCount: number): Timeline {
  return { itemCount, totalSteps: itemCount + CLOSING_STEPS.length };
}

export function isItemDone(step: number, position: number): boolean {
  return step > position;
}

export function isClosingDone(timeline: Timeline, step: number, closing: ClosingStep): boolean {
  return step > timeline.itemCount + CLOSING_STEPS.indexOf(closing);
}

/** Quanto dura o passo que está acontecendo, sabendo quantos já terminaram. */
export function stepDuration({ itemCount }: Timeline, step: number): number {
  const closing = CLOSING_STEPS[step - itemCount];
  return closing
    ? CLOSING_MILLISECONDS[closing]
    : Math.min(LONGEST_ITEM_MILLISECONDS, ALL_ITEMS_MILLISECONDS / itemCount);
}
