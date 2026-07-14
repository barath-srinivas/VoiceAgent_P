import { google } from "googleapis";
import type { Credentials } from "google-auth-library";

type OAuth2Client = InstanceType<typeof google.auth.OAuth2>;
import type { AppConfig } from "@voice-agent/config";
import {
  loadTokens,
  saveTokens,
  type GoogleTokenFile,
} from "./token-store.js";

export const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/documents",
  "https://www.googleapis.com/auth/gmail.compose",
];

export function createOAuth2Client(config: AppConfig["google"]): OAuth2Client {
  return new google.auth.OAuth2(
    config.clientId,
    config.clientSecret,
    config.redirectUri,
  );
}

export function getAuthorizationUrl(
  client: OAuth2Client,
  scopes = GOOGLE_SCOPES,
): string {
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: scopes,
  });
}

export async function exchangeAuthorizationCode(
  client: OAuth2Client,
  code: string,
): Promise<GoogleTokenFile> {
  const { tokens } = await client.getToken(code);
  if (!tokens.access_token) {
    throw new Error("Google OAuth did not return an access token");
  }

  return {
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token ?? undefined,
    scope: tokens.scope ?? undefined,
    token_type: tokens.token_type ?? undefined,
    expiry_date: tokens.expiry_date ?? undefined,
  };
}

export async function getAuthenticatedClient(
  config: AppConfig["google"],
): Promise<OAuth2Client> {
  const client = createOAuth2Client(config);
  const tokens = loadTokens(config.tokenPath);

  if (!tokens?.access_token) {
    throw new Error(
      `Missing Google tokens at ${config.tokenPath}. Run: pnpm google:auth`,
    );
  }

  client.setCredentials(tokens);

  client.on("tokens", (freshTokens: Credentials) => {
    const merged: GoogleTokenFile = {
      ...tokens,
      access_token: freshTokens.access_token ?? tokens.access_token,
      refresh_token: freshTokens.refresh_token ?? tokens.refresh_token,
      scope: freshTokens.scope ?? tokens.scope,
      token_type: freshTokens.token_type ?? tokens.token_type,
      expiry_date: freshTokens.expiry_date ?? tokens.expiry_date,
    };
    saveTokens(config.tokenPath, merged);
  });

  return client;
}
