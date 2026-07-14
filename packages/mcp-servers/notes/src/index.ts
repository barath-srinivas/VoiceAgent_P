import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "@voice-agent/config";
import {
  getAuthenticatedClient,
  GoogleDocsService,
} from "@voice-agent/google-auth";
import {
  FilePreBookingStore,
  formatPreBookingLine,
} from "@voice-agent/mcp";
import { z } from "zod";

async function main() {
  const config = loadConfig();
  const fileStore = new FilePreBookingStore();

  let googleDocs: GoogleDocsService | null = null;
  if (!config.useMockGoogle) {
    const auth = await getAuthenticatedClient(config.google);
    googleDocs = new GoogleDocsService(auth);
  }

  const server = new McpServer({
    name: "notes-mcp",
    version: "0.1.0",
  });

  server.registerTool(
    "append_pre_booking",
    {
      description: "Append a pre-booking entry to Advisor Pre-Bookings.",
      inputSchema: {
        documentName: z.literal("Advisor Pre-Bookings"),
        date: z.string(),
        topic: z.string(),
        slot: z.string(),
        code: z.string(),
        status: z.enum(["tentative", "waitlist", "cancelled", "rescheduled"]),
      },
    },
    async (entry) => {
      const line = formatPreBookingLine(entry);

      if (googleDocs) {
        await googleDocs.appendLine(config.google.preBookingsDocId, line);
      } else {
        fileStore.append(entry);
      }

      return { content: [{ type: "text", text: "ok" }] };
    },
  );

  server.registerTool(
    "update_pre_booking",
    {
      description: "Append a status update note for a booking code.",
      inputSchema: {
        code: z.string(),
        patch: z.record(z.unknown()),
      },
    },
    async ({ code, patch }) => {
      const line = JSON.stringify({
        code,
        patch,
        ts: new Date().toISOString(),
        action: "update_pre_booking",
      });

      if (googleDocs) {
        await googleDocs.appendLine(config.google.preBookingsDocId, line);
      } else {
        fileStore.append({
          documentName: "Advisor Pre-Bookings",
          date: String(patch.date ?? ""),
          topic: String(patch.topic ?? "UPDATE"),
          slot: String(patch.slot ?? ""),
          code,
          status:
            (patch.status as
              | "tentative"
              | "waitlist"
              | "cancelled"
              | "rescheduled") ?? "tentative",
        });
      }

      return { content: [{ type: "text", text: "ok" }] };
    },
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
