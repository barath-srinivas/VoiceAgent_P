#!/usr/bin/env node
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { ConversationState } from "@voice-agent/shared";
import { createDialogueManager } from "@voice-agent/agent";

async function main() {
  const dm = createDialogueManager();
  let { session, response } = await dm.startSession();
  console.log("Agent:", response.text);

  const rl = readline.createInterface({ input, output });

  try {
    while (session.state !== ConversationState.HANDOFF) {
      if (session.state === ConversationState.HANDOFF_WAITLIST) {
        break;
      }

      const line = await rl.question("You: ");
      if (line.trim().toLowerCase() === "exit") {
        console.log("Goodbye.");
        break;
      }

      ({ session, response } = await dm.processTurn(session.sessionId, line));
      console.log("Agent:", response.text);
    }
  } finally {
    rl.close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
