import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

export interface GoogleTokenFile {
  access_token: string;
  refresh_token?: string;
  scope?: string;
  token_type?: string;
  expiry_date?: number;
}

export function resolveTokenPath(tokenPath: string): string {
  return resolve(process.cwd(), tokenPath);
}

export function loadTokens(tokenPath: string): GoogleTokenFile | null {
  const resolved = resolveTokenPath(tokenPath);
  if (!existsSync(resolved)) {
    return null;
  }

  const raw = readFileSync(resolved, "utf8");
  return JSON.parse(raw) as GoogleTokenFile;
}

export function saveTokens(
  tokenPath: string,
  tokens: GoogleTokenFile,
): void {
  const resolved = resolveTokenPath(tokenPath);
  writeFileSync(resolved, `${JSON.stringify(tokens, null, 2)}\n`, "utf8");
}

export function tokensExist(tokenPath: string): boolean {
  return existsSync(resolveTokenPath(tokenPath));
}
