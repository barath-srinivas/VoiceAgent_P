export { McpHub, type McpServerName } from "./client/mcp-hub.js";
export {
  CalendarMcpAdapter,
  NotesMcpAdapter,
  EmailMcpAdapter,
  createMcpAdapters,
  type CalendarAdapter,
  type NotesAdapter,
  type EmailAdapter,
  type CreateHoldInput,
  type AppendPreBookingInput,
  type CreateDraftInput,
  type AdvisorDraftInput,
} from "./adapters/index.js";
export {
  createBookingOrchestratorFromMcp,
  type CreateBookingOrchestratorOptions,
} from "./booking/create-orchestrator.js";
export {
  FileEmailDraftStore,
  FilePreBookingStore,
  formatPreBookingLine,
  type PreBookingEntry,
  type EmailDraftInput,
} from "./stores/mock-stores.js";
