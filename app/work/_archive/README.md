# 9x16 work — archived

Earlier versions of the 9x16 page, kept as they were (a folder starting with `_` is never a page of its
own). `accounts-grid.tsx` is the page as it first was: the opening frame of reels (`../intro-916.tsx`,
in use again), the accounts as black cards with their reels (`account-reels.tsx`), and an account
opened in the page as its Instagram profile (`../profile.tsx`). To bring it back, have
`app/work/page.tsx` render it in place of `Accounts`.

## The accounts as cards with the live profile feed

`live-cards-916.tsx` (with `live-cards.module.css`) opened the page on the accounts as black cards,
three to a row, with each account's live Instagram profile embed coming up in its frame on hover.
Instagram's profile embed brings its own header and only two rows of posts, so the grid of posts in
`../accounts-916.tsx` took its place.

## The opening as a line of phones

`live-phones-916.tsx` (with `live-phones.module.css`) is the 9x16 opening as it was before the accounts
went back to black cards: a sideways line of phones, each showing an account's live Instagram feed all
the time. To bring it back, have `app/work/accounts.tsx` import it in place of `./live-916`.

## Behind the scenes, on a film's page

`bts-screen.tsx` (with `bts-screen.module.css`, and `screen-bar.tsx` / `screen-bar.module.css` for
its bar) is the section that came after the case on a film's page: the film in an old television's
curved glass, "Watch behind the scenes" over it, playing the behind-the-scenes film in the glass. To
bring it back, render `<BtsScreen film={film} root={scrollRef} reduce={reduce} />` after `<Story />`
in `app/work/detail.tsx`.
