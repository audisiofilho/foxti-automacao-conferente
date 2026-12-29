// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { cents, type Money } from './money.ts';

/**
 * Divide um valor na proporção dos pesos, sem perder nem inventar centavo: cada parte recebe os
 * centavos inteiros, e os que sobram vão, um a um, para quem ficou com a maior fração cortada.
 */
export function apportion(total: Money, weights: readonly number[]): Money[] {
  const totalWeight = weights.reduce((sum, weight) => sum + BigInt(weight), 0n);
  if (totalWeight === 0n) return weights.map(() => cents(0));

  const shares = weights.map((weight, position) => {
    const exact = BigInt(total) * BigInt(weight);
    return { position, cents: exact / totalWeight, cutFraction: exact % totalWeight };
  });
  let remaining = BigInt(total) - shares.reduce((sum, share) => sum + share.cents, 0n);

  const byLargestCut = [...shares].sort(
    (a, b) => Number(b.cutFraction - a.cutFraction) || a.position - b.position,
  );
  for (const share of byLargestCut) {
    if (remaining === 0n) break;
    share.cents += 1n;
    remaining -= 1n;
  }
  return shares.map((share) => cents(Number(share.cents)));
}
