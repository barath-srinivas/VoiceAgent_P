import { createServer } from "node:http";
import type { AppConfig } from "@voice-agent/config";
import {
  createOAuth2Client,
  exchangeAuthorizationCode,
  getAuthorizationUrl,
} from "./oauth-client.js";
import { saveTokens } from "./token-store.js";

export type RunGoogleAuthFlowOptions = {
  config: AppConfig["google"];
  openBrowser?: (url: string) => Promise<void> | void;
  timeoutMs?: number;
};

export async function runGoogleAuthFlow(
  options: RunGoogleAuthFlowOptions,
): Promise<void> {
  const client = createOAuth2Client(options.config);
  const authUrl = getAuthorizationUrl(client);
  const redirect = new URL(options.config.redirectUri);
  const timeoutMs = options.timeoutMs ?? 120_000;

  await new Promise<void>((resolve, reject) => {
    const server = createServer(async (req, res) => {
      try {
        const requestUrl = new URL(req.url ?? "/", options.config.redirectUri);
        const code = requestUrl.searchParams.get("code");
        const error = requestUrl.searchParams.get("error");

        if (error) {
          res.writeHead(400, { "Content-Type": "text/plain" });
          res.end(`OAuth error: ${error}`);
          reject(new Error(`Google OAuth error: ${error}`));
          server.close();
          return;
        }

        if (!code) {
          res.writeHead(400, { "Content-Type": "text/plain" });
          res.end("Missing authorization code.");
          reject(new Error("Missing Google OAuth authorization code"));
          server.close();
          return;
        }

        const tokens = await exchangeAuthorizationCode(client, code);
        saveTokens(options.config.tokenPath, tokens);

        res.writeHead(200, { "Content-Type": "text/plain" });
        res.end(
          "Google OAuth complete. You can close this tab and return to the terminal.",
        );
        resolve();
        server.close();
      } catch (err) {
        res.writeHead(500, { "Content-Type": "text/plain" });
        res.end("OAuth exchange failed. Check the terminal for details.");
        reject(err);
        server.close();
      }
    });

    server.listen(Number(redirect.port), redirect.hostname, () => {
      console.log(`Waiting for OAuth callback on ${options.config.redirectUri}`);
      console.log(`Open this URL if the browser does not launch:\n${authUrl}`);
      options.openBrowser?.(authUrl);
    });

    server.on("error", reject);

    setTimeout(() => {
      server.close();
      reject(new Error(`Google OAuth timed out after ${timeoutMs}ms`));
    }, timeoutMs).unref();
  });
}
