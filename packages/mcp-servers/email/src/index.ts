import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "@voice-agent/config";
import {
  getAuthenticatedClient,
  GoogleGmailService,
} from "@voice-agent/google-auth";
import { FileEmailDraftStore } from "@voice-agent/mcp";
import { z } from "zod";

async function main() {
  const config = loadConfig();
  const fileStore = new FileEmailDraftStore();

  let googleGmail: GoogleGmailService | null = null;
  if (!config.useMockGoogle) {
    const auth = await getAuthenticatedClient(config.google);
    googleGmail = new GoogleGmailService(auth);
  }

  const server = new McpServer({
    name: "email-mcp",
    version: "0.1.0",
  });

  server.registerTool(
    "create_draft",
    {
      description: "Create an approval-gated advisor email draft.",
      inputSchema: {
        to: z.string().email(),
        subject: z.string(),
        body: z.string(),
        bookingCode: z.string(),
        draftType: z.enum(["new_booking", "reschedule", "cancel", "waitlist"]),
      },
    },
    async (input) => {
      const result = googleGmail
        ? await googleGmail.createDraft({
            to: input.to,
            subject: input.subject,
            body: input.body,
          })
        : fileStore.create(input);

      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
      };
    },
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
