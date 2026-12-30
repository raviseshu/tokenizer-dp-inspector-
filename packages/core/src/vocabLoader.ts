import { readFile } from "node:fs/promises";
import type { Vocabulary } from "./types";

export function createVocabulary(
  entries: Readonly<Record<string, number>>,
): Vocabulary {
  const logProbabilities = new Map<string, number>();

  for (const [piece, logProbability] of Object.entries(entries)) {
    if (piece.length === 0) {
      throw new Error("Vocabulary pieces must not be empty.");
    }
    if (!Number.isFinite(logProbability)) {
      throw new Error(`Log-probability for "${piece}" must be a finite number.`);
    }
    logProbabilities.set(piece, logProbability);
  }

  if (logProbabilities.size === 0) {
    throw new Error("Vocabulary must contain at least one piece.");
  }

  return {
    logProbabilities,
    maxPieceLength: Math.max(...Array.from(logProbabilities.keys(), (piece) => piece.length)),
  };
}

export async function loadVocabulary(path: string): Promise<Vocabulary> {
  let contents: string;
  try {
    contents = await readFile(path, "utf8");
  } catch (error) {
    throw new Error(`Unable to read vocabulary at "${path}".`, { cause: error });
  }

  let entries: unknown;
  try {
    entries = JSON.parse(contents);
  } catch (error) {
    throw new Error(`Vocabulary at "${path}" is not valid JSON.`, { cause: error });
  }

  if (entries === null || typeof entries !== "object" || Array.isArray(entries)) {
    throw new Error("Vocabulary JSON must be an object mapping pieces to log-probabilities.");
  }

  return createVocabulary(entries as Record<string, number>);
}
