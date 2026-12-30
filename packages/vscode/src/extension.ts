import * as vscode from "vscode";
import { greedySegment, loadVocabulary, viterbiSegment, type TokenSpan } from "@tokenizer-dp/core";

const decorations: vscode.TextEditorDecorationType[] = [
  vscode.window.createTextEditorDecorationType({
    backgroundColor: new vscode.ThemeColor("editor.wordHighlightBackground"),
    border: "1px solid",
    borderColor: new vscode.ThemeColor("editor.wordHighlightBorder"),
  }),
  vscode.window.createTextEditorDecorationType({
    backgroundColor: new vscode.ThemeColor("editor.selectionHighlightBackground"),
    border: "1px solid",
    borderColor: new vscode.ThemeColor("editor.selectionHighlightBorder"),
  }),
];

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(...decorations);
  context.subscriptions.push(
    vscode.commands.registerCommand("tokenizerDp.inspectSelection", inspectSelection),
    vscode.commands.registerCommand("tokenizerDp.compare", compareSegmentations),
    vscode.commands.registerCommand("tokenizerDp.loadVocabulary", loadCustomVocabulary),
    vscode.commands.registerCommand("tokenizerDp.clearHighlights", clearHighlights),
  );
}

async function inspectSelection(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    return;
  }
  const text = selectedText(editor);
  if (!text) {
    void vscode.window.showInformationMessage("Select text to inspect its tokenization.");
    return;
  }

  try {
    const result = viterbiSegment(text, await getVocabulary());
    applyDecorations(editor, editor.selection, result.tokens);
    void vscode.window.showInformationMessage(
      `${result.tokens.map((token) => token.text).join(" | ")} (log-probability ${result.totalLogProbability.toFixed(3)})`,
    );
  } catch (error) {
    showError(error);
  }
}

async function compareSegmentations(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    return;
  }
  const text = selectedText(editor);
  if (!text) {
    void vscode.window.showInformationMessage("Select text to compare its tokenizations.");
    return;
  }

  try {
    const vocabulary = await getVocabulary();
    const viterbi = viterbiSegment(text, vocabulary);
    const greedy = greedySegment(text, vocabulary);
    const panel = vscode.window.createWebviewPanel(
      "tokenizerDpComparison",
      "Tokenizer DP Comparison",
      vscode.ViewColumn.Beside,
      {},
    );
    panel.webview.html = comparisonHtml(text, greedy.tokens, viterbi.tokens, viterbi.scores);
    applyDecorations(editor, editor.selection, viterbi.tokens);
  } catch (error) {
    showError(error);
  }
}

async function loadCustomVocabulary(): Promise<void> {
  const file = await vscode.window.showOpenDialog({
    canSelectMany: false,
    filters: { "JSON vocabulary": ["json"] },
    openLabel: "Load Vocabulary",
  });
  if (!file?.[0]) {
    return;
  }
  await vscode.workspace.getConfiguration("tokenizerDp").update(
    "vocabPath",
    vscode.workspace.asRelativePath(file[0]),
    vscode.ConfigurationTarget.Workspace,
  );
  void vscode.window.showInformationMessage(`Loaded vocabulary: ${file[0].fsPath}`);
}

function clearHighlights(): void {
  const editor = vscode.window.activeTextEditor;
  if (editor) {
    for (const decoration of decorations) {
      editor.setDecorations(decoration, []);
    }
  }
}

function selectedText(editor: vscode.TextEditor): string {
  return editor.document.getText(editor.selection);
}

async function getVocabulary() {
  const configuredPath = vscode.workspace.getConfiguration("tokenizerDp").get<string>("vocabPath");
  const path = configuredPath
    ? vscode.Uri.joinPath(vscode.workspace.workspaceFolders?.[0]?.uri ?? vscode.Uri.file(""), configuredPath).fsPath
    : vscode.Uri.joinPath(vscode.Uri.file(__dirname), "../../../examples/sample-vocab.json").fsPath;
  return loadVocabulary(path);
}

function applyDecorations(
  editor: vscode.TextEditor,
  selection: vscode.Selection,
  tokens: readonly TokenSpan[],
): void {
  const rangeStart = editor.document.offsetAt(selection.start);
  const ranges = decorations.map(() => [] as vscode.DecorationOptions[]);
  tokens.forEach((token, index) => {
    const range = new vscode.Range(
      editor.document.positionAt(rangeStart + token.start),
      editor.document.positionAt(rangeStart + token.end),
    );
    const hover = vscode.workspace.getConfiguration("tokenizerDp").get<boolean>("showLogProbInHover", true)
      ? new vscode.MarkdownString(`Log-probability: \`${token.logProbability}\``)
      : undefined;
    ranges[index % decorations.length].push({ range, hoverMessage: hover });
  });
  decorations.forEach((decoration, index) => editor.setDecorations(decoration, ranges[index]));
}

function comparisonHtml(
  text: string,
  greedy: readonly TokenSpan[],
  viterbi: readonly TokenSpan[],
  scores: readonly number[],
): string {
  const escape = (value: string) => value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]!);
  const chips = (tokens: readonly TokenSpan[]) =>
    tokens.map((token) => `<span title="log-probability ${token.logProbability}">${escape(token.text)}</span>`).join(" ");
  const scoreRows = scores.map((score, index) =>
    `<tr><td>${index}</td><td>${Number.isFinite(score) ? score.toFixed(3) : "−∞"}</td></tr>`,
  ).join("");

  return `<!doctype html><html><head><meta charset="utf-8"><style>
    body{font:13px var(--vscode-font-family);color:var(--vscode-foreground);padding:16px}
    .tokens span{display:inline-block;padding:6px;margin:3px;background:var(--vscode-editor-selectionHighlightBackground);border-radius:3px}
    table{border-collapse:collapse}td,th{padding:4px 12px;border:1px solid var(--vscode-panel-border);text-align:right}
  </style></head><body><h2>Tokenization comparison</h2><p>${escape(text)}</p>
    <h3>Greedy</h3><div class="tokens">${chips(greedy)}</div>
    <h3>Viterbi DP</h3><div class="tokens">${chips(viterbi)}</div>
    <h3>DP trellis scores</h3><table><thead><tr><th>Position</th><th>Score</th></tr></thead><tbody>${scoreRows}</tbody></table>
  </body></html>`;
}

function showError(error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  void vscode.window.showErrorMessage(`Tokenizer DP: ${message}`);
}
