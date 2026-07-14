import { format, parseISO } from "date-fns";
import { toZonedTime } from "date-fns-tz";

const IST_TIMEZONE = "Asia/Kolkata";

export class IstFormatter {
  formatSlotLabel(startUtc: string, endUtc: string): string {
    const start = toZonedTime(parseISO(startUtc), IST_TIMEZONE);
    const end = toZonedTime(parseISO(endUtc), IST_TIMEZONE);
    return `${format(start, "EEEE, d MMMM yyyy, h:mm a")} to ${format(end, "h:mm a")} IST`;
  }

  formatForSpeech(bookingCode: string): string {
    return bookingCode
      .split("")
      .map((character) => (character === "-" ? "dash" : character))
      .join(" ");
  }
}
