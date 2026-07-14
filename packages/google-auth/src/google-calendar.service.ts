import { google } from "googleapis";

type OAuth2Client = InstanceType<typeof google.auth.OAuth2>;

export class GoogleCalendarService {
  constructor(
    private auth: OAuth2Client,
    private calendarId: string,
  ) {}

  async createHold(input: {
    title: string;
    start: string;
    end: string;
    bookingCode: string;
    status: "tentative" | "waitlist";
  }): Promise<{ eventId: string }> {
    const calendar = google.calendar({ version: "v3", auth: this.auth });
    const response = await calendar.events.insert({
      calendarId: this.calendarId,
      requestBody: {
        summary: `[${input.status.toUpperCase()}] ${input.title}`,
        description: `Booking code: ${input.bookingCode}\nStatus: ${input.status}`,
        start: {
          dateTime: input.start,
          timeZone: "Asia/Kolkata",
        },
        end: {
          dateTime: input.end,
          timeZone: "Asia/Kolkata",
        },
        transparency: "opaque",
      },
    });

    if (!response.data.id) {
      throw new Error("Google Calendar did not return an event ID");
    }

    return { eventId: response.data.id };
  }

  async updateHold(eventId: string, start: string, end: string): Promise<void> {
    const calendar = google.calendar({ version: "v3", auth: this.auth });
    await calendar.events.patch({
      calendarId: this.calendarId,
      eventId,
      requestBody: {
        start: { dateTime: start, timeZone: "Asia/Kolkata" },
        end: { dateTime: end, timeZone: "Asia/Kolkata" },
      },
    });
  }

  async releaseHold(eventId: string): Promise<void> {
    const calendar = google.calendar({ version: "v3", auth: this.auth });
    await calendar.events.delete({
      calendarId: this.calendarId,
      eventId,
    });
  }

  async listUpcoming(limit = 3): Promise<string[]> {
    const calendar = google.calendar({ version: "v3", auth: this.auth });
    const response = await calendar.events.list({
      calendarId: this.calendarId,
      maxResults: limit,
      singleEvents: true,
      orderBy: "startTime",
      timeMin: new Date().toISOString(),
    });

    return (response.data.items ?? [])
      .map((item) => item.summary)
      .filter((summary): summary is string => Boolean(summary));
  }
}
