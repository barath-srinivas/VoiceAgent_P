import OpenAI from "openai";
import fs from "fs";
import { config } from "dotenv";

config();

if (!process.env.OPENAI_API_KEY) {
  console.error(
    "Missing OPENAI_API_KEY. Create a .env file in the project root:\n\n  OPENAI_API_KEY=sk-proj-your-key-here\n",
  );
  process.exit(1);
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

console.log("Testing OpenAI (gpt-4o-mini, tts-1, gpt-4o-mini-transcribe)...\n");

// 1) LLM test
const chat = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Reply with exactly: API OK" }],
});
console.log("LLM:", chat.choices[0].message.content);

// 2) TTS test — writes speech.mp3
const speech = await openai.audio.speech.create({
  model: "tts-1",
  voice: "nova",
  input: "Your booking code is N L dash A 7 4 2.",
});
const buf = Buffer.from(await speech.arrayBuffer());
fs.writeFileSync("speech.mp3", buf);
console.log("TTS: wrote speech.mp3");

// 3) STT test — re-use speech.mp3
const transcript = await openai.audio.transcriptions.create({
  model: "gpt-4o-mini-transcribe",
  file: fs.createReadStream("speech.mp3"),
});
console.log("STT:", transcript.text);

console.log("\nAll 3 tests passed.");
