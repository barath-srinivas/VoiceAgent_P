export const PII_PATTERNS: RegExp[] = [
  /\b\d{10}\b/,
  /\b[\w.-]+@[\w.-]+\.\w{2,}\b/,
  /\b(?:account|folio|pan)\s*(?:no\.?|number|#)\s*[:#]?\s*[\w-]+/i,
  /\b[A-Z]{5}\d{4}[A-Z]\b/,
];

export const ADVICE_KEYWORDS: string[] = [
  "should i invest",
  "which fund",
  "buy or sell",
  "recommend",
  "best stock",
  "guaranteed returns",
];
