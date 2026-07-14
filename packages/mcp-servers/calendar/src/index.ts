import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "@voice-agent/config";
import {
  createMockCalendarService,
  loadCalendarFixture,
} from "@voice-agent/domain";
import {
  getAuthenticatedClient,
  GoogleCalendarService,
} from "@voice-agent/google-auth";
import { z } from "zod";

async function main() {
  const config = loadConfig();
  const mockCalendar = createMockCalendarService({
    fixturePath: config.mockCalendarFixturePath,
    emptyMode: config.mockCalendarEmptyMode,
  });

  let googleCalendar: GoogleCalendarService | null = null;
  if (!config.useMockGoogle) {
    const auth = await getAuthenticatedClient(config.google);
    googleCalendar = new GoogleCalendarService(auth, config.google.calendarId);
  }

  const fixture = loadCalendarFixture(config.mockCalendarFixturePath);

  function resolveSlotTimes(
    slotId: string,
    start?: string,
    end?: string,
  ): { start: string; end: string } {
    if (start && end) {
      return { start, end };
    }

    const slot = fixture.slots.find((entry) => entry.id === slotId);
    if (!slot) {
      throw new Error(`Unknown slot ID: ${slotId}`);
    }

    return { start: slot.start, end: slot.end };
  }

  const server = new McpServer({
    name: "calendar-mcp",
    version: "0.1.0",
  });

  server.registerTool(
    "create_hold",
    {
      description: "Create a tentative calendar hold for a booking slot.",
      inputSchema: {
        title: z.string(),
        slotId: z.string(),
        bookingCode: z.string(),
        status: z.enum(["tentative", "waitlist"]),
        start: z.string().optional(),
        end: z.string().optional(),
      },
    },
    async ({ title, slotId, bookingCode, status, start, end }) => {
      if (status === "waitlist" && slotId === "waitlist") {
        const eventId = `evt_waitlist_${crypto.randomUUID().slice(0, 8)}`;
        return {
          content: [{ type: "text", text: JSON.stringify({ eventId }) }],
        };
      }

      const times = resolveSlotTimes(slotId, start, end);

      if (googleCalendar) {
        const result = await googleCalendar.createHold({
          title,
          start: times.start,
          end: times.end,
          bookingCode,
          status,
        });
        return {
          content: [{ type: "text", text: JSON.stringify(result) }],
        };
      }

      const result = mockCalendar.holdSlot(slotId, title);
      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
      };
    },
  );

  server.registerTool(
    "update_hold",
    {
      description: "Move an existing hold to a new slot.",
      inputSchema: {
        eventId: z.string(),
        newSlotId: z.string(),
        start: z.string().optional(),
        end: z.string().optional(),
      },
    },
    async ({ eventId, newSlotId, start, end }) => {
      if (googleCalendar) {
        const times = resolveSlotTimes(newSlotId, start, end);
        await googleCalendar.updateHold(eventId, times.start, times.end);
        return { content: [{ type: "text", text: JSON.stringify({ ok: true }) }] };
      }

      mockCalendar.updateHold(eventId, newSlotId);
      return { content: [{ type: "text", text: JSON.stringify({ ok: true }) }] };
    },
  );

  server.registerTool(
    "release_hold",
    {
      description: "Release a calendar hold.",
      inputSchema: {
        eventId: z.string(),
      },
    },
    async ({ eventId }) => {
      if (googleCalendar) {
        await googleCalendar.releaseHold(eventId);
        return { content: [{ type: "text", text: JSON.stringify({ ok: true }) }] };
      }

      mockCalendar.releaseHold(eventId);
      return { content: [{ type: "text", text: JSON.stringify({ ok: true }) }] };
    },
  );

  server.registerTool(
    "get_available_slots",
    {
      description: "Return ranked available slots for a preference.",
      inputSchema: {
        date: z.string().optional(),
        window: z.string().optional(),
        limit: z.number().default(2),
      },
    },
    async ({ date, window, limit }) => {
      const slots = mockCalendar.getAvailableSlots(
        { date, window, rawText: [date, window].filter(Boolean).join(" ") },
        limit,
      );
      return {
        content: [{ type: "text", text: JSON.stringify({ slots }) }],
      };
    },
  );

  server.registerTool(
    "get_availability_windows",
    {
      description: "Return advisor availability windows in IST.",
      inputSchema: {},
    },
    async () => {
      const windows = mockCalendar.getAvailabilityWindows();
      return {
        content: [{ type: "text", text: JSON.stringify({ windows }) }],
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
