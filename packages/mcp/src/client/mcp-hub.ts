import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import type { AppConfig } from "@voice-agent/config";

export type McpServerName = "calendar" | "notes" | "email";

export class McpHub {
  private clients = new Map<McpServerName, Client>();

  async connect(
    config: AppConfig["mcp"],
    envOverrides: Record<string, string> = {},
  ): Promise<void> {
    await Promise.all([
      this.spawn("calendar", config.calendarServerCommand, envOverrides),
      this.spawn("notes", config.notesServerCommand, envOverrides),
      this.spawn("email", config.emailServerCommand, envOverrides),
    ]);
  }

  async disconnect(): Promise<void> {
    await Promise.all(
      [...this.clients.values()].map((client) => client.close()),
    );
    this.clients.clear();
  }

  async callTool<T>(
    server: McpServerName,
    tool: string,
    args: Record<string, unknown>,
  ): Promise<T> {
    const client = this.clients.get(server);
    if (!client) {
      throw new Error(`MCP client not connected for server: ${server}`);
    }

    const result = await client.callTool({
      name: tool,
      arguments: args,
    });

    if (result.isError) {
      throw new Error(`MCP tool ${server}.${tool} failed`);
    }

    const content = result.content as Array<{ type: string; text?: string }>;
    const textBlock = content.find(
      (block) => block.type === "text" && typeof block.text === "string",
    );

    if (!textBlock?.text) {
      throw new Error(`MCP tool ${server}.${tool} returned no text content`);
    }

    const text = textBlock.text;
    if (text === "ok") {
      return text as T;
    }

    try {
      return JSON.parse(text) as T;
    } catch {
      return text as T;
    }
  }

  async listTools(server: McpServerName): Promise<string[]> {
    const client = this.clients.get(server);
    if (!client) {
      throw new Error(`MCP client not connected for server: ${server}`);
    }

    const response = await client.listTools();
    return response.tools.map((tool) => tool.name);
  }

  private async spawn(
    name: McpServerName,
    command: string[],
    envOverrides: Record<string, string>,
  ): Promise<void> {
    const [executable, ...args] = command;
    if (!executable) {
      throw new Error(`Missing MCP command for ${name}`);
    }

    const transport = new StdioClientTransport({
      command: executable,
      args,
      cwd: process.cwd(),
      env: {
        ...Object.fromEntries(
          Object.entries(process.env).filter(
            (entry): entry is [string, string] => entry[1] !== undefined,
          ),
        ),
        ...envOverrides,
      },
    });

    const client = new Client({
      name: "voice-agent-mcp-hub",
      version: "0.1.0",
    });

    await client.connect(transport);
    this.clients.set(name, client);
  }
}
