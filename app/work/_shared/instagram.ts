// ===========================================================================
// THE ACCOUNTS' OWN FEEDS — each account we run, read from Instagram's official
// API (the Instagram API with Instagram Login): its latest posts, as they are
// on Instagram, for the grid in its card on the 9x16 page (accounts-916.tsx).
// Read on the server only (app/api/instagram/route.ts), never in the browser:
// the tokens stay on the server.
//
// Each account needs its own access token, set in the site's environment
// (Vercel → the project → Settings → Environment Variables) as
//   INSTAGRAM_TOKEN_<HANDLE>   the handle in capitals, anything but letters and
//                              digits as "_": ded_cafe → INSTAGRAM_TOKEN_DED_CAFE,
//                              dlish.ae → INSTAGRAM_TOKEN_DLISH_AE
// A token comes from the studio's app on Meta for Developers (Instagram →
// API setup with Instagram login → Generate access tokens → add the account).
// The account must be a professional one (Business or Creator). A token lasts
// 60 days; it is renewed once a day while the site reads with it. An account
// without a token (or whose read fails) shows the posts listed for it in
// data.ts instead.
// ===========================================================================

/** One post in an account's feed, ready for the grid. */
export type FeedPost = {
  id: string;
  /** the picture: the photo, a video's cover, or an album's first picture */
  image: string;
  /** a video's own file, played while its tile is pointed at */
  video?: string;
  /** the post on Instagram */
  link: string;
};

const API = "https://graph.instagram.com";
const FRESH = 900; // seconds a feed is kept before it's read again
const COUNT = 9; // three rows of three fill a card's 9:16 frame

/** the name of the variable holding an account's token: dlish.ae → INSTAGRAM_TOKEN_DLISH_AE */
export const tokenName = (handle: string) => `INSTAGRAM_TOKEN_${handle.toUpperCase().replace(/[^A-Z0-9]+/g, "_")}`;

type ApiMedia = {
  id: string;
  media_type?: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  media_url?: string;
  thumbnail_url?: string;
  permalink?: string;
};

/** An account's latest posts, or null without a token or when Instagram doesn't answer. */
export async function feedOf(handle: string): Promise<FeedPost[] | null> {
  const token = process.env[tokenName(handle)];
  if (!token) return null;
  // keep the token alive: a long-lived token renewed at least every 60 days doesn't run out
  // (at most once a day; Instagram only renews one that's a day old)
  fetch(`${API}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`, {
    next: { revalidate: 86400 },
  }).catch(() => {});
  try {
    const fields = "id,media_type,media_url,thumbnail_url,permalink";
    const res = await fetch(`${API}/me/media?fields=${fields}&limit=${COUNT + 3}&access_token=${encodeURIComponent(token)}`, {
      next: { revalidate: FRESH },
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { data?: ApiMedia[] };
    const posts = (body.data ?? []).flatMap((m): FeedPost[] => {
      const video = m.media_type === "VIDEO";
      const image = video ? m.thumbnail_url : m.media_url;
      if (!image || !m.permalink) return [];
      return [{ id: m.id, image, video: video ? m.media_url : undefined, link: m.permalink }];
    });
    return posts.length ? posts.slice(0, COUNT) : null;
  } catch {
    return null;
  }
}
