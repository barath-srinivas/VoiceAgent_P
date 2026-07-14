import { google } from "googleapis";

type OAuth2Client = InstanceType<typeof google.auth.OAuth2>;

export class GoogleDocsService {
  constructor(private auth: OAuth2Client) {}

  async appendLine(docId: string, line: string): Promise<void> {
    const docs = google.docs({ version: "v1", auth: this.auth });
    const document = await docs.documents.get({ documentId: docId });
    const endIndex =
      document.data.body?.content?.at(-1)?.endIndex ??
      document.data.body?.content?.[0]?.endIndex ??
      1;

    const insertIndex = Math.max(1, endIndex - 1);
    const text = line.endsWith("\n") ? line : `${line}\n`;

    await docs.documents.batchUpdate({
      documentId: docId,
      requestBody: {
        requests: [
          {
            insertText: {
              location: { index: insertIndex },
              text,
            },
          },
        ],
      },
    });
  }
}
