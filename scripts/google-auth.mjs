#!/usr/bin/env node
import { exec } from "node:child_process";
import { config as loadDotenv } from "dotenv";
import { loadConfig } from "@voice-agent/config";
import { runGoogleAuthFlow } from "@voice-agent/google-auth";

loadDotenv();

async function openBrowser(url) {
  const command =
    process.platform === "win32"
      ? `start "" "${url}"`
      : process.platform === "darwin"
        ? `open "${url}"`
        : `xdg-open "${url}"`;

  await new Promise((resolve, reject) => {
    exec(command, (error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

const appConfig = loadConfig();

console.log("Starting Google OAuth flow...\n");
console.log(`Redirect URI: ${appConfig.google.redirectUri}`);
console.log(`Token file: ${appConfig.google.tokenPath}\n`);

try {
  await runGoogleAuthFlow({
    config: appConfig.google,
    openBrowser: (url) => openBrowser(url).catch(() => undefined),
  });

  console.log("\nGoogle OAuth setup complete.");
  console.log(`Tokens saved to ${appConfig.google.tokenPath}`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
