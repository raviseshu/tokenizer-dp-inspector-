#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { greedySegment, loadVocabulary, viterbiSegment } from "@tokenizer-dp/core";

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const vocabIndex = args.indexOf("--vocab");
  const vocabPath = vocabIndex >= 0 ? args[vocabIndex + 1] : undefined;
  const textArgs = args.filter((arg, index) => arg !== "--vocab" && index !== vocabIndex + 1);
  const inputPath = textArgs[0];

  if (!vocabPath || !inputPath) {
    throw new Error('Usage: tokenizer-dp <text-or-file> --vocab <vocabulary.json>');
  }

  const text = inputPath === "-" ? await readStdin() : await readFile(inputPath, "utf8");
  const vocabulary = await loadVocabulary(vocabPath);
  const viterbi = viterbiSegment(text.trimEnd(), vocabulary);
  const greedy = greedySegment(text.trimEnd(), vocabulary);
  console.log(JSON.stringify({ viterbi, greedy }, null, 2));
}

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf8");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
