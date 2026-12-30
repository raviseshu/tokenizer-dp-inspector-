# Tokenizer & Subword DP Inspector 🧩⚡

Visualize how LLMs split your text and code into tokens — compare Greedy, BPE, and Viterbi DP (Unigram) segmentations right inside VS Code.

Tokenizer & Subword DP Inspector is a lightweight, local-first GitHub project and VS Code extension that exposes the hidden Dynamic Programming behind subword tokenization. Select any text or code in your editor to inspect exact token boundaries, log-probability scores, and alternative splits side by side.

## 💡 Why Build This Repo?

Developers constantly ask why an LLM miscounted characters, broke a variable name, or burned more tokens than expected. Most tools only show a final token count — not *why* the tokenizer chose that split.

This repository packages two things in one clean TypeScript monorepo:

- `packages/core`: A pure TypeScript implementation of Viterbi DP Unigram segmentation (plus greedy longest-match comparison) with zero VS Code dependencies.
- `packages/vscode`: A thin VS Code extension that highlights token boundaries inline and renders the DP path scores in a side panel.

## ✨ Key Features

- **Viterbi DP vs. Greedy Diff**: Highlights where optimal log-probability DP (`["un", "happy"]`) beats naive longest-match greedy splitting (`["unhappy"]`).
- **Inline Token Boundary Decorations**: Color-codes alternating tokens directly inside the active editor or highlighted selection.
- **Step-by-Step DP Trellis View**: Inspect `dp[i]` cumulative log-probabilities and backpointers for any short word or identifier.
- **Offline & Zero API Calls**: Works completely locally with custom JSON vocabularies (no cloud keys or Python runtime required).
- **Standalone CLI Mode**: Pipe strings or prompt files in CI to audit token efficiency and unexpected fragmentation.

## 🏗️ Recommended Monorepo Structure

```
tokenizer-dp-inspector/
├── packages/
│   ├── core/                    # Pure TypeScript DP engine (unit-tested with Vitest)
│   │   ├── viterbi.ts           # O(n * L) Unigram DP & backpointer reconstruction
│   │   ├── greedy.ts            # Longest-match baseline for comparison
│   │   └── vocabLoader.ts       # Loads custom JSON / SentencePiece-style vocabs
│   └── vscode/                  # Thin VS Code Extension layer
│       ├── extension.ts         # Lazy activation & command registration
│       ├── decorators.ts        # Alternating color highlights for token spans
│       └── trellisPanel.ts      # Webview panel showing DP scores & token breakdown
├── examples/
│   ├── sample-vocab.json        # Starter vocabulary with log-probabilities
│   └── edge-cases.txt           # CamelCase, Unicode, numbers, and code snippets
└── package.json
```

## 🚀 Quick Start (Local Development)

```bash
# 1. Clone the repository
git clone https://github.com/raviseshu/tokenizer-dp-inspector-.git
cd tokenizer-dp-inspector

# 2. Install dependencies
npm install

# 3. Run unit tests for the Viterbi DP core engine
npm test

# 4. Build the VS Code extension
npm run build
```

Press **F5** in VS Code to launch an Extension Development Host window with `examples/edge-cases.txt` ready to inspect.

## ⌨️ VS Code Commands

| Command | Description |
| --- | --- |
| `Tokenizer DP: Inspect Selection` | Highlights token splits and shows total log-probability for the selected text. |
| `Tokenizer DP: Compare Greedy vs Viterbi` | Opens a side-by-side breakdown showing where DP finds a higher-probability split. |
| `Tokenizer DP: Load Custom Vocab` | Selects a local JSON vocabulary (`piece -> log_prob`) for inspection. |
| `Tokenizer DP: Clear Highlights` | Removes inline token boundary decorations from the editor. |

## ⚙️ Configuration

Add these options to `.vscode/settings.json`:

```json
{
  "tokenizerDp.vocabPath": "./examples/sample-vocab.json",
  "tokenizerDp.maxPieceLength": 20,
  "tokenizerDp.showLogProbInHover": true,
  "tokenizerDp.highlightStyle": "subtle"
}
```

## 🗺️ Roadmap

- [x] Space-clean `O(n · L)` Viterbi DP Unigram segmenter
- [ ] Inline VS Code token boundary highlighter
- [ ] N-best (top-k) segmentation mode for subword regularization
- [ ] Byte/character fallback for out-of-vocabulary Unicode symbols
- [ ] Side-by-side BPE merge-order comparison view

## 📄 License

Distributed under the MIT License.
