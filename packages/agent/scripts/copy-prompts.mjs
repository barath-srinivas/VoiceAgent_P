import { cpSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "src/llm/prompt-templates");
const target = join(root, "dist/llm/prompt-templates");

mkdirSync(target, { recursive: true });
cpSync(source, target, { recursive: true });

console.log("Copied LLM prompt templates to dist/llm/prompt-templates");
