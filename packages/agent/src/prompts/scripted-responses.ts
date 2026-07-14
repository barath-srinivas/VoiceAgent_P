import { Intent, TOPIC_LABELS, type CallSession } from "@voice-agent/shared";
import { TOPIC_LIST_PROMPT } from "@voice-agent/shared";

export const RESPONSES = {
  greet: () =>
    "Welcome to the Advisor Pre-Booking Assistant. I can help you schedule a tentative consultation with a human advisor.",

  disclaimer: () =>
    "Before we begin: this service is for informational purposes only and is not investment advice. Do you understand and agree to continue?",

  disclaimerReprompt: () =>
    "Please confirm that you understand this is informational only and not investment advice. Reply yes to continue.",

  topicList: () => TOPIC_LIST_PROMPT,

  topicInvalid: () =>
    `I didn't catch a valid topic. ${TOPIC_LIST_PROMPT}`,

  timePref: () =>
    "What day and time works best for you? All times are in Indian Standard Time, IST.",

  timePrefInvalid: () =>
    "Please share when you'd like to meet—for example, tomorrow morning or Friday afternoon. All times are IST.",

  offerSlots: (labels: [string, string]) =>
    `I have two available slots in IST:
Option 1: ${labels[0]}
Option 2: ${labels[1]}
Which would you prefer, option 1 or option 2?`,

  offerSlotsChecking: () => "Let me check availability...",

  offerSlotsInvalid: () =>
    "Please choose option 1 or option 2, or say neither if these don't work.",

  confirm: (session: CallSession) => {
    if (session.activeIntent === Intent.RESCHEDULE) {
      return `Let me confirm your reschedule to ${session.selectedSlot!.label} for ${TOPIC_LABELS[session.topic!]}. Is that correct?`;
    }

    return `Let me confirm: you want to discuss ${TOPIC_LABELS[session.topic!]} on ${session.selectedSlot!.label}. Is that correct?`;
  },

  confirmReprompt: () => "Please reply yes to confirm or no to see other slots.",

  handoff: (session: CallSession, spokenCode?: string) => {
    const code = spokenCode ?? session.bookingCode ?? "";
    return `Your tentative booking is confirmed. Your booking code is: ${code}. Please visit ${session.secureLinkUrl} to securely complete your contact details after this call. Remember, all times are in IST. Do not share phone or email on this call.`;
  },

  waitlist: () =>
    "I don't have matching slots right now. I'll add you to the waitlist and an advisor will follow up.",

  waitlistHandoff: (session: CallSession, spokenCode?: string) => {
    const code = spokenCode ?? session.bookingCode ?? "";
    return `I've added you to the waitlist. Your reference code is: ${code}. Please visit ${session.secureLinkUrl} to securely share your contact details after this call. An advisor will follow up when a slot opens. Remember, all times are in IST.`;
  },
};
