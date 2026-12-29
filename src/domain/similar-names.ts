// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { Product } from './product.ts';

const MINIMUM_SIMILARITY = 0.6;
const PACK_SIZE_WORD = /^\d+([.,]\d+)?(KG|G|L|ML|M|UN)?$/;

/**
 * Procura um produto da loja com nome parecido. Serve só para sugerir: juntar dois produtos por
 * nome é decisão de gente.
 */
export function findSimilarProduct(name: string, products: readonly Product[]): Product | null {
  let best: Product | null = null;
  let bestScore = 0;
  for (const product of products) {
    const score = nameSimilarity(name, product.name);
    if (score > bestScore) [best, bestScore] = [product, score];
  }
  return bestScore >= MINIMUM_SIMILARITY ? best : null;
}

/** De 0 a 1: palavras em comum sobre o total. Tamanho diferente (1KG e 5KG) é outro produto. */
export function nameSimilarity(a: string, b: string): number {
  const [first, second] = [wordsOf(a), wordsOf(b)];
  if (packSizeOf(first) !== packSizeOf(second)) return 0;
  const shared = [...first].filter((word) => second.has(word)).length;
  return (2 * shared) / (first.size + second.size);
}

function wordsOf(name: string): Set<string> {
  const plain = name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toUpperCase()
    .replace(/(\d)\s+(KG|G|L|ML)\b/g, '$1$2');
  return new Set(plain.split(/[^A-Z0-9,.]+/).filter((word) => word.length > 1));
}

function packSizeOf(words: Set<string>): string {
  return [...words].filter((word) => PACK_SIZE_WORD.test(word)).join(' ');
}
