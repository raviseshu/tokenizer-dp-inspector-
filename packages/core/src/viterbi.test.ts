import { describe, expect, it } from "vitest";
import { createVocabulary } from "./vocabLoader";
import { greedySegment, viterbiSegment } from "./viterbi";

describe("token segmentation", () => {
  const vocabulary = createVocabulary({
    un: -0.1,
    unhappy: -4,
    happy: -0.2,
    hap: -0.4,
    py: -0.4,
  });

  it("uses the highest-probability complete path and returns trellis data", () => {
    const result = viterbiSegment("unhappy", vocabulary);

    expect(result.tokens.map((token) => token.text)).toEqual(["un", "happy"]);
    expect(result.totalLogProbability).toBeCloseTo(-0.3);
    expect(result.scores).toHaveLength("unhappy".length + 1);
    expect(result.backpointers["unhappy".length]).toBe(2);
  });

  it("greedily chooses the longest available prefix", () => {
    const result = greedySegment("unhappy", vocabulary);

    expect(result.tokens.map((token) => token.text)).toEqual(["unhappy"]);
    expect(result.totalLogProbability).toBe(-4);
  });

  it("reports text that cannot be covered", () => {
    expect(() => viterbiSegment("unknown", vocabulary)).toThrow(/cannot be fully segmented/);
  });
});
