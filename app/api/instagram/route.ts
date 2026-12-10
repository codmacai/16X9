import { ACCOUNTS } from "../../work/_shared/data";
import { feedOf, type FeedPost } from "../../work/_shared/instagram";

// The feeds of the accounts we run, from Instagram's official API, for the 9x16
// page's cards: { [handle]: posts }, only for the accounts that have a token
// and answered (app/work/_shared/instagram.ts). Kept for 15 minutes, then read
// again on the next visit.

export const dynamic = "force-static";
export const revalidate = 900;

export async function GET() {
  const real = ACCOUNTS.filter((a) => !a.demo);
  const read = await Promise.all(real.map(async (a) => [a.handle, await feedOf(a.handle)] as const));
  const feeds: Record<string, FeedPost[]> = {};
  for (const [handle, posts] of read) if (posts) feeds[handle] = posts;
  return Response.json(feeds);
}
