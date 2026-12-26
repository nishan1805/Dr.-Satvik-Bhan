# Module: Gallery

Figma: grid `876:88812`, upload `876:88965`, edit `897:8093`, delete `876:88932`, empty `897:8474`.

**Code:** `src/modules/gallery/`, `src/features/gallery/`, `src/app/(admin)/(panel)/gallery`, `src/app/api/v1/gallery`.

## 1. Process flow

```mermaid
flowchart TD
    Grid(["Photo grid: search by title"]) --> Up["Upload photos"]
    Up --> Pick["Drop or browse: PNG, JPG, WebP, max 5 MB each"]
    Pick --> Check{"Each file valid?"}
    Check -->|"No"| Reject["Reject that file with a reason"] --> Pick
    Check -->|"Yes"| Queue["Queue: title and alt text per photo; remove unwanted"]
    Queue --> Show["Show on website toggle"]
    Show --> Upload["Upload"] --> Site["A Look Inside Our Institute"]
    Grid --> Edit["Edit title, alt text, visibility"] --> Site
    Grid --> Del{"Delete photo?"}
    Del -->|"Yes"| Gone["Remove row and file"] --> Site
    Del -->|"Cancel"| Grid
```

## 2. Workflow: upload

```mermaid
sequenceDiagram
    actor A as Admin
    participant UI as Upload modal
    participant R as api/v1/gallery
    participant S as gallery.service
    participant ST as Supabase Storage
    participant DB as gallery.repository
    A->>UI: choose files
    UI->>R: request upload URLs (type, size)
    R->>S: validate, generate paths
    S-->>UI: signed upload URLs
    UI->>ST: upload files
    UI->>R: POST /gallery (paths, titles, alt texts)
    R->>S: verify stored type and size
    S->>DB: insert media_assets + gallery_photos (one function, `add_gallery_photos`)
    S-->>UI: created photos
```

A file that uploads but is never saved is an orphan. A scheduled cleanup for these is not built yet.

Limits: 20 photos in one upload, title 120 characters, alt text 200.

## 3. ER diagram

```mermaid
erDiagram
    direction LR
    media_assets ||--o| gallery_photos : "file"
    gallery_photos {
        uuid id PK
        uuid asset_id FK, UK
        text title
        text alt_text
        boolean is_visible
        uuid created_by FK "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
    media_assets {
        uuid id PK
        text file_name
    }
```

## 4. Field dictionary

#### `gallery_photos`

Photos in 'A Look Inside Our Institute'.

| Column       | Type        | Null | Key    | Rule / reference                                | Screen field    |
| ------------ | ----------- | ---- | ------ | ----------------------------------------------- | --------------- |
| `id`         | uuid        | no   | PK     | default gen_random_uuid()                       |                 |
| `asset_id`   | uuid        | no   | FK, UK | media_assets.id, unique; PNG/JPG/WebP, max 5 MB | Photo file      |
| `title`      | text        | no   |        |                                                 | Title           |
| `alt_text`   | text        | no   |        |                                                 | Alt Text        |
| `is_visible` | boolean     | no   |        | default true                                    | Show on website |
| `created_by` | uuid        | yes  | FK     | admin_profiles.id                               |                 |
| `created_at` | timestamptz | no   |        | default now()                                   |                 |
| `updated_at` | timestamptz | no   |        | default now()                                   |                 |

`media_assets` fields are listed in [complete-er-diagram.md](complete-er-diagram.md).

## 5. API and rules

| Method and path                    | Purpose                     |
| ---------------------------------- | --------------------------- |
| `POST /api/v1/gallery/upload-urls` | Signed upload URLs          |
| `POST /api/v1/gallery`             | Create records              |
| `PATCH /api/v1/gallery/[id]`       | Edit, or only the ON switch |
| `DELETE /api/v1/gallery/[id]`      | Delete                      |

The list has no API: the page calls the service.

- Public: `is_visible` rows newest first (`created_at desc, id desc`), as is the admin grid; there is no manual reordering. `alt_text` goes into the image `alt`.
- Delete the row first, then the file; a failed file delete is logged, and left for the cleanup job.
