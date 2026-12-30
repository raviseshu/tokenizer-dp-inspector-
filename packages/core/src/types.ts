export interface Vocabulary {
  readonly logProbabilities: ReadonlyMap<string, number>;
  readonly maxPieceLength: number;
}

export interface TokenSpan {
  readonly text: string;
  readonly start: number;
  readonly end: number;
  readonly logProbability: number;
}

export interface Segmentation {
  readonly tokens: readonly TokenSpan[];
  readonly totalLogProbability: number;
}

export interface ViterbiResult extends Segmentation {
  readonly scores: readonly number[];
  readonly backpointers: readonly (number | null)[];
}
