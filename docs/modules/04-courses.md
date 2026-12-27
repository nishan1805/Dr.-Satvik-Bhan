# Module: Courses

Figma: list `817:50746`, wizard steps `817:50908` to `817:51308`, edit `817:51580`, menus and enums `817:60436`, modals `817:60659` to `817:61216`, website All Courses `817:54737` and Course Detail `817:54911`.

**Code:** `src/modules/courses/`, `src/features/courses/`, `src/app/(admin)/(panel)/courses`, `src/app/(website)/courses`, `src/app/api/v1/courses`.

## 1. Process flow: add or edit a course

```mermaid
flowchart TD
    List(["Courses list"]) --> Start["Add new course / Edit"]
    Start --> S1["1. Basic details: name *, category *, modes * (one or more), duration, language, student type, target years, thumbnail"]
    S1 --> S2["2. Pricing: fee and original fee per mode, instalments, Fee TBA, Upclass URL *"]
    S2 --> S3["3. Content: descriptions, syllabus modules, what's included"]
    S3 --> S4["4. Extras: free lectures, FAQs, brochure PDF, slug, page title"]
    S4 --> S5["5. Review: Edit link jumps back to any step"]
    S5 --> Publish{"Publish setting"}
    Publish -->|"Publish immediately"| P["PUBLISHED"]
    Publish -->|"Mark as upcoming"| U["UPCOMING badge"]
    Publish -->|"Save as draft"| D["DRAFT"]
    S1 -.->|"Save and exit"| Modal{"Unsaved changes"}
    Modal -->|"Save draft & exit"| D
    Modal -->|"Discard & exit"| List
    Modal -->|"Keep editing"| S1
```

"Save and exit" is available on every step, not only step 1. It asks only when something typed is not saved.

What is typed on a step is saved with "Save and continue". Modules, lectures, features and FAQs are saved as soon as they are added, edited, ticked or deleted. Leaving a draft never publishes it.

## 2. Process flow: list actions

```mermaid
flowchart TD
    List["Tabs: All / Published / Upcoming / Draft / Closed; search; filters category, mode, year, language, student type"] --> Act{"Row action"}
    Act -->|"Edit"| Edit["Open the wizard"]
    Act -->|"Duplicate"| Copy["New DRAFT with a new slug"]
    Act -->|"Change status / Visible toggle"| Upd["Update the course"]
    Act -->|"Delete"| Ask{"Confirm?"}
    Ask -->|"Yes"| Del["Delete course; batches unlinked and hidden; leads kept"]
    List --> Export["Export CSV of the ticked rows"]
```

"View live page" and "Preview" are built with the website. Status is written as Upcoming and Closed everywhere (some Figma frames say "Coming soon" and "Completed"). A course can be offered in more than one mode, each with its own price. Payment does not happen on this site: "Enrol Now" redirects to the course's checkout URL, one per course.

## 3. Workflow: course status

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> UPCOMING: mark as upcoming
    DRAFT --> PUBLISHED: publish
    UPCOMING --> PUBLISHED: enrolment opens
    PUBLISHED --> CLOSED: course completed
    CLOSED --> PUBLISHED: reopen
    PUBLISHED --> DRAFT: unpublish
```

The website shows a course when `is_visible` is true. A DRAFT is never shown, whatever the toggle says.

## 4. ER diagram

```mermaid
erDiagram
    direction LR
    media_assets o|..o{ courses : "thumbnail"
    media_assets o|..o{ courses : "brochure"
    courses ||--o{ course_modes : "offered as"
    courses ||--o{ syllabus_modules : "contains"
    courses ||--o{ preview_lectures : "previews"
    courses ||--o{ course_features : "includes"
    features ||--o{ course_features : "ticked in"
    courses ||--o{ course_faqs : "answers"
    faqs ||--o{ course_faqs : "used in"
    courses {
        uuid id PK
        text name
        text slug UK "nullable"
        course_category category "nullable"
        text duration_label "nullable"
        course_language language "nullable"
        student_type student_type "nullable"
        smallint[] target_years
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
    syllabus_modules {
        uuid id PK
        uuid course_id FK
        text title
        text topics "nullable"
        int lecture_count "nullable"
        text estimated_duration "nullable"
        timestamptz created_at
    }
    preview_lectures {
        uuid id PK
        uuid course_id FK
        text title
        text video_url
        int duration_seconds "nullable"
        text topic_tag "nullable"
        timestamptz created_at
    }
    features {
        uuid id PK
        text title
        text short_note "nullable"
        boolean is_reusable
        timestamptz created_at
    }
    course_features {
        uuid course_id PK, FK
        uuid feature_id PK, FK
        timestamptz created_at
    }
    faqs {
        uuid id PK
        text question
        text answer
        boolean is_reusable
        timestamptz created_at
    }
    course_faqs {
        uuid course_id PK, FK
        uuid faq_id PK, FK
        timestamptz created_at
    }
    media_assets {
        uuid id PK
        text file_name
    }
```

## 5. Field dictionary

#### `courses`

Master course record. Only `name` is mandatory while DRAFT. Courses that exist before this migration become DRAFT.

| Column                 | Type            | Null | Key | Rule / reference                                                    | Screen field                   |
| ---------------------- | --------------- | ---- | --- | ------------------------------------------------------------------- | ------------------------------ |
| `id`                   | uuid            | no   | PK  | default gen_random_uuid()                                           |                                |
| `name`                 | text            | no   |     | up to 160                                                           | Course name *                  |
| `slug`                 | text            | yes  | UK  | unique; required to publish                                         | URL slug                       |
| `category`             | course_category | yes  |     | required to publish                                                 | Category *                     |
| `duration_label`       | text            | yes  |     | free text                                                           | Duration                       |
| `language`             | course_language | yes  |     |                                                                     | Language                       |
| `student_type`         | student_type    | yes  |     |                                                                     | Student type                   |
| `target_years`         | smallint[]      | no   |     | default {}                                                          | Target year (multi)            |
| `short_description`    | varchar         | yes  |     | max 160                                                             | Short description              |
| `long_description`     | varchar         | yes  |     | max 1200                                                            | Long description               |
| `thumbnail_asset_id`   | uuid            | yes  | FK  | media_assets.id; JPG/PNG 1280x720, max 1 MB                         | Thumbnail                      |
| `brochure_asset_id`    | uuid            | yes  | FK  | media_assets.id; PDF, max 10 MB                                     | Course Brochure / Syllabus PDF |
| `is_fee_tba`           | boolean         | no   |     | default false; hides fees and checkout                              | Fee TBA                        |
| `allow_instalments`    | boolean         | no   |     | default false; 2 parts, 1 month apart                               | Allow instalments              |
| `upclass_checkout_url` | text            | yes  |     | https; required to publish unless is_fee_tba                        | Upclass Checkout URL *         |
| `page_title`           | text            | yes  |     | falls back to name                                                  | Page title                     |
| `status`               | course_status   | no   |     | default DRAFT                                                       | Publish settings / Status      |
| `is_visible`           | boolean         | no   |     | default true                                                        | Visible toggle                 |
| `is_featured_home`     | boolean         | no   |     | default false; lists the course in the home page's featured courses | Feature on homepage            |
| `published_at`         | timestamptz     | yes  |     |                                                                     |                                |
| `created_by`           | uuid            | yes  | FK  | admin_profiles.id                                                   |                                |
| `updated_by`           | uuid            | yes  | FK  | admin_profiles.id                                                   |                                |
| `created_at`           | timestamptz     | no   |     | default now()                                                       |                                |
| `updated_at`           | timestamptz     | no   |     | default now()                                                       |                                |

#### `course_modes`

The modes a course is offered in, one row each, with its price. Shown in the order Online, Offline, Hybrid.

| Column             | Type          | Null | Key    | Rule / reference                                           | Screen field               |
| ------------------ | ------------- | ---- | ------ | ---------------------------------------------------------- | -------------------------- |
| `course_id`        | uuid          | no   | PK, FK | courses.id, cascade                                        |                            |
| `mode`             | delivery_mode | no   | PK     | Online, Offline or Hybrid; at least one to publish         | Mode *                     |
| `fee_inr`          | numeric       | yes  |        | numeric(10,2), >= 0; required to publish unless is_fee_tba | Fee (₹)                    |
| `original_fee_inr` | numeric       | yes  |        | >= fee_inr; website shows it struck through with % off     | Original Fee (₹), optional |

#### `syllabus_modules`

Syllabus accordion on the course page.

| Column               | Type        | Null | Key | Rule / reference                     | Screen field       |
| -------------------- | ----------- | ---- | --- | ------------------------------------ | ------------------ |
| `id`                 | uuid        | no   | PK  | default gen_random_uuid()            |                    |
| `course_id`          | uuid        | no   | FK  | courses.id, cascade                  |                    |
| `title`              | text        | no   |     |                                      | Module title *     |
| `topics`             | text        | yes  |     | comma or newline separated           | Topics covered     |
| `lecture_count`      | int         | yes  |     | >= 0                                 | Lectures count     |
| `estimated_duration` | text        | yes  |     | free text                            | Estimated duration |
| `created_at`         | timestamptz | no   |     | default now(); newest is shown first |                    |

#### `preview_lectures`

Free lectures playable on the course page.

| Column             | Type        | Null | Key | Rule / reference                     | Screen field          |
| ------------------ | ----------- | ---- | --- | ------------------------------------ | --------------------- |
| `id`               | uuid        | no   | PK  | default gen_random_uuid()            |                       |
| `course_id`        | uuid        | no   | FK  | courses.id, cascade                  |                       |
| `title`            | text        | no   |     |                                      | Lecture title *       |
| `video_url`        | text        | no   |     | allowed hosts: Upclass, YouTube      | Upclass lecture URL * |
| `duration_seconds` | int         | yes  |     | entered as mm:ss or hh:mm:ss         | Duration              |
| `topic_tag`        | text        | yes  |     |                                      | Topic tag             |
| `created_at`       | timestamptz | no   |     | default now(); newest is shown first |                       |

#### `features`

'What's included' items: the 8 presets plus custom ones.

| Column        | Type        | Null | Key | Rule / reference                      | Screen field              |
| ------------- | ----------- | ---- | --- | ------------------------------------- | ------------------------- |
| `id`          | uuid        | no   | PK  | default gen_random_uuid()             |                           |
| `title`       | text        | no   |     |                                       | Feature title *           |
| `short_note`  | text        | yes  |     |                                       | Short note                |
| `is_reusable` | boolean     | no   |     | default false; the 8 presets are true | Save to reusable features |
| `created_at`  | timestamptz | no   |     | default now(); newest is shown first  |                           |

#### `course_features`

Features ticked for a course.

| Column       | Type        | Null | Key    | Rule / reference                     | Screen field             |
| ------------ | ----------- | ---- | ------ | ------------------------------------ | ------------------------ |
| `course_id`  | uuid        | no   | PK, FK | courses.id, cascade                  |                          |
| `feature_id` | uuid        | no   | PK, FK | features.id, cascade                 | What's included checkbox |
| `created_at` | timestamptz | no   |        | default now(); newest is shown first |                          |

#### `faqs`

Every question and answer. A chip shows the question, shortened.

| Column        | Type        | Null | Key | Rule / reference                                 | Screen field          |
| ------------- | ----------- | ---- | --- | ------------------------------------------------ | --------------------- |
| `id`          | uuid        | no   | PK  | default gen_random_uuid()                        |                       |
| `question`    | text        | no   |     |                                                  | Question *            |
| `answer`      | text        | no   |     |                                                  | Answer *              |
| `is_reusable` | boolean     | no   |     | default false; reusable ones are quick-add chips | Save to reusable FAQs |
| `created_at`  | timestamptz | no   |     | default now(); newest is shown first             |                       |

#### `course_faqs`

Which FAQs a course shows.

| Column       | Type        | Null | Key    | Rule / reference                     | Screen field |
| ------------ | ----------- | ---- | ------ | ------------------------------------ | ------------ |
| `course_id`  | uuid        | no   | PK, FK | courses.id, cascade                  |              |
| `faq_id`     | uuid        | no   | PK, FK | faqs.id, cascade                     | Course FAQs  |
| `created_at` | timestamptz | no   |        | default now(); newest is shown first |              |

## 6. Rules

### Order

There is no manual reordering anywhere. Every list, including the items inside a course, shows the newest first (`created_at desc, id desc`). Saving a course keeps each item's `created_at`: items are updated by id, never deleted and re-created, and items added in one save get their times in the order they were added.

So the syllabus reads newest first too: to show Module 1, 2, 3 on the website, add them as 3, 2, 1. The same goes for free lectures.

### Modes and fees

- Each ticked mode has its own Fee and Original Fee in step 2. Unticking a mode removes its price.
- Publishing needs at least one mode, and a fee for every ticked mode unless the fee is TBA.
- The list shows the modes as "Online, Hybrid" and the fees in the same order as "₹22,000 / ₹28,000"; the CSV export does the same.
- The Mode filter finds every course that has that mode.
- A batch keeps its own copy of a mode and price (see [Batches](05-batches.md)), so changing them here does not change existing batches.

### Target years

There is no target year table: each course keeps its years in `courses.target_years`, such as `{2027, 2028}`. The current year comes from the server date (Asia/Kolkata), so nobody has to add years.

| Where       | Years offered (in 2026)                                          |
| ----------- | ---------------------------------------------------------------- |
| Course form | 2026 to 2029, plus any year already saved on the course edited   |
| List filter | 2024 to 2029 (two past years to three ahead); no query is needed |

- One small helper builds both ranges.
- A course matches the filter when its `target_years` contains the year; the column has a GIN index.
- A course whose years are all more than two years old cannot be filtered by year. It is still listed under "All" and found by search.

### FAQs and features

- Each one is edited and deleted inside the wizard, next to where it is ticked or added. There is no separate page.
- An edit changes every course that uses it.
- Deleting asks first and says how many courses will lose it.
- One that is not saved for reuse is shown only on the course it was written for.

## 7. API

| Method and path                                               | Purpose                                     |
| ------------------------------------------------------------- | ------------------------------------------- |
| `GET /api/v1/courses`                                         | Dropdown options: 10 at a time, with search |
| `POST /api/v1/courses`                                        | Create a draft from step 1                  |
| `PATCH`, `DELETE /api/v1/courses/[id]`                        | Save a step, delete                         |
| `PATCH /api/v1/courses/[id]/status`                           | Publish, change status, Visible, homepage   |
| `POST /api/v1/courses/[id]/duplicate`                         | Copy as draft                               |
| `DELETE /api/v1/courses/bulk`                                 | Delete the ticked courses                   |
| `GET /api/v1/courses/export`                                  | CSV                                         |
| `POST /api/v1/courses/upload-urls`                            | Where to upload a thumbnail or brochure     |
| `POST /api/v1/courses/[id]/[kind]`                            | Add a module, lecture, feature or FAQ       |
| `PATCH`, `PUT`, `DELETE /api/v1/courses/[id]/[kind]/[itemId]` | Edit, tick or untick, delete an item        |

`[kind]` is `modules`, `lectures`, `features` or `faqs`. The list and the wizard pages have no read API: the server pages call the services.

- One Zod schema per step for the form; publishing also checks category, at least one mode, URL slug, and each mode's fee and the checkout URL unless the fee is TBA. A course that is on the website cannot lose one of these. A mode added to such a course in step 1 has no fee until step 2 is saved, and step 2 does not save without it.
- Each write is one statement or one database function. Steps 1 and 2 use two: the course, then its modes and prices. If the second fails the step shows an error, and saving again completes it.
- A thumbnail or brochure goes straight from the browser to storage; the server reads its first bytes before recording it.
- "Batches" column is a count from `batches.course_id`, added with the Batches module. Deleting a course will then also hide its batches.
- Slug is generated from the name, editable, unique.

## 8. Where this differs from the Figma design

| Design shows                            | We build                                                  |
| --------------------------------------- | --------------------------------------------------------- |
| Drag to reorder syllabus and lectures   | No reordering; newest first                               |
| Export as CSV and as Excel (.xlsx)      | CSV only (opens in Excel; .xlsx would need a new library) |
| "Coming soon" and "Completed" in places | "Upcoming" and "Closed"                                   |
| Only "Add" for features and FAQs        | Add, edit and delete inside the wizard                    |

## 9. Status

Built: the database (migration `20261227100000`), the list, the five wizard steps and the edit screen.

Built later: "Preview" and "View live page" (with the website), the "Batches" count (with the Batches module).
