import { google } from "googleapis";

type OAuth2Client = InstanceType<typeof google.auth.OAuth2>;

export class GoogleGmailService {
  constructor(private auth: OAuth2Client) {}

  async createDraft(input: {
    to: string;
    subject: string;
    body: string;
  }): Promise<{ draftId: string }> {
    const gmail = google.gmail({ version: "v1", auth: this.auth });
    const message = [
      `To: ${input.to}`,
      `Subject: ${input.subject}`,
      "Content-Type: text/plain; charset=utf-8",
      "",
      input.body,
    ].join("\n");

    const encoded = Buffer.from(message)
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    const response = await gmail.users.drafts.create({
      userId: "me",
      requestBody: {
        message: { raw: encoded },
      },
    });

    if (!response.data.id) {
      throw new Error("Gmail did not return a draft ID");
    }

    return { draftId: response.data.id };
  }
}
