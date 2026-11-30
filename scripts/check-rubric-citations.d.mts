interface CitationRange {
  file: string;
  symbol: string;
  startLine: number;
  endLine: number;
}

interface ExtractedCitation extends CitationRange {
  sourceLine: number;
  raw: string;
}

type CitationResolution =
  | { resolved: true; matchedPath: string }
  | { resolved: false; reason: string };

export const BASE_EXCLUDES: Set<string>;

export function compareStrings(a: string, b: string): -1 | 0 | 1;
export function repoRootFromScriptUrl(scriptUrl: string | URL): string;
export function walk(dir: string, exclude: ReadonlySet<string>): string[];
export function listMarkdownFiles(root: string): string[];
export function extractCitations(markdownText: string): ExtractedCitation[];
export function resolveCitation(citation: CitationRange, repoRoot: string): CitationResolution;
export function checkIndexCompleteness(root: string): { ok: boolean; missing: string[] };
export function checkRubricCorpus(root: string, repoRoot: string): { ok: boolean; errors: string[] };
