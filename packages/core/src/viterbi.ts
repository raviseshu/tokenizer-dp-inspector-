import type { Segmentation, TokenSpan, Vocabulary, ViterbiResult } from "./types";

export function viterbiSegment(text: string, vocabulary: Vocabulary): ViterbiResult {
  const length = text.length;
  const scores = Array<number>(length + 1).fill(Number.NEGATIVE_INFINITY);
  const backpointers = Array<number | null>(length + 1).fill(null);
  scores[0] = 0;

  for (let end = 1; end <= length; end += 1) {
    const firstStart = Math.max(0, end - vocabulary.maxPieceLength);
    for (let start = firstStart; start < end; start += 1) {
      if (!Number.isFinite(scores[start])) {
        continue;
      }

      const piece = text.slice(start, end);
      const logProbability = vocabulary.logProbabilities.get(piece);
      if (logProbability === undefined) {
        continue;
      }

      const candidate = scores[start] + logProbability;
      if (candidate > scores[end]) {
        scores[end] = candidate;
        backpointers[end] = start;
      }
    }
  }

  if (!Number.isFinite(scores[length])) {
    throw new Error(`Text cannot be fully segmented by the vocabulary: "${text}".`);
  }

  const tokens: TokenSpan[] = [];
  let end = length;
  while (end > 0) {
    const start = backpointers[end];
    if (start === null) {
      throw new Error(`Unable to reconstruct segmentation for "${text}".`);
    }
    const piece = text.slice(start, end);
    tokens.unshift({
      text: piece,
      start,
      end,
      logProbability: vocabulary.logProbabilities.get(piece)!,
    });
    end = start;
  }

  return { tokens, totalLogProbability: scores[length], scores, backpointers };
}

export function greedySegment(text: string, vocabulary: Vocabulary): Segmentation {
  const tokens: TokenSpan[] = [];
  let start = 0;

  while (start < text.length) {
    const limit = Math.min(text.length, start + vocabulary.maxPieceLength);
    let matchEnd = limit;
    while (matchEnd > start) {
      const piece = text.slice(start, matchEnd);
      if (vocabulary.logProbabilities.has(piece)) {
        break;
      }
      matchEnd -= 1;
    }

    if (matchEnd === start) {
      throw new Error(`Text cannot be fully segmented by the vocabulary: "${text}".`);
    }

    const piece = text.slice(start, matchEnd);
    tokens.push({
      text: piece,
      start,
      end: matchEnd,
      logProbability: vocabulary.logProbabilities.get(piece)!,
    });
    start = matchEnd;
  }

  return {
    tokens,
    totalLogProbability: tokens.reduce((sum, token) => sum + token.logProbability, 0),
  };
}
