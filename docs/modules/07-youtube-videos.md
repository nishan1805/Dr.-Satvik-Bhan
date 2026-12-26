# Module: YouTube Videos

Figma: grid `886:43016`, add `888:7053`, edit `888:7272`, delete `888:7495`, empty `888:7738`.

**Code:** `src/modules/videos/`, `src/features/videos/`, `src/app/(admin)/(panel)/youtube-videos`, `src/app/api/v1/videos`.

## 1. Process flow

```mermaid
flowchart TD
    Grid(["Video grid: search by title"]) --> Add["Add video / Edit"]
    Add --> Link["Paste YouTube link *"]
    Link --> Ok{"Valid link and video found?"}
    Ok -->|"No"| Err["Show link error"] --> Link
    Ok -->|"Yes"| Dup{"Already added?"}
    Dup -->|"Yes"| Err
    Dup -->|"No"| Preview["'Details fetched from YouTube': title, thumbnail, length, channel (shown, not saved)"]
    Preview --> Edit["Title on website (max 100), Show on website"]
    Edit --> Save["Save"] --> Site["Homepage slider"]
    Grid --> Toggle["Active / Hidden toggle"] --> Site
    Grid --> Del["Delete, confirm, removed for good"] --> Site
```

## 2. Workflow: fetching details

```mermaid
sequenceDiagram
    actor A as Admin
    participant UI as Video modal
    participant R as api/v1/videos
    participant S as videos.service
    participant YT as YouTube Data API
    participant DB as videos.repository
    A->>UI: paste link
    UI->>R: GET /lookup?url=
    R->>S: lookup(url)
    S->>S: parse video id
    S->>DB: exists(video id)?
    S->>YT: videos.list(id)
    YT-->>S: title, thumbnails, duration, channel
    S-->>UI: preview
    A->>UI: save
    UI->>R: POST /videos
    R->>S: create (video checked again on the server)
    S->>DB: insert link, video id, title, visibility
    Note over S,YT: Opening the grid asks YouTube once for all videos of the page
```

Only the link, the video id, the title and the visibility are saved. The thumbnail, length and channel are shown from YouTube and never stored. The length needs the YouTube Data API (oEmbed does not return it), so length and channel need the server-only `YOUTUBE_API_KEY`. Without the key, videos can still be added (title and channel come from oEmbed), and the cards say "Details unavailable".

## 3. ER diagram

```mermaid
erDiagram
    direction LR
    youtube_videos {
        uuid id PK
        text youtube_video_id UK
        text youtube_url
        varchar title
        boolean is_visible
        uuid created_by FK "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
```

## 4. Field dictionary

#### `youtube_videos`

Videos in the homepage 'Experience Our Teaching' slider.

| Column             | Type        | Null | Key | Rule / reference             | Screen field             |
| ------------------ | ----------- | ---- | --- | ---------------------------- | ------------------------ |
| `id`               | uuid        | no   | PK  | default gen_random_uuid()    |                          |
| `youtube_video_id` | text        | no   | UK  | unique, parsed from the link |                          |
| `youtube_url`      | text        | no   |     | youtube.com or youtu.be      | YouTube link *           |
| `title`            | varchar     | no   |     | max 100                      | Title on the website     |
| `is_visible`       | boolean     | no   |     | default true                 | Show on website / Active |
| `created_by`       | uuid        | yes  | FK  | admin_profiles.id            |                          |
| `created_at`       | timestamptz | no   |     | default now()                | Added date               |
| `updated_at`       | timestamptz | no   |     | default now()                |                          |

#### Shown, not saved

| On screen    | Where it comes from                                       |
| ------------ | --------------------------------------------------------- |
| Thumbnail    | `https://i.ytimg.com/vi/<youtube_video_id>/mqdefault.jpg` |
| Length       | YouTube Data API, when the page is shown                  |
| Channel name | YouTube Data API, when the page is shown                  |

`youtube_videos` is independent of `preview_lectures`: the first is homepage marketing, the second belongs to a course.

## 5. API and rules

| Method and path                  | Purpose                                              |
| -------------------------------- | ---------------------------------------------------- |
| `GET /api/v1/videos/lookup?url=` | Check a link and preview it (`videoId` when editing) |
| `POST /api/v1/videos`            | Add                                                  |
| `PATCH /api/v1/videos/[id]`      | Edit, or only the ON switch                          |
| `DELETE /api/v1/videos/[id]`     | Delete                                               |

The list has no API: the page calls the service.

- Public slider: `is_visible` rows newest first (`created_at desc, id desc`). The admin grid uses the same order; there is no manual reordering.
- Only call the fixed YouTube API host with the parsed id; never fetch the pasted URL itself.
- A page of the grid asks for all its ids in one `videos.list` call (up to 50). The server caches the answer for an hour, so visitors to the website do not each cost a call.
- If YouTube cannot be reached, or a video was removed or made private, the card still shows the saved title and thumbnail, with "Details unavailable" in place of the length.
