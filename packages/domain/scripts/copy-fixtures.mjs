import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..");
const src = join(root, "../src/calendar/fixtures/default-slots.json");
const dest = join(root, "../dist/calendar/fixtures/default-slots.json");

mkdirSync(dirname(dest), { recursive: true });
copyFileSync(src, dest);
