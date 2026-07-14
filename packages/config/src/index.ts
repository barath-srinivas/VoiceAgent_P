import { config as loadDotenv } from "dotenv";
import { z } from "zod";

export interface AppConfig {
  timezone: "Asia/Kolkata";
  bookingCodePrefix: string;
  secureLinkBaseUrl: string;
  secureLinkTtlHours: number;
  mockCalendarFixturePath: string;
  mockCalendarEmptyMode: boolean;
  openai: {
    apiKey: string;
    llmModel: string;
    sttModel: string;
    ttsModel: string;
    ttsVoice: string;
  };
  useMockOpenai: boolean;
  google: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    calendarId: string;
    preBookingsDocId: string;
    tokenPath: string;
  };
  useMockGoogle: boolean;
  mcp: {
    calendarServerCommand: string[];
    notesServerCommand: string[];
    emailServerCommand: string[];
  };
  advisorEmail: string;
  logLevel: "debug" | "info" | "warn" | "error";
}

const logLevelSchema = z.enum(["debug", "info", "warn", "error"]);

const envSchema = z
  .object({
    NODE_ENV: z.string().optional(),
    LOG_LEVEL: logLevelSchema.default("info"),
    TIMEZONE: z.literal("Asia/Kolkata").default("Asia/Kolkata"),
    BOOKING_CODE_PREFIX: z.string().min(1).default("NL"),
    SECURE_LINK_BASE_URL: z
      .string()
      .url()
      .default("https://portal.example.com/complete"),
    SECURE_LINK_TTL_HOURS: z.coerce.number().int().positive().default(72),
    LINK_SECRET: z.string().min(1).default("change-me-in-production"),
    MOCK_CALENDAR_FIXTURE: z
      .string()
      .min(1)
      .default("packages/domain/src/calendar/fixtures/default-slots.json"),
    MOCK_CALENDAR_EMPTY_MODE: z
      .enum(["true", "false"])
      .default("false")
      .transform((v) => v === "true"),
    ADVISOR_EMAIL: z.string().email().default("advisor@example.com"),
    OPENAI_API_KEY: z.string().optional(),
    OPENAI_LLM_MODEL: z.string().min(1).default("gpt-4o-mini"),
    OPENAI_STT_MODEL: z
      .string()
      .min(1)
      .default("gpt-4o-mini-transcribe"),
    OPENAI_TTS_MODEL: z.string().min(1).default("tts-1"),
    OPENAI_TTS_VOICE: z.string().min(1).default("nova"),
    USE_MOCK_OPENAI: z
      .enum(["true", "false"])
      .default("true")
      .transform((v) => v === "true"),
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
    GOOGLE_REDIRECT_URI: z
      .string()
      .url()
      .default("http://localhost:3000/oauth/callback"),
    GOOGLE_CALENDAR_ID: z.string().min(1).default("primary"),
    GOOGLE_PREBOOKINGS_DOC_ID: z.string().default(""),
    GOOGLE_TOKEN_PATH: z.string().min(1).default(".google-tokens.json"),
    USE_MOCK_GOOGLE: z
      .enum(["true", "false"])
      .default("true")
      .transform((v) => v === "true"),
    MCP_CALENDAR_COMMAND: z.string().optional(),
    MCP_NOTES_COMMAND: z.string().optional(),
    MCP_EMAIL_COMMAND: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    if (!env.USE_MOCK_OPENAI && !env.OPENAI_API_KEY) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "OPENAI_API_KEY is required when USE_MOCK_OPENAI is false",
        path: ["OPENAI_API_KEY"],
      });
    }

    if (!env.USE_MOCK_GOOGLE) {
      if (!env.GOOGLE_CLIENT_ID) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "GOOGLE_CLIENT_ID is required when USE_MOCK_GOOGLE is false",
          path: ["GOOGLE_CLIENT_ID"],
        });
      }
      if (!env.GOOGLE_CLIENT_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "GOOGLE_CLIENT_SECRET is required when USE_MOCK_GOOGLE is false",
          path: ["GOOGLE_CLIENT_SECRET"],
        });
      }
      if (!env.GOOGLE_PREBOOKINGS_DOC_ID) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "GOOGLE_PREBOOKINGS_DOC_ID is required when USE_MOCK_GOOGLE is false",
          path: ["GOOGLE_PREBOOKINGS_DOC_ID"],
        });
      }
    }
  });

function parseCommand(value: string | undefined, fallback: string[]): string[] {
  if (!value || value.trim() === "") {
    return fallback;
  }
  return value.split(",").map((part) => part.trim()).filter(Boolean);
}

export type LoadConfigOptions = {
  envPath?: string;
  env?: NodeJS.ProcessEnv;
};

export function loadConfig(options: LoadConfigOptions = {}): AppConfig {
  if (options.env === undefined) {
    loadDotenv({ path: options.envPath });
  }

  const source = options.env ?? process.env;
  const parsed = envSchema.safeParse(source);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid configuration: ${details}`);
  }

  const env = parsed.data;

  return {
    timezone: env.TIMEZONE,
    bookingCodePrefix: env.BOOKING_CODE_PREFIX,
    secureLinkBaseUrl: env.SECURE_LINK_BASE_URL,
    secureLinkTtlHours: env.SECURE_LINK_TTL_HOURS,
    mockCalendarFixturePath: env.MOCK_CALENDAR_FIXTURE,
    mockCalendarEmptyMode: env.MOCK_CALENDAR_EMPTY_MODE,
    openai: {
      apiKey: env.OPENAI_API_KEY ?? "",
      llmModel: env.OPENAI_LLM_MODEL,
      sttModel: env.OPENAI_STT_MODEL,
      ttsModel: env.OPENAI_TTS_MODEL,
      ttsVoice: env.OPENAI_TTS_VOICE,
    },
    useMockOpenai: env.USE_MOCK_OPENAI,
    google: {
      clientId: env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: env.GOOGLE_CLIENT_SECRET ?? "",
      redirectUri: env.GOOGLE_REDIRECT_URI,
      calendarId: env.GOOGLE_CALENDAR_ID,
      preBookingsDocId: env.GOOGLE_PREBOOKINGS_DOC_ID,
      tokenPath: env.GOOGLE_TOKEN_PATH,
    },
    useMockGoogle: env.USE_MOCK_GOOGLE,
    mcp: {
      calendarServerCommand: parseCommand(env.MCP_CALENDAR_COMMAND, [
        "node",
        "packages/mcp-servers/calendar/dist/index.js",
      ]),
      notesServerCommand: parseCommand(env.MCP_NOTES_COMMAND, [
        "node",
        "packages/mcp-servers/notes/dist/index.js",
      ]),
      emailServerCommand: parseCommand(env.MCP_EMAIL_COMMAND, [
        "node",
        "packages/mcp-servers/email/dist/index.js",
      ]),
    },
    advisorEmail: env.ADVISOR_EMAIL,
    logLevel: env.LOG_LEVEL,
  };
}
