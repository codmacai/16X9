// ===========================================================================
// THE ACCOUNTS' OWN FEEDS — each account we run, read from Instagram's official
// API: its latest posts, newest first, as its grid on Instagram has them, for
// the grid in its card on the 9x16 page (accounts-916.tsx). Read on the server
// only (app/api/instagram/route.ts), never in the browser: tokens stay on the
// server.
//
// One connection does every account: the studio's own Instagram account.
// Through Instagram's Business Discovery, a professional account can read the
// public posts of any other Business or Creator account by its handle, so the
// clients' accounts need nothing from them. Set in the site's environment
// (Vercel → the project → Settings → Environment Variables):
//   INSTAGRAM_STUDIO_TOKEN   a token for the studio's Instagram account, from the
//                            studio's app on Meta for Developers (Instagram API
//                            with Facebook Login: instagram_basic,
//                            pages_show_list, pages_read_engagement,
//                            business_management). A system user's token from
//                            Meta Business settings doesn't run out.
//   INSTAGRAM_STUDIO_ID      (optional) the studio's Instagram account ID; found
//                            from the token's Facebook Page when not set
// The studio's account must be a professional one linked to a Facebook Page.
// An account that is a personal one can't be read this way: its card shows its
// logo.
//
// An account can also be read with its own token instead, if one is ever set:
//   INSTAGRAM_TOKEN_<HANDLE>  the handle in capitals, anything but letters and
//                             digits as "_": dlish.ae → INSTAGRAM_TOKEN_DLISH_AE
// (Instagram API with Instagram Login; renewed once a day while it's read).
// ===========================================================================

/** One post in an account's feed, ready for the grid. */
export type FeedPost = {
  id: string;
  /** the picture: the photo, a video's cover, or an album's first picture (a video given without
   *  a cover shows its own first frame) */
  image?: string;
  /** a video's own file, played while its tile is pointed at */
  video?: string;
  /** the post on Instagram */
  link: string;
  /** what Instagram marks on its tile: an album, a reel, or nothing for a photo */
  kind: "photo" | "album" | "reel";
};

const IG = "https://graph.instagram.com";
const FB = "https://graph.facebook.com";
const FRESH = 900; // seconds a feed is kept before it's read again
const DAY = 86400;
export const FEED_COUNT = 12; // four rows of three, in Instagram's 3:4 tiles, fill a card's 9:16 frame
const ASK = FEED_COUNT + 6; // a few more, for any Instagram gives without a picture

/** the name of the variable holding an account's own token: dlish.ae → INSTAGRAM_TOKEN_DLISH_AE */
export const tokenName = (handle: string) => `INSTAGRAM_TOKEN_${handle.toUpperCase().replace(/[^A-Z0-9]+/g, "_")}`;

type ApiMedia = {
  id: string;
  media_type?: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  media_product_type?: string;
  media_url?: string;
  thumbnail_url?: string;
  permalink?: string;
};

// every field the grid uses; if Instagram won't give one of them, the plain ones
const RICH = "id,media_type,media_product_type,media_url,thumbnail_url,permalink";
const PLAIN = "id,media_type,media_url,permalink";

const isVideo = (url?: string) => !!url && /\.mp4(\?|$)/i.test(url);

/** Instagram's media as the grid's posts, newest first */
export const postsOf = (media: ApiMedia[]): FeedPost[] =>
  media
    .flatMap((m): FeedPost[] => {
      if (!m.permalink) return [];
      // an album whose first is a video gives the video as its file
      const moving = m.media_type === "VIDEO" || isVideo(m.media_url);
      const video = moving ? m.media_url : undefined;
      const image = moving ? m.thumbnail_url : m.media_url;
      if (!image && !video) return [];
      const kind = m.media_type === "CAROUSEL_ALBUM" ? "album" : moving ? "reel" : "photo";
      return [{ id: m.id, image, video, link: m.permalink, kind }];
    })
    .slice(0, FEED_COUNT);

async function read<T>(url: string, revalidate = FRESH): Promise<T | null> {
  try {
    const res = await fetch(url, { next: { revalidate } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** an account read with its own token (Instagram API with Instagram Login) */
async function ownFeed(token: string): Promise<FeedPost[] | null> {
  const key = encodeURIComponent(token);
  // keep the token alive: a long-lived token renewed at least every 60 days doesn't run out
  // (at most once a day; Instagram only renews one that's a day old)
  fetch(`${IG}/refresh_access_token?grant_type=ig_refresh_token&access_token=${key}`, { next: { revalidate: DAY } }).catch(() => {});
  for (const fields of [RICH, PLAIN]) {
    const body = await read<{ data?: ApiMedia[] }>(`${IG}/me/media?fields=${fields}&limit=${ASK}&access_token=${key}`);
    if (body?.data) return postsOf(body.data);
  }
  return null;
}

/** the studio's own Instagram account: set, or found through the token's Facebook Page */
async function studioId(token: string): Promise<string | null> {
  const set = process.env.INSTAGRAM_STUDIO_ID;
  if (set) return set;
  const body = await read<{ data?: { instagram_business_account?: { id: string } }[] }>(
    `${FB}/me/accounts?fields=instagram_business_account&access_token=${encodeURIComponent(token)}`,
    DAY
  );
  return body?.data?.find((p) => p.instagram_business_account)?.instagram_business_account?.id ?? null;
}

/** any Business or Creator account, read through the studio's own (Business Discovery) */
async function discovered(token: string, handle: string): Promise<FeedPost[] | null> {
  const id = await studioId(token);
  if (!id) return null;
  for (const fields of [RICH, PLAIN]) {
    const ask = encodeURIComponent(`business_discovery.username(${handle}){media.limit(${ASK}){${fields}}}`);
    const body = await read<{ business_discovery?: { media?: { data?: ApiMedia[] } } }>(
      `${FB}/${id}?fields=${ask}&access_token=${encodeURIComponent(token)}`
    );
    const media = body?.business_discovery?.media?.data;
    if (media) return postsOf(media);
  }
  return null;
}

/** An account's latest posts, or null when nothing can read them or Instagram doesn't answer. */
export async function feedOf(handle: string): Promise<FeedPost[] | null> {
  const own = process.env[tokenName(handle)];
  if (own) {
    const posts = await ownFeed(own);
    if (posts?.length) return posts;
  }
  const studio = process.env.INSTAGRAM_STUDIO_TOKEN;
  if (studio) {
    const posts = await discovered(studio, handle);
    if (posts?.length) return posts;
  }
  return null;
}
