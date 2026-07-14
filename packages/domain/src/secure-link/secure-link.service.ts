import { createHmac } from "node:crypto";

export class SecureLinkService {
  constructor(
    private baseUrl: string,
    private linkSecret: string,
    private ttlHours: number,
  ) {}

  create(bookingCode: string): { token: string; url: string } {
    const token = createHmac("sha256", this.linkSecret)
      .update(`${bookingCode}:${Date.now()}`)
      .digest("hex")
      .slice(0, 32);
    const url = `${this.baseUrl}/${token}?code=${bookingCode}`;
    return { token, url };
  }

  get ttl(): number {
    return this.ttlHours;
  }
}
