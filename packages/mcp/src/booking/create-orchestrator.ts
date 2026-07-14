import type { AppConfig } from "@voice-agent/config";
import {
  BookingCodeGenerator,
  BookingOrchestrator,
  InMemoryBookingRepository,
  SecureLinkService,
  type BookingRepository,
} from "@voice-agent/domain";
import type { McpHub } from "../client/mcp-hub.js";
import { createMcpAdapters } from "../adapters/index.js";

export type CreateBookingOrchestratorOptions = {
  repo?: BookingRepository;
  linkSecret?: string;
};

export function createBookingOrchestratorFromMcp(
  hub: McpHub,
  config: AppConfig,
  options: CreateBookingOrchestratorOptions = {},
): BookingOrchestrator {
  const repo = options.repo ?? new InMemoryBookingRepository();
  const adapters = createMcpAdapters(hub, config.advisorEmail);
  const codeGenerator = new BookingCodeGenerator(config.bookingCodePrefix, repo);
  const secureLink = new SecureLinkService(
    config.secureLinkBaseUrl,
    options.linkSecret ?? process.env.LINK_SECRET ?? "change-me-in-production",
    config.secureLinkTtlHours,
  );

  return new BookingOrchestrator(
    codeGenerator,
    adapters.calendar,
    adapters.notes,
    adapters.email,
    secureLink,
    repo,
  );
}
