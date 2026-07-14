import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function resolvePromptDir(): string {
  const moduleDir = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    join(moduleDir, "prompt-templates"),
    join(moduleDir, "..", "..", "src", "llm", "prompt-templates"),
  ];

  for (const candidate of candidates) {
    if (existsSync(join(candidate, "system.md"))) {
      return candidate;
    }
  }

  throw new Error("LLM prompt templates not found");
}

const PROMPT_DIR = resolvePromptDir();

function loadPrompt(filename: string): string {
  return readFileSync(join(PROMPT_DIR, filename), "utf8").trim();
}

export const SYSTEM_PROMPT = loadPrompt("system.md");
export const EXTRACT_TOPIC_PROMPT = loadPrompt("extract-topic.md");
export const EXTRACT_TIME_PREF_PROMPT = loadPrompt("extract-time-pref.md");
export const EXTRACT_SLOT_CHOICE_PROMPT = loadPrompt("extract-slot-choice.md");
export const PHRASING_PROMPT = loadPrompt("phrasing.md");
