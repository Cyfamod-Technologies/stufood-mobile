import { minutesAgo } from "../format";
import type { DemoConversation, DemoMessage } from "../types";

/** [from seller?, text, minutes ago] */
type Line = [boolean, string, number];

interface Thread {
  customerId: number;
  title: string | null;
  lines: Line[];
}

const THREADS: Thread[] = [
  {
    customerId: 9003,
    title: "Jollof rice and chicken",
    lines: [
      [false, "Is the jollof ready by 1 pm?", 40],
      [true, "Yes, it comes out of the pot at 12:30.", 33],
      [false, "Please add extra pepper.", 5],
    ],
  },
  {
    customerId: 9001,
    title: "Chicken suya",
    lines: [
      [false, "Can I order 20 sticks for Saturday?", 1500],
      [
        true,
        "Yes, send your block and time and we will confirm the price.",
        1400,
      ],
    ],
  },
];

export function buildConversations(now: Date): DemoConversation[] {
  let messageId = 1;
  return THREADS.map((thread, index): DemoConversation => {
    const messages = [...thread.lines]
      .sort((a, b) => b[2] - a[2])
      .map(([fromSeller, text, minutes]): DemoMessage => ({
        id: messageId++,
        fromSeller,
        text,
        at: minutesAgo(now, minutes),
        visibleAt: 0,
      }));
    return {
      id: 700 + index + 1,
      customerId: thread.customerId,
      title: thread.title,
      messages,
    };
  });
}

/** What the demo customer answers after the seller sends a message. */
export const AUTO_REPLIES = [
  "Thanks, that works for me!",
  "Okay, I will be there in a few minutes.",
  "Perfect, thank you so much.",
  "Great, can you confirm the total with delivery?",
  "Noted. I will send the payment now.",
];
