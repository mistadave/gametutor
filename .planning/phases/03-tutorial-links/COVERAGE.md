# API Coverage — YouTube oEmbed

The portal calls one foreign service: `https://www.youtube.com/oembed`, from the member's own browser, only while a link is being added (D-10, D-16, plan 03-06). It needs no key and no contract.

| capability | decision | reason |
|------------|----------|--------|
| Title of a video by its address | INTEGRATE | LNK-03: the title is filled in and can be changed |
| Title of a playlist by its address | INTEGRATE | LNK-03 and D-16: the user wants playlists treated like single videos (2026-12-28). Measured the same day: 200 with CORS headers and the playlist title, 400 for an unknown playlist |
| Title for a channel or an address at `music.youtube.com` | OPT-OUT | D-16: the member types the title |
| Name and address of the channel (`author_name`, `author_url`) | OPT-OUT | No field of a link needs it, and storing it would add data to the privacy notice |
| Preview image (`thumbnail_url` with its size) | OPT-OUT | D-06: no preview images and no request to another site when a page is shown |
| Embedded player (`html` with its size) | OPT-OUT | D-09: links open in a new tab; a player would load foreign code into the portal |
| Size limits (`maxwidth`, `maxheight`) | OPT-OUT | They only change the player and the preview image, which are not used |
| Answer as XML (`format=xml`) | OPT-OUT | JSON holds the same data and needs no parser of its own |
| Request while a page is viewed or a link is edited | OPT-OUT | D-10: only while adding, so that visitors stay unknown to YouTube |

The word "Data API" in the plans means the portal's own Supabase functions, not a foreign service. Their complete list is checked by pgTAP (`members_access.test.sql`).
