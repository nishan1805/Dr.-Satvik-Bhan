# Complete Project ER Diagram

Proposed Supabase (PostgreSQL) schema for the whole project: `auth_users` (Supabase's `auth.users`) plus 18 app tables. It is a design for review, not a migration that has run.

Read it with the module files; each has the field-by-field table with the matching screen field.

## 1. Diagram (all tables, all columns)

Solid line = required foreign key. Dotted line = nullable foreign key.

```mermaid
erDiagram
    direction LR
    auth_users ||--o| admin_profiles : "has profile"
    media_assets o|..o{ admin_profiles : "avatar"
    admin_profiles o|..o{ media_assets : "uploads"
    media_assets o|..o{ courses : "thumbnail"
    media_assets o|..o{ courses : "brochure"
    media_assets o|..o{ banners : "desktop image"
    media_assets o|..o{ banners : "mobile image"
    media_assets ||--o| gallery_photos : "file"
    courses ||--o{ course_modes : "offered as"
    courses ||--o{ course_target_years : "targets"
    target_years ||--o{ course_target_years : "used by"
    courses ||--o{ syllabus_modules : "contains"
    courses ||--o{ course_features : "includes"
    features ||--o{ course_features : "ticked in"
    courses ||--o{ preview_lectures : "previews"
    courses ||--o{ course_faqs : "answers"
    saved_faqs o|..o{ course_faqs : "copied into"
    courses o|..o{ batches : "scheduled as"
    courses o|..o{ leads : "interests"
    batches o|..o{ leads : "enquired on"
    leads o|..o{ notifications : "raises"
    batches o|..o{ notifications : "raises"
    admin_profiles o|..o{ courses : "created by"
    admin_profiles o|..o{ courses : "updated by"
    admin_profiles o|..o{ batches : "created by"
    admin_profiles o|..o{ batches : "updated by"
    admin_profiles o|..o{ leads : "updated by"
    admin_profiles ||--o{ notifications : "recipient id"
    admin_profiles o|..o{ notifications : "actor id"
    admin_profiles o|..o{ banners : "created by"
    admin_profiles o|..o{ banners : "updated by"
    admin_profiles o|..o{ youtube_videos : "created by"
    admin_profiles o|..o{ gallery_photos : "created by"
    auth_users {
        uuid id PK
        text email UK
        text encrypted_password
        timestamptz last_sign_in_at "nullable"
    }
    admin_profiles {
        uuid id PK, FK
        text full_name
        admin_role role
        uuid avatar_asset_id FK "nullable"
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }
    media_assets {
        uuid id PK
        text bucket
        text storage_path UK
        text file_name
        text mime_type
        int size_bytes
        int width_px "nullable"
        int height_px "nullable"
        uuid uploaded_by FK "nullable"
        timestamptz created_at
    }
    courses {
        uuid id PK
        text name
        text slug UK "nullable"
        course_category category "nullable"
        text duration_label "nullable"
        course_language language "nullable"
        student_type student_type "nullable"
        varchar short_description "nullable"
        varchar long_description "nullable"
        uuid thumbnail_asset_id FK "nullable"
        uuid brochure_asset_id FK "nullable"
        boolean is_fee_tba
        boolean allow_instalments
        text upclass_checkout_url "nullable"
        text page_title "nullable"
        course_status status
        boolean is_visible
        boolean is_featured_home
        timestamptz published_at "nullable"
        uuid created_by FK "nullable"
        uuid updated_by FK "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
    course_modes {
        uuid course_id PK, FK
        delivery_mode mode PK
        numeric fee_inr "nullable"
        numeric original_fee_inr "nullable"
    }
    target_years {
        smallint year PK
        boolean is_active
    }
    course_target_years {
        uuid course_id PK, FK
        smallint year PK, FK
    }
    syllabus_modules {
        uuid id PK
        uuid course_id FK
        text title
        text topics "nullable"
        int lecture_count "nullable"
        text estimated_duration "nullable"
        int sort_order
    }
    features {
        uuid id PK
        text title
        text short_note "nullable"
        boolean is_reusable
        int sort_order
    }
    course_features {
        uuid course_id PK, FK
        uuid feature_id PK, FK
        int sort_order
    }
    preview_lectures {
        uuid id PK
        uuid course_id FK
        text title
        text video_url
        int duration_seconds "nullable"
        text topic_tag "nullable"
        int sort_order
    }
    saved_faqs {
        uuid id PK
        text chip_label
        text question
        text answer
        timestamptz created_at
    }
    course_faqs {
        uuid id PK
        uuid course_id FK
        uuid saved_faq_id FK "nullable"
        text question
        text answer
        int sort_order
    }
    batches {
        uuid id PK
        uuid course_id FK "nullable"
        text name
        date start_date "nullable"
        text start_date_label "nullable"
        weekday[] class_days
        time class_start_time "nullable"
        time class_end_time "nullable"
        delivery_mode mode
        text venue "nullable"
        live_class_access live_class_access "nullable"
        batch_status status
        boolean is_visible
        boolean show_on_upcoming
        uuid created_by FK "nullable"
        uuid updated_by FK "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
    leads {
        uuid id PK
        text full_name
        text phone
        text email "nullable"
        uuid course_id FK "nullable"
        uuid batch_id FK "nullable"
        text course_interest_label "nullable"
        smallint target_year "nullable"
        text message "nullable"
        lead_source source
        text source_page
        lead_status status
        jsonb notes
        timestamptz follow_up_at "nullable"
        follow_up_channel follow_up_channel "nullable"
        text follow_up_note "nullable"
        timestamptz follow_up_reminded_at "nullable"
        uuid updated_by FK "nullable"
        timestamptz received_at
        timestamptz updated_at
    }
    notifications {
        uuid id PK
        uuid recipient_id FK
        notification_type type
        text title
        text body "nullable"
        uuid lead_id FK "nullable"
        uuid batch_id FK "nullable"
        uuid actor_id FK "nullable"
        timestamptz read_at "nullable"
        timestamptz created_at
    }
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
        int sort_order
        uuid created_by FK "nullable"
        uuid updated_by FK "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
    youtube_videos {
        uuid id PK
        text youtube_video_id UK
        text youtube_url
        varchar title
        video_category category
        text thumbnail_url
        int duration_seconds
        text channel_name "nullable"
        boolean is_visible
        int sort_order
        uuid created_by FK "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
    gallery_photos {
        uuid id PK
        uuid asset_id FK, UK
        text title
        text alt_text
        boolean is_visible
        int sort_order
        uuid created_by FK "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
```

## 2. Which module owns which table

| Module                                 | Tables                                                                                                                                                               |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Authentication](01-authentication.md) | `auth_users`, `admin_profiles`                                                                                                                                       |
| [Dashboard](02-dashboard.md)           | `notifications` (all cards are calculated)                                                                                                                           |
| [Leads](03-leads.md)                   | `leads`                                                                                                                                                              |
| [Courses](04-courses.md)               | `courses`, `course_modes`, `target_years`, `course_target_years`, `syllabus_modules`, `features`, `course_features`, `preview_lectures`, `saved_faqs`, `course_faqs` |
| [Batches](05-batches.md)               | `batches`                                                                                                                                                            |
| [Banners](06-banners.md)               | `banners`                                                                                                                                                            |
| [YouTube Videos](07-youtube-videos.md) | `youtube_videos`                                                                                                                                                     |
| [Gallery](08-gallery.md)               | `gallery_photos`                                                                                                                                                     |
| Shared                                 | `media_assets`                                                                                                                                                       |

## 3. Shared table

#### `media_assets`

One row per file in Supabase Storage.

| Column         | Type        | Null | Key | Rule / reference                     | Screen field           |
| -------------- | ----------- | ---- | --- | ------------------------------------ | ---------------------- |
| `id`           | uuid        | no   | PK  | default gen_random_uuid()            |                        |
| `bucket`       | text        | no   |     | storage bucket                       |                        |
| `storage_path` | text        | no   | UK  | server-generated, unique             |                        |
| `file_name`    | text        | no   |     | display only, never used as the path | Filename               |
| `mime_type`    | text        | no   |     | allow-list per upload type           | JPG / PNG / WebP / PDF |
| `size_bytes`   | int         | no   |     | limit per upload type                | File size              |
| `width_px`     | int         | yes  |     | images only                          |                        |
| `height_px`    | int         | yes  |     | images only                          |                        |
| `uploaded_by`  | uuid        | yes  | FK  | admin_profiles.id                    |                        |
| `created_at`   | timestamptz | no   |     | default now()                        |                        |

## 4. Foreign keys and delete behaviour

| Child column                     | Parent           | On delete |
| -------------------------------- | ---------------- | --------- |
| `admin_profiles.id`              | `auth_users`     | CASCADE   |
| `admin_profiles.avatar_asset_id` | `media_assets`   | SET NULL  |
| `media_assets.uploaded_by`       | `admin_profiles` | SET NULL  |
| `courses.thumbnail_asset_id`     | `media_assets`   | RESTRICT  |
| `courses.brochure_asset_id`      | `media_assets`   | RESTRICT  |
| `banners.desktop_asset_id`       | `media_assets`   | RESTRICT  |
| `banners.mobile_asset_id`        | `media_assets`   | RESTRICT  |
| `gallery_photos.asset_id`        | `media_assets`   | RESTRICT  |
| `course_modes.course_id`         | `courses`        | CASCADE   |
| `course_target_years.course_id`  | `courses`        | CASCADE   |
| `course_target_years.year`       | `target_years`   | RESTRICT  |
| `syllabus_modules.course_id`     | `courses`        | CASCADE   |
| `course_features.course_id`      | `courses`        | CASCADE   |
| `course_features.feature_id`     | `features`       | RESTRICT  |
| `preview_lectures.course_id`     | `courses`        | CASCADE   |
| `course_faqs.course_id`          | `courses`        | CASCADE   |
| `course_faqs.saved_faq_id`       | `saved_faqs`     | SET NULL  |
| `batches.course_id`              | `courses`        | SET NULL  |
| `leads.course_id`                | `courses`        | SET NULL  |
| `leads.batch_id`                 | `batches`        | SET NULL  |
| `notifications.lead_id`          | `leads`          | CASCADE   |
| `notifications.batch_id`         | `batches`        | CASCADE   |
| `courses.created_by`             | `admin_profiles` | SET NULL  |
| `courses.updated_by`             | `admin_profiles` | SET NULL  |
| `batches.created_by`             | `admin_profiles` | SET NULL  |
| `batches.updated_by`             | `admin_profiles` | SET NULL  |
| `leads.updated_by`               | `admin_profiles` | SET NULL  |
| `notifications.recipient_id`     | `admin_profiles` | CASCADE   |
| `notifications.actor_id`         | `admin_profiles` | SET NULL  |
| `banners.created_by`             | `admin_profiles` | SET NULL  |
| `banners.updated_by`             | `admin_profiles` | SET NULL  |
| `youtube_videos.created_by`      | `admin_profiles` | SET NULL  |
| `gallery_photos.created_by`      | `admin_profiles` | SET NULL  |

`RESTRICT` on media means the service removes or replaces the reference before it deletes the file.

## 5. Constraints for the migrations

- Unique: `courses.slug`, `media_assets.storage_path`, `youtube_videos.youtube_video_id`, `gallery_photos.asset_id`.
- Checks: fees `>= 0`; `original_fee_inr >= fee_inr`; `class_end_time > class_start_time`; `ends_on >= starts_on`.
- Banner exclusion constraint: see [Banners](06-banners.md).
- Indexes on every foreign key, plus `courses(status, is_visible)`, `batches(status, start_date)`, `leads(status, received_at)`, `notifications(recipient_id, read_at)`.
- `updated_at` is maintained by a trigger.
- `admin_profiles` and `media_assets` reference each other: create both tables first, then add the two foreign keys.
- Row Level Security is enabled on every table. Anonymous users get no direct access to `leads`, `notifications` or `admin_profiles`.
