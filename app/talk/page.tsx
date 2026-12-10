import type { Metadata } from "next";
import Talk from "./talk";
import { isRoom } from "./href";

// LET'S TALK — every "Let's talk" on the site lands here, told the room it came from
// (?from=16x9 | 9x16 | beyond), so the page speaks that room's language (talk.tsx).

const title = "Let’s talk — 16x9 & Beyond";
const description =
  "Start a project with 16x9 & Beyond: films for the big screen, stories made for the scroll, and experiences you step into. Tell us what you’re making.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", images: [{ url: "/work/posters/poster-1.webp" }] },
};

export default async function TalkPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const from = (await searchParams).from;
  const room = isRoom(from) ? from : null;
  // keyed: a new ?from= (a "Let's talk" clicked on this page) starts the page again
  return <Talk key={room ?? "studio"} from={room} />;
}
