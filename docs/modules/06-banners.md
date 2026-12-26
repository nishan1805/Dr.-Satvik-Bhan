# Module: Banners & Promotions

Figma: list `834:79413`, add drawers `834:79486` / `834:79646` / `834:79806`, edit `834:79966`, menus `834:83758`, delete `834:83968`, replace active `880:7065`.

**Code:** `src/modules/banners/`, `src/features/banners/`, `src/app/(admin)/(panel)/banners`, `src/app/api/v1/banners`.

## 1. Process flow

```mermaid
flowchart TD
    List(["Tabs All / Hero / Promo / Popup / Draft"]) --> Add["Add or edit drawer"]
    Add --> Place["Placement: Hero, Promo, Popup"]
    Place --> Img["Desktop and mobile image (JPG/PNG, max 1 MB)"]
    Img --> Info["Internal name *, redirect URL, start and end date, Active"]
    Info --> Valid{"Valid?"}
    Valid -->|"No"| Err["Field / upload errors"] --> Add
    Valid -->|"Yes"| Hero{"Hero (home page) banner, not a draft, active?"}
    Hero -->|"No: Promo, Popup, draft or off"| Save["Save"]
    Hero -->|"Yes"| Clash{"Another active Hero banner on any of these dates?"}
    Clash -->|"No"| Save
    Clash -->|"Yes"| Ask{"'Replace active banner?'"}
    Ask -->|"Publish & pause previous"| Swap["Pause every clashing Hero banner and save this one, in one transaction"]
    Ask -->|"Cancel"| Add
    Swap --> Site
    Save --> Site["Home page shows the live banners"]
    List --> Row["Row menu: Edit, Preview on site, Pause, Duplicate, Delete"]
    Row -->|"Delete"| Del["Confirm, remove row and stored images"]
```

| Placement   | Desktop    | Mobile    |
| ----------- | ---------- | --------- |
| Hero, Promo | 1440 × 480 | 780 × 600 |
| Popup       | 640 × 480  | 360 × 420 |

## 2. Workflow: derived status

```mermaid
stateDiagram-v2
    [*] --> Draft: is_draft
    Draft --> Scheduled: publish, starts_on in the future
    Draft --> Active: publish
    Scheduled --> Active: starts_on reached
    Active --> Inactive: paused, replaced or ends_on passed
    Scheduled --> Inactive: paused
    Inactive --> Active: turned on again (Hero: replace popup if its dates are taken)
```

Status is calculated in this order: `is_draft` = Draft; off or past `ends_on` = Inactive; `starts_on` in the future = Scheduled; otherwise Active. Dates use `Asia/Kolkata`.

## 3. ER diagram

```mermaid
erDiagram
    direction LR
    media_assets o|..o{ banners : "desktop image"
    media_assets o|..o{ banners : "mobile image"
    banners {
        uuid id PK
        text name
        banner_placement placement
        uuid desktop_asset_id FK "nullable"
        uuid mobile_asset_id FK "nullable"
        text redirect_url "nullable"
        date starts_on "nullable"
        date ends_on "nullable"
        boolean is_active
        boolean is_draft
        uuid created_by FK "nullable"
        uuid updated_by FK "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
    media_assets {
        uuid id PK
        text file_name
    }
```

## 4. Field dictionary

#### `banners`

Hero, Promo and Popup banners. Status is derived, not stored.

| Column             | Type             | Null | Key | Rule / reference                       | Screen field             |
| ------------------ | ---------------- | ---- | --- | -------------------------------------- | ------------------------ |
| `id`               | uuid             | no   | PK  | default gen_random_uuid()              |                          |
| `name`             | text             | no   |     | required                               | Banner name (internal) * |
| `placement`        | banner_placement | no   |     | default HERO                           | Placement                |
| `desktop_asset_id` | uuid             | yes  | FK  | media_assets.id; required unless draft | Desktop image            |
| `mobile_asset_id`  | uuid             | yes  | FK  | media_assets.id; required unless draft | Mobile image             |
| `redirect_url`     | text             | yes  |     | https URL, site path or #anchor        | Redirect URL (optional)  |
| `starts_on`        | date             | yes  |     | NULL = no start limit                  | Start date (optional)    |
| `ends_on`          | date             | yes  |     | >= starts_on; NULL = no end            | End date (optional)      |
| `is_active`        | boolean          | no   |     | default true                           | Active / ON toggle       |
| `is_draft`         | boolean          | no   |     | default false                          | Draft tab                |
| `created_by`       | uuid             | yes  | FK  | admin_profiles.id                      |                          |
| `updated_by`       | uuid             | yes  | FK  | admin_profiles.id                      |                          |
| `created_at`       | timestamptz      | no   |     | default now()                          |                          |
| `updated_at`       | timestamptz      | no   |     | default now()                          |                          |

## 5. Validation

The same Zod schema checks the form and the API; the service checks what needs other rows.

| Field or case   | Rule                                              |
| --------------- | ------------------------------------------------- |
| Name, placement | required                                          |
| Desktop, mobile | JPG or PNG, max 1 MB; both required unless draft  |
| Redirect URL    | empty, `https://` URL, site path or `#anchor`     |
| Start, end date | optional; end is the same as start or later       |
| Start date      | today or later when it is new or changed          |
| End date        | not in the past when publishing (not for drafts)  |
| Hero placement  | one active Hero per date; a clash opens the popup |
| Promo, Popup    | any number may run on the same dates              |

### Home page (Hero) date rule

- Both dates are included. Two ranges overlap when each starts on or before the day the other ends.
- No start date means "from the beginning"; no end date means "forever". A Hero banner with no end date therefore blocks every later one.
- Only active, published Hero banners count. Drafts and paused banners never block.
- Checked on every way a Hero banner can become live: create, edit of dates or placement, publish a draft, turn on again. An edit does not clash with itself. Duplicate makes a draft, so it is checked when published.

| Existing Hero: 1 to 10 Jan | Result                   |
| -------------------------- | ------------------------ |
| New: 1 to 10 Jan           | popup (same range)       |
| New: 10 to 15 Jan          | popup (10 Jan is shared) |
| New: 5 to 8 Jan            | popup (inside)           |
| New: 11 to 15 Jan          | saved directly           |

### "Replace active banner?" popup

- It names every Hero banner that clashes, with its dates. A long new range can clash with more than one.
- **Publish & pause previous** pauses all of them in full (not only the shared dates) and saves the new one, together or not at all.
- **Cancel** saves nothing and keeps the form as typed.
- Pausing takes effect at once. If the new banner starts later, the popup warns that the home page has no Hero banner until then.

## 6. API and rules

| Method and path                       | Purpose                                     |
| ------------------------------------- | ------------------------------------------- |
| `POST /api/v1/banners`                | Create (multipart form with the two images) |
| `PATCH /api/v1/banners/[id]`          | Edit (multipart form)                       |
| `PATCH /api/v1/banners/[id]/status`   | ON switch: `{isActive, replaceActive}`      |
| `POST /api/v1/banners/[id]/duplicate` | Copy as draft                               |
| `DELETE /api/v1/banners/bulk`         | Delete one or many: `{ids}`                 |

The list shows the newest banner first.

Row menu "Preview on site" opens the redirect URL on the website (`NEXT_PUBLIC_SITE_URL`); it is off when there is none.

The list has no API: the page calls the service. A new banner saved with Active off is a draft; switching it on publishes it.

- On a Hero clash, `POST` and `PATCH` answer 409 with code `BANNER_CONFLICT`; the message names the clashing banners. Sending the request again with `replaceActive: true` pauses them and saves, in one database function.
- The Hero rule is also enforced in the database, so two admins saving at once cannot break it:

```sql
alter table banners add constraint banners_one_live_hero
  exclude using gist (daterange(starts_on, ends_on, '[]') with &&)
  where (placement = 'HERO' and is_active and not is_draft);
```

- The SQL above belongs in a file in `supabase/migrations`, not in app code.
- "Preview on site" is built with the website. The Home design's 5-slide promo carousel is revisited then.
