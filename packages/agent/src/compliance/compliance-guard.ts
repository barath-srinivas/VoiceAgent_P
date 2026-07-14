import { PII_REDIRECT_MESSAGE } from "@voice-agent/shared";
import type { CallSession } from "@voice-agent/shared";
import { AdviceDetector } from "./advice-detector.js";
import { DisclaimerEnforcer } from "./disclaimer-enforcer.js";
import { PiiDetector } from "./pii-detector.js";
import { ADVICE_REFUSAL_MESSAGE } from "../constants/compliance-messages.js";

export interface GuardResult {
  allowed: boolean;
  response?: string;
  offerEducationalLinks?: boolean;
}

export class ComplianceGuard {
  constructor(
    private pii: PiiDetector = new PiiDetector(),
    private advice: AdviceDetector = new AdviceDetector(),
    private disclaimer: DisclaimerEnforcer = new DisclaimerEnforcer(),
  ) {}

  checkUserInput(text: string, _session: CallSession): GuardResult {
    if (this.pii.detect(text).detected) {
      return {
        allowed: false,
        response: PII_REDIRECT_MESSAGE,
      };
    }

    if (this.advice.detect(text)) {
      return {
        allowed: false,
        response: ADVICE_REFUSAL_MESSAGE,
        offerEducationalLinks: true,
      };
    }

    return { allowed: true };
  }

  checkAgentOutput(text: string): GuardResult {
    if (this.pii.detect(text).detected) {
      return {
        allowed: false,
        response: "[BLOCKED: PII in agent output]",
      };
    }

    return { allowed: true };
  }

  enforceDisclaimerGate(session: CallSession): boolean {
    return this.disclaimer.canProceed(session);
  }

  requiresDisclaimer(session: CallSession): boolean {
    return this.disclaimer.requiresDisclaimer(session);
  }
}
