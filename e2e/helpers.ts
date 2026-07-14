import { createDialogueManager } from "@voice-agent/agent";
import { createMockBookingOrchestrator } from "@voice-agent/domain";
import { createDemoApp as createDemoAppInternal } from "../apps/demo/src/app.js";

export function createE2eDialogueManager() {
  return createDialogueManager({
    useConfig: false,
    useMockLlm: true,
    orchestrator: createMockBookingOrchestrator(),
  });
}

export function createDemoApp() {
  return createDemoAppInternal({
    useConfig: false,
    useMockLlm: true,
    useMockVoice: true,
  });
}

export function parseDemoJson(body: string | Buffer) {
  return JSON.parse(typeof body === "string" ? body : body.toString("utf8"));
}
