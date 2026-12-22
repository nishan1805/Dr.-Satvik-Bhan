# Dr. Satvik Bhan Classes — Entity Relationship Diagram (ERD)

**Document type:** Proposed logical database design / developer handoff  
**Scope:** Public website, admin panel, course catalogue, batches, admission enquiries, CMS and settings.

## 1. Basis and boundaries

- [Source Figma design](https://www.figma.com/design/n7mWe349OwwgPUpxdE4Zjv/Dr.-Satvik-Bhan-Classes?node-id=0-1)
- [Editable FigJam ERDs and workflows](https://www.figma.com/board/JptpqaUMCbVpSD0wCJdp3b)
- Companion functional document: `01_Process_and_Workflow.md`

This is a **proposed logical model derived from the reviewed design**, not a reverse-engineered production database or confirmed SQL migration. It consolidates 22 distinct entities into three related domains. Fields, normalization choices, audit metadata, constraints and optional relationships are recommendations where the design does not specify an implementation.

Upclass is the external checkout and student-access destination shown by the Figma design. The model does **not** assume a local student account, payment, enrollment, attendance, exam or LMS database, nor any confirmed Upclass API or webhook. An `Enrolled` lead is a CRM status, not a payment transaction.

## 2. Reading the diagrams

- **PK** = primary key.
- **FK** = foreign key.
- **UK** = unique key.
- `||` = exactly one, `o|` = zero or one, `o{` = zero or many, `|{` = one or many.
- Solid connectors indicate required parent relationships; dotted connectors indicate optional / non-identifying references.
- Data types (`uuid`, `string`, `text`, `int`, `decimal`, `date`, `time`, `datetime`, `bool`) are logical. Adapt to the selected database; money should use fixed-precision decimal, not floating point.
- Repeated tables across the detailed diagrams represent the **same** entities in the database, not multiple tables.

## 3. Complete project ERD — relationship overview

The overview connects all 22 entities. Sections 4–6 provide attribute-level diagrams for each bounded domain so the full model is readable.

```mermaid
erDiagram
    direction LR
    COURSE_CATEGORY ||--o{ COURSE : "classifies"
    COURSE ||--o| COURSE_PAGE : "describes"
    COURSE ||--o{ COURSE_TARGET_YEAR : "targets"
    COURSE ||--o{ COURSE_PRICE : "sets"
    COURSE ||--o{ SYLLABUS_MODULE : "contains"
    COURSE ||--o{ COURSE_INCLUSION : "includes"
    COURSE ||--o{ PREVIEW_LECTURE : "offers"
    COURSE o|..o{ FAQ : "scopes"
    MEDIA_ASSET o|..o{ COURSE_PAGE : "thumbnail"
    MEDIA_ASSET o|..o{ COURSE_PAGE : "brochure"
    COURSE ||--o{ BATCH : "schedules"
    BATCH ||--o{ BATCH_SCHEDULE : "meets"
    BATCH ||--o{ BATCH_PRICE : "sets"
    BATCH_PRICE ||--o{ BATCH_INSTALMENT : "splits"
    COURSE o|..o{ LEAD : "interests"
    BATCH o|..o{ LEAD : "optional interest"
    ADMIN_USER o|..o{ LEAD : "last updates"
    LEAD ||--o{ LEAD_NOTE : "records"
    ADMIN_USER ||--o{ LEAD_NOTE : "writes"
    ADMIN_USER o|..o{ MEDIA_ASSET : "uploads"
    ADMIN_USER o|..o{ SITE_SETTING : "updates"
    MEDIA_ASSET o|..o{ BANNER : "desktop image"
    MEDIA_ASSET o|..o{ BANNER : "mobile image"
    MEDIA_ASSET ||--o{ GALLERY_PHOTO : "displays"
    VIDEO_CATEGORY ||--o{ YOUTUBE_VIDEO : "classifies"
```

### 3.1 Domain inventory

| Domain                    | Entities                                                                                                                   |  Count |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -----: |
| Course catalogue          | COURSE_CATEGORY, COURSE, COURSE_PAGE, COURSE_TARGET_YEAR, COURSE_PRICE, SYLLABUS_MODULE, COURSE_INCLUSION, PREVIEW_LECTURE |      8 |
| Batches and admissions    | BATCH, BATCH_SCHEDULE, BATCH_PRICE, BATCH_INSTALMENT, LEAD, LEAD_NOTE                                                      |      6 |
| CMS and media             | MEDIA_ASSET, FAQ, BANNER, GALLERY_PHOTO, VIDEO_CATEGORY, YOUTUBE_VIDEO, SITE_SETTING                                       |      7 |
| Admin identity            | ADMIN_USER                                                                                                                 |      1 |
| **Total unique entities** |                                                                                                                            | **22** |

## 4. Detailed ERD — Courses and public catalogue

```mermaid
erDiagram
    direction LR
    COURSE_CATEGORY ||--o{ COURSE : "classifies"
    COURSE ||--o| COURSE_PAGE : "describes"
    COURSE ||--o{ COURSE_TARGET_YEAR : "targets"
    COURSE ||--o{ COURSE_PRICE : "sets"
    COURSE ||--o{ SYLLABUS_MODULE : "contains"
    COURSE ||--o{ COURSE_INCLUSION : "includes"
    COURSE ||--o{ PREVIEW_LECTURE : "offers"
    COURSE o|..o{ FAQ : "scopes"
    MEDIA_ASSET o|..o{ COURSE_PAGE : "thumbnail"
    MEDIA_ASSET o|..o{ COURSE_PAGE : "brochure"

    COURSE_CATEGORY {
        uuid category_id PK
        string name UK
        int sort_order
        bool is_active
    }
    COURSE {
        uuid course_id PK
        uuid category_id FK
        string name
        string slug UK
        string duration
        string language
        string delivery_mode
        string student_type
        string status "Draft, Published, Hidden"
        bool is_visible
        bool show_on_home
        datetime created_at
        datetime updated_at
    }
    COURSE_PAGE {
        uuid course_id PK, FK
        text short_description
        text long_description
        string page_title
        uuid thumbnail_asset_id FK "Nullable"
        uuid brochure_asset_id FK "Nullable"
        string upclass_checkout_url "Nullable until configured"
        bool allow_instalments
        datetime updated_at
    }
    COURSE_TARGET_YEAR {
        uuid course_id PK, FK
        int target_year PK
    }
    COURSE_PRICE {
        uuid course_price_id PK
        uuid course_id FK
        string mode "Online or Hybrid"
        decimal fee_inr
        decimal mrp_inr "Optional"
        bool is_available
    }
    SYLLABUS_MODULE {
        uuid module_id PK
        uuid course_id FK
        string title
        text description
        int sort_order
    }
    COURSE_INCLUSION {
        uuid inclusion_id PK
        uuid course_id FK
        string label
        bool is_enabled
        int sort_order
    }
    PREVIEW_LECTURE {
        uuid preview_id PK
        uuid course_id FK
        string title
        string embed_url
        string provider
        int sort_order
    }
    FAQ {
        uuid faq_id PK
        uuid course_id FK "Nullable for global FAQ"
        string category
        string question
        text answer
        bool is_visible
        int sort_order
    }
    MEDIA_ASSET {
        uuid asset_id PK
        uuid uploaded_by FK "Nullable"
        string file_url
        string mime_type
        string file_name
        int size_bytes
        datetime uploaded_at
    }
```

### 4.1 Entity responsibilities and implementation rules

| Entity             | Purpose                                                                    | Key constraints / validation                                                                                              |
| ------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| COURSE_CATEGORY    | Catalogue filter category / programme grouping.                            | Unique name; maintain ordering; restrict deletion when courses reference it.                                              |
| COURSE             | Master course data used by admin lists, cards, filters and detail routing. | Unique normalized slug; category FK; valid status and modes; publish only when complete; visibility separate from status. |
| COURSE_PAGE        | One-to-one detail content and purchase configuration.                      | PK is also COURSE FK; optional while draft; required for a published detail page; optional media FKs.                     |
| COURSE_TARGET_YEAR | Multiple CSE target years per course (e.g., 2027/2028).                    | Composite PK (course_id, target_year); validate supported year.                                                           |
| COURSE_PRICE       | One row per purchase mode, including fee / optional MRP.                   | Unique (course_id, mode); non-negative monetary values; MRP ≥ fee when supplied; only available mode is offered.          |
| SYLLABUS_MODULE    | Ordered course syllabus accordion.                                         | Required course FK; title; deterministic sort_order.                                                                      |
| COURSE_INCLUSION   | Ordered feature / inclusion checklist.                                     | Required course FK; enabled flag determines display.                                                                      |
| PREVIEW_LECTURE    | Free course-preview title and link.                                        | Required course FK; approved embeddable provider/URL; display order.                                                      |
| FAQ                | Global or course-specific questions.                                       | course_id null means global; non-null means scoped to exactly one course.                                                 |
| MEDIA_ASSET        | Reusable metadata for stored image/PDF or related uploaded file.           | File storage URL/path, MIME and size; asset referenced by page or content modules must not be deleted prematurely.        |

**Source traceability:** Course list and Course – Add/Edit screens; Course detail (C2CA); home programme cards; free preview, syllabus, FAQs, brochure, SEO and Upclass checkout fields.

## 5. Detailed ERD — Batches, leads and admin identity

```mermaid
erDiagram
    direction LR
    COURSE ||--o{ BATCH : "schedules"
    BATCH ||--o{ BATCH_SCHEDULE : "meets"
    BATCH ||--o{ BATCH_PRICE : "sets"
    BATCH_PRICE ||--o{ BATCH_INSTALMENT : "splits"
    COURSE o|..o{ LEAD : "interests"
    BATCH o|..o{ LEAD : "optional interest"
    ADMIN_USER o|..o{ LEAD : "last updates"
    LEAD ||--o{ LEAD_NOTE : "records"
    ADMIN_USER ||--o{ LEAD_NOTE : "writes"

    COURSE {
        uuid course_id PK
        string name
        string status
        string delivery_mode
    }
    BATCH {
        uuid batch_id PK
        uuid course_id FK
        string name
        date start_date "Nullable for TBA"
        date access_until "Nullable for TBA"
        string mode
        string status "Opens soon, Open, Filling fast, Closed"
        int seat_capacity
        int booked_count "Nullable, source to confirm"
        bool auto_filling_fast
        bool is_visible
        bool show_upcoming
        string venue
        string live_class_access
        datetime created_at
        datetime updated_at
    }
    BATCH_SCHEDULE {
        uuid schedule_id PK
        uuid batch_id FK
        string day_of_week
        time class_start "Nullable for TBA"
        time class_end "Nullable for TBA"
    }
    BATCH_PRICE {
        uuid batch_price_id PK
        uuid batch_id FK
        string mode
        decimal fee_override_inr "Null means inherited course fee"
        bool allow_instalments "Nullable means inherit course flag"
    }
    BATCH_INSTALMENT {
        uuid instalment_id PK
        uuid batch_price_id FK
        int sequence_no
        decimal amount_inr
        int due_after_days
    }
    LEAD {
        uuid lead_id PK
        uuid course_id FK "Nullable"
        uuid batch_id FK "Nullable, proposed"
        uuid updated_by FK "Nullable"
        string full_name
        string mobile
        string email "Optional"
        int target_year "Nullable when source allows"
        string source_type "Demo, Enquiry, Callback"
        string source_page
        text message "Optional"
        string status "New, Called, Enrolled, Not interested"
        datetime received_at
        datetime updated_at
    }
    LEAD_NOTE {
        uuid note_id PK
        uuid lead_id FK
        uuid admin_id FK
        text note
        datetime created_at
    }
    ADMIN_USER {
        uuid admin_id PK
        string full_name
        string email UK
        string password_hash "Only for local authentication"
        bool is_active
        datetime last_login_at
        datetime created_at
    }
```

### 5.1 Entity responsibilities and implementation rules

| Entity           | Purpose                                                                                        | Key constraints / validation                                                                                                                                                                                   |
| ---------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BATCH            | A particular run of one course; admin and public batch availability.                           | Required course FK; valid status, capacity, dates and flags; unique batch identifier; do not infer occupied seats from leads.                                                                                  |
| BATCH_SCHEDULE   | Class days and class timing for the weekly timetable.                                          | Required batch FK; valid weekday; class_end after class_start when known; recommended unique (batch_id, day_of_week, class_start), or one per day if institute policy requires.                                |
| BATCH_PRICE      | Optional mode-specific batch pricing overrides and instalment setting.                         | Unique (batch_id, mode); supported mode; fee_override_inr nullable to inherit course price; allow_instalments may inherit.                                                                                     |
| BATCH_INSTALMENT | Ordered instalment amount and interval for a mode-specific batch price.                        | Unique (batch_price_id, sequence_no); positive amount; non-negative due offset; instalments must sum to effective price when configured. Confirm due anchor and schedule.                                      |
| LEAD             | Incoming demo, enquiry, or callback record and staff follow-up status.                         | Required submitted name/mobile for demo; course/target year required when the form requires them; optional course and batch FKs for generic enquiries; batch must belong to selected course if both populated. |
| LEAD_NOTE        | Staff notes associated with a lead (normalized history proposed instead of one mutable field). | Required lead and author FKs; note nonempty; timestamp; restrict note access to authorized staff.                                                                                                              |
| ADMIN_USER       | Authorized admin identity.                                                                     | Unique normalized email; active flag. Store secure password hashes only if local authentication is chosen; external identity provider can replace this credential field.                                       |

### 5.2 Lead status and seat calculation

| Stored lead status | Meaning                                            |
| ------------------ | -------------------------------------------------- |
| New                | Initial status when accepted.                      |
| Called             | Contact/follow-up performed or attempted.          |
| Enrolled           | Staff-confirmed CRM outcome (not financial proof). |
| Not interested     | Rejected/closed prospect.                          |

Batch seat availability is derived from known data:

```text
seats_left = seat_capacity - booked_count
```

Rules:

- `seat_capacity >= 0`; `booked_count` null (unknown) or between 0 and capacity.
- If auto_filling_fast is true and a batch is otherwise open, display Filling fast when known remaining seats are below 30. Do not compute the label from an unknown count. No seats remaining must prevent misleading booking availability.
- Keep configured admission status distinct from the effective public status derived using seat availability.
- `booked_count`'s authoritative source (staff-managed, imported, or synchronized) requires confirmation. Do not treat it as a verified payment or enrollment ledger.
- Effective batch mode fee = explicit valid override if present, otherwise the linked course price for the same mode. A mode with no available course/override configuration is not purchasable.
- C2CA-only instalments in the current design are a business policy to confirm; the generic data structure can support future policies without automatically enabling them.

**Source traceability:** Admin Batches list and Add/Edit; upcoming batch and batch detail screens; public demo form; admin Dashboard, Leads list, detail drawer and empty state; admin Login.

## 6. Detailed ERD — CMS, media, site settings

```mermaid
erDiagram
    direction LR
    ADMIN_USER o|..o{ SITE_SETTING : "updates"
    ADMIN_USER o|..o{ MEDIA_ASSET : "uploads"
    MEDIA_ASSET o|..o{ BANNER : "desktop image"
    MEDIA_ASSET o|..o{ BANNER : "mobile image"
    MEDIA_ASSET ||--o{ GALLERY_PHOTO : "displays"
    COURSE o|..o{ FAQ : "scopes"
    VIDEO_CATEGORY ||--o{ YOUTUBE_VIDEO : "classifies"

    ADMIN_USER {
        uuid admin_id PK
        string email UK
        bool is_active
    }
    MEDIA_ASSET {
        uuid asset_id PK
        uuid uploaded_by FK "Nullable"
        string file_url
        string file_name
        string mime_type
        int size_bytes
        datetime uploaded_at
    }
    BANNER {
        uuid banner_id PK
        uuid desktop_asset_id FK "Nullable until configured"
        uuid mobile_asset_id FK "Nullable if fallback allowed"
        string internal_name
        string placement "Hero, Promo, Popup"
        string redirect_url "Optional"
        date active_from "Optional"
        date active_until "Optional"
        bool is_active
        int sort_order
    }
    GALLERY_PHOTO {
        uuid photo_id PK
        uuid asset_id FK
        string caption "Optional"
        string alt_text "Recommended"
        bool is_published
        int sort_order
    }
    VIDEO_CATEGORY {
        uuid video_category_id PK
        string name UK
        int sort_order
    }
    YOUTUBE_VIDEO {
        uuid video_id PK
        uuid video_category_id FK
        string youtube_video_id UK
        string title
        string youtube_url
        string thumbnail_url
        int duration_seconds
        bool featured_home
        int sort_order
    }
    COURSE {
        uuid course_id PK
        string name
    }
    FAQ {
        uuid faq_id PK
        uuid course_id FK "Null for global FAQ"
        string category
        string question
        text answer
        bool is_visible
        int sort_order
    }
    SITE_SETTING {
        string setting_key PK
        text setting_value
        string setting_group "Stats, Contact, Map, Social, Upclass, Leads"
        uuid updated_by FK "Nullable"
        datetime updated_at
    }
```

### 6.1 Entity responsibilities and implementation rules

| Entity         | Purpose                                                                                    | Key constraints / validation                                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| MEDIA_ASSET    | Shared uploaded file metadata (course thumbnail/brochure, banner desktop/mobile, gallery). | Optional administrator reference; store media separately from relational records; validate MIME/size; deletion restricted while referenced.                  |
| BANNER         | Responsive home hero, promo and popup campaigns.                                           | Placement enum; optional redirect and date range; require a usable image for active placement; active_until must not precede active_from; ordered display.   |
| GALLERY_PHOTO  | Institution photograph shown in gallery.                                                   | Required media asset FK; only published records shown; stable order; optional caption and recommended alt text.                                              |
| VIDEO_CATEGORY | Groups teaching videos / free-lecture categories.                                          | Unique name; sort order; may be seeded rather than maintained in a dedicated admin screen.                                                                   |
| YOUTUBE_VIDEO  | Metadata and display settings for Experience Our Teaching.                                 | Unique provider video ID (dedup by ID rather than URL); valid YouTube URL, title, metadata and non-negative duration; featured_home controls home placement. |
| FAQ            | Global and course-specific FAQs sharing the same question/answer model.                    | Null course FK = global; enforce ordering within scope/category and visible flag.                                                                            |
| SITE_SETTING   | Admin-managed configuration used across the site.                                          | Stable setting_key; validated typed value at application layer; group; optional last editor FK; define explicit public-setting allowlist.                    |

### 6.2 Proposed settings keys

The key-value implementation is a design choice; a typed configuration table is also valid if the backend prefers one. The UI fields in the Figma settings screen map as follows:

| Group   | Example setting keys                                                           | Exposure               |
| ------- | ------------------------------------------------------------------------------ | ---------------------- |
| Stats   | aspirants_taught, selected_students, max_students_per_batch, years_of_teaching | Public                 |
| Contact | phone, email, address, office_hours, whatsapp_click_to_chat_number             | Public contact fields  |
| Map     | google_maps_url                                                                | Public                 |
| Social  | youtube_url, telegram_url                                                      | Public                 |
| Upclass | upclass_student_login_url                                                      | Public redirect        |
| Leads   | lead_notification_email                                                        | Server-side/admin only |

Validate numeric settings as non-negative integers, public contact fields as appropriate formats, and external URLs for supported protocols. API keys, secrets and credentials belong in secure server configuration, not public settings.

**Source traceability:** Admin Banners & Promos Add/Edit Drawer; YouTube Add/Edit Video Modal; Gallery Upload/Delete Modal; FAQs; Site Settings; website hero, gallery, teaching, global FAQ, footer and app/contact actions.

## 7. Physical-model constraint checklist

Recommended constraints beyond individual PK/FK annotations:

| Constraint                                                                                      | Purpose                                                                                                                       |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| UNIQUE(COURSE.slug)                                                                             | Stable public routing; normalize case/format.                                                                                 |
| UNIQUE(COURSE_CATEGORY.name)                                                                    | Prevent duplicate category labels.                                                                                            |
| PRIMARY KEY(COURSE_TARGET_YEAR.course_id, target_year)                                          | Prevent duplicate target-year rows for a course.                                                                              |
| UNIQUE(COURSE_PRICE.course_id, mode)                                                            | At most one fee per course/mode.                                                                                              |
| UNIQUE(BATCH_PRICE.batch_id, mode)                                                              | At most one override per batch/mode.                                                                                          |
| UNIQUE(BATCH_INSTALMENT.batch_price_id, sequence_no)                                            | Deterministic instalment sequence.                                                                                            |
| UNIQUE(ADMIN_USER.email)                                                                        | Unambiguous admin login identity.                                                                                             |
| UNIQUE(VIDEO_CATEGORY.name)                                                                     | Prevent duplicate video categories.                                                                                           |
| UNIQUE(YOUTUBE_VIDEO.youtube_video_id)                                                          | Prevent duplicate provider video records.                                                                                     |
| CHECK monetary values >= 0                                                                      | Prevent invalid fee values; use fixed precision INR amounts.                                                                  |
| CHECK valid date / time ranges                                                                  | Banner and batch schedule consistency.                                                                                        |
| CHECK seat_capacity >= 0 AND (booked_count IS NULL OR booked_count BETWEEN 0 AND seat_capacity) | Prevent impossible occupancy.                                                                                                 |
| Conditional batch/course consistency                                                            | If a lead references both a batch and course, the batch's course_id must match; enforce via service or suitable composite FK. |
| Valid enums / lookups                                                                           | Course status, batch status, lead status, placement, mode and source type.                                                    |

### 7.1 Referential integrity and deletion strategy

| Parent          | Child relationships                                                                                                 | Recommended on-delete behavior                                                                                                                                            |
| --------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| COURSE_CATEGORY | COURSE                                                                                                              | Restrict when referenced; deactivate instead.                                                                                                                             |
| COURSE          | COURSE_PAGE, COURSE_TARGET_YEAR, COURSE_PRICE, SYLLABUS_MODULE, COURSE_INCLUSION, PREVIEW_LECTURE, FAQ, BATCH, LEAD | Hide/archive rather than hard-delete if leads/batches reference it. If hard deletion is explicitly permitted for unused drafts, remove dependent content transactionally. |
| BATCH           | BATCH_SCHEDULE, BATCH_PRICE, LEAD                                                                                   | Restrict deletion when admissions/leads reference it; close/hide.                                                                                                         |
| BATCH_PRICE     | BATCH_INSTALMENT                                                                                                    | Cascade only when deleting an unused price row under an authorized edit; preserve confirmed transactional records if such records are added later.                        |
| LEAD            | LEAD_NOTE                                                                                                           | Follow approved personal-data retention/deletion policy; delete or anonymize consistently when authorized.                                                                |
| ADMIN_USER      | LEAD, LEAD_NOTE, MEDIA_ASSET, SITE_SETTING                                                                          | Deactivate user rather than deleting attribution; keep permissible history.                                                                                               |
| MEDIA_ASSET     | COURSE_PAGE, BANNER, GALLERY_PHOTO                                                                                  | Restrict until references removed; clean up object storage safely.                                                                                                        |
| VIDEO_CATEGORY  | YOUTUBE_VIDEO                                                                                                       | Restrict or reassign category before removal.                                                                                                                             |

No broad cascading deletion of lead or admissions records should be implemented without the institute's approved retention policy.

## 8. Derived fields and index recommendations

### 8.1 Derived values (avoid duplicating authoritative data)

| UI field               | Derivation                                                                    |
| ---------------------- | ----------------------------------------------------------------------------- |
| Seats left             | Capacity minus known booked_count.                                            |
| Filling fast           | Admission open, auto rule enabled, known seats below 30.                      |
| Effective fee          | Batch override or matching available course fee.                              |
| Upcoming countdown     | Known start_date relative to configured timezone/current date.                |
| Homepage courses       | Published and visible course with show_on_home = true.                        |
| Homepage banners       | Active flag plus valid date window, ordered by placement and sort_order.      |
| New leads today / week | Filter received_at and applicable status using agreed dashboard semantics.    |
| Open batches           | Configured / effective open admission status and business availability rules. |
| Active banner count    | Same date-window and activation rules used by public display.                 |
| Course batch count     | Count related batches; define eligible statuses for list display.             |

### 8.2 Suggested non-unique indexes

| Entity             | Index candidate(s)                                                                             | Usage                                            |
| ------------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| COURSE             | (status, is_visible), (category_id, status), normalized searchable name                        | Public catalogue and admin filters.              |
| COURSE_TARGET_YEAR | (target_year, course_id)                                                                       | Target-year filtering.                           |
| COURSE_PRICE       | (mode, is_available, fee_inr)                                                                  | Mode/price filters.                              |
| BATCH              | (course_id, start_date), (status, is_visible, start_date), (mode, start_date)                  | Upcoming lists, filters and dashboard.           |
| BATCH_SCHEDULE     | (batch_id, day_of_week)                                                                        | Weekly timetable.                                |
| LEAD               | (status, received_at), (course_id, received_at), (source_type, received_at), normalized mobile | Status/date/course/source/search and CSV export. |
| LEAD_NOTE          | (lead_id, created_at)                                                                          | Lead detail history.                             |
| BANNER             | (placement, is_active, active_from, active_until, sort_order)                                  | Active and ordered campaign selection.           |
| GALLERY_PHOTO      | (is_published, sort_order)                                                                     | Public gallery.                                  |
| YOUTUBE_VIDEO      | (featured_home, sort_order), (video_category_id, sort_order)                                   | Teaching content and admin filters.              |
| FAQ                | (course_id, category, is_visible, sort_order)                                                  | Global/course FAQs.                              |

Index choices depend on actual query patterns and database engine. Add timestamps and appropriate revision/audit fields to mutable records where required. Do not duplicate calculated dashboard counts into independent authoritative tables.

## 9. Functional-module to database coverage

| Website/Admin module             | Primary entities                                                                                                                             | Read / write behavior                                                   |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Home / course discovery / detail | COURSE, COURSE_PAGE, COURSE_CATEGORY, COURSE_TARGET_YEAR, COURSE_PRICE, SYLLABUS_MODULE, COURSE_INCLUSION, PREVIEW_LECTURE, FAQ, MEDIA_ASSET | Public reads published eligible data; admin manages.                    |
| Upcoming batches / detail        | BATCH, BATCH_SCHEDULE, BATCH_PRICE, BATCH_INSTALMENT, COURSE, COURSE_PRICE                                                                   | Public reads eligible data; admin adds/edits and sets configuration.    |
| Demo / enquiry / callback        | LEAD, optionally COURSE and BATCH                                                                                                            | Public creates validated lead; no public list or note access.           |
| Lead administration              | LEAD, LEAD_NOTE, ADMIN_USER                                                                                                                  | Authorized search, update, contact and export.                          |
| Admin login and dashboard        | ADMIN_USER, LEAD, BATCH, BANNER                                                                                                              | Admin authentication and derived metrics.                               |
| Banners and promos               | BANNER, MEDIA_ASSET                                                                                                                          | Admin manages; public displays active campaigns.                        |
| Teaching videos                  | YOUTUBE_VIDEO, VIDEO_CATEGORY, PREVIEW_LECTURE                                                                                               | Admin fetches external metadata and orders content.                     |
| Gallery                          | GALLERY_PHOTO, MEDIA_ASSET                                                                                                                   | Admin uploads/publishes/reorders; public reads published references.    |
| FAQs                             | FAQ, COURSE                                                                                                                                  | Admin global or course-scoped editing; public reads eligible FAQ scope. |
| Site settings / external links   | SITE_SETTING, COURSE_PAGE.upclass_checkout_url                                                                                               | Admin edits; public receives only safe approved configuration.          |

## 10. Integration boundaries and items not modeled

```mermaid
flowchart LR
    Public["Website visitor"] --> Catalogue["Local course / batch catalogue"]
    Catalogue --> Config["Configured checkout URL"]
    Config --> External["Upclass: external checkout / student access"]
    Public --> Form["Demo / enquiry / callback"]
    Form --> LocalLead[("Local LEAD records")]
    LocalLead --> Staff["Staff follow-up"]
    Staff --> Status["CRM status only"]
    External -.-> Confirm["Unconfirmed integration: external identifiers, verified events, seat reconciliation"]
    Confirm -.-> Catalogue
```

**Do not add local STUDENT, ENROLLMENT, PAYMENT, ORDER, ATTENDANCE, TEST, RESULT or LMS learning tables as confirmed scope solely from website labels.** If Upclass integration or a custom LMS is requested, extend the schema after documenting the actual authoritative systems, event contract, payment / enrollment identifiers, storage/retention rules and reconciliation. The dotted integration link above represents a decision to investigate, not an existing data flow.

## 11. Proposed implementation sequence

1. Create admin identity and catalogue lookups; select auth and database strategy.
2. Create COURSE plus detail, pricing, target-year and ordered content tables.
3. Create BATCH and schedule/price/instalment child tables.
4. Create LEAD, LEAD_NOTE, validation, restricted admin access and dashboard aggregates.
5. Create shared media storage plus CMS, FAQ, settings and external link configuration.
6. Implement publication/visibility and CTA rules; verify public and protected data-access boundaries.
7. Integrate confirmed external APIs only after defining a documented contract; test negative cases, migrations, backups and referential integrity.

Note: MEDIA_ASSET must be created before adding dependent FK constraints on COURSE_PAGE if using sequential SQL migrations; create referenced tables first or add those FKs in a subsequent migration.

## 12. Open decisions for engineering sign-off

1. Is seat occupancy manually entered, imported or synchronized? What is the authoritative Upclass booking identifier, if any?
2. Are checkout URLs per course, batch and mode, or generated by an external service?
3. Are course/batch fees and discounts on the website authoritative or just display copies of external pricing? How is mismatch prevented?
4. Confirm callback/enquiry form fields, lead duplicate/retention policies, note history, role permissions and authentication provider.
5. Are batch FAQs global or scoped further? Should faculty biography, app links and other static home areas become editable CMS entities?
6. Define exactly which content fields are required at draft/publish, allowed status transitions, and deletion/archive policies.
7. Confirm whether the future scope adds a local student portal or payment/enrollment integration. These are deliberately not present in the proposed local ERD.

**How to use:** Paste Mermaid blocks into a Mermaid-compatible Markdown renderer or editor. For direct visual editing, use the FigJam board linked in Section 1. The master ERD provides all relationships; each domain's detailed ERD is the attribute-level reference.
