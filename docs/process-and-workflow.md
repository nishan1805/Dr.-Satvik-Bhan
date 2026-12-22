# Dr. Satvik Bhan Classes — Process & Workflow

**Document type:** Functional system design / developer handoff  
**Scope:** Public coaching website (desktop and mobile), administration panel, content management, admissions enquiries, and third-party integrations.

## 1. Source and scope

- [Source Figma design](https://www.figma.com/design/n7mWe349OwwgPUpxdE4Zjv/Dr.-Satvik-Bhan-Classes?node-id=0-1)
- [Editable FigJam diagrams](https://www.figma.com/board/JptpqaUMCbVpSD0wCJdp3b)
- Companion database design: `02_ER_Diagram.md`

This document describes the workflows shown in the Design page, supplemented with proposed validation, failure handling, and backend rules. The prototype is not a backend implementation or a verified database schema.

**System boundary:** The website publishes courses and batches, captures leads, and directs users to Upclass for checkout and student app access. Upclass's internal payment, account, enrollment, learning, attendance and assessment processes are outside the confirmed local scope. Batch booking routing, payment callbacks and seat-count synchronization require confirmation before implementation.

## 2. Actors and responsibilities

| Actor / system                                         | Responsibility                                                                                                                                 |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Website visitor / UPSC aspirant                        | Explore courses, compare programmes, view schedules, watch previews, request information, and initiate admission.                              |
| Authorized institute staff / administrator             | Sign in, manage courses and batches, handle enquiries, publish content, configure site settings and review dashboard.                          |
| Upclass (external)                                     | Configured checkout destination and student login/app access. Payment and learning lifecycle is external; integration details are unconfirmed. |
| YouTube / embeddable video provider                    | Supply public teaching videos, thumbnails, duration and preview playback.                                                                      |
| Email notification provider                            | Notify the configured institute address of incoming leads (implementation proposed).                                                           |
| Phone, WhatsApp, social platforms, Maps and app stores | External contact, location, social and app-download destinations.                                                                              |

Do not assume separate teacher, student, counsellor or finance login roles in the custom website. The design shows an authorized staff admin area and external student access. If multiple staff roles are needed later, confirm the permission matrix.

## 3. System context (Level 0 data flow)

```mermaid
flowchart LR
    Visitor(["Website visitor"])
    Admin(["Authorized staff"])
    Site["Public website"]
    Panel["Admin panel"]
    Catalog[("Course and batch records")]
    CMS[("Website content and settings")]
    Leads[("Lead records")]
    Upclass["Upclass checkout and student app"]
    Video["YouTube / video provider"]
    External["Phone, WhatsApp, email, Maps, social and stores"]
    Visitor -->|"Browse / submit enquiry"| Site
    Site -->|"Published content / acknowledgement"| Visitor
    Site -->|"Read published"| Catalog
    Site -->|"Read active content"| CMS
    Site -->|"Store validated lead"| Leads
    Site -->|"Enrol / student login"| Upclass
    Site -->|"Watch / preview"| Video
    Site -->|"Contact / visit / download"| External
    Admin -->|"Authenticate and manage"| Panel
    Panel -->|"Create / update"| Catalog
    Panel -->|"Create / update / publish"| CMS
    Panel -->|"Search / follow up / export"| Leads
    Panel -->|"Fetch video metadata"| Video
    Panel -.->|"Lead alert / follow-up"| External
```

### 3.1 Functional modules (Level 1)

```mermaid
flowchart LR
    Visitor(["Visitor"])
    Staff(["Staff"])
    subgraph Public["Public website"]
        Browse["Home, courses, batches, filters"]
        Detail["Course / batch detail, comparison, brochure"]
        Capture["Demo / enquiry / callback form"]
        Handoff["Checkout / student app / contact"]
    end
    subgraph Admin["Administration"]
        Auth["Secure sign-in"]
        Dash["Dashboard"]
        Course["Courses"]
        Batch["Batches"]
        CRM["Leads"]
        Content["Banners, videos, gallery, FAQs"]
        Setting["Site settings"]
    end
    D1[("D1 Catalogue")]
    D2[("D2 Leads")]
    D3[("D3 Content / settings")]
    D4[("D4 Admin accounts")]
    X["External providers"]
    Visitor --> Browse --> Detail
    Browse --> Capture
    Detail --> Capture
    Detail --> Handoff --> X
    Browse --> D1
    Browse --> D3
    Detail --> D1
    Detail --> D3
    Capture --> D2
    Staff --> Auth --> D4
    Auth --> Dash
    Dash --> Course --> D1
    Dash --> Batch --> D1
    Dash --> CRM --> D2
    Dash --> Content --> D3
    Dash --> Setting --> D3
    Content --> X
    Capture -.->|"Lead notification"| X
```

**Store boundaries:** D1 and D3 supply read-only public endpoints; only authorized staff can modify them. D2 accepts validated public submissions but its list, notes and exports are admin-only. D4 is never exposed to the public website.

## 4. Screen-to-module map

| Area                | Screens / functions in the source design                                                                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Public website      | Home (desktop/mobile); all courses; course detail; upcoming batches; batch detail.                                                                                                         |
| Home                | Hero, promotional banners, about and credentials, milestones, course cards, demo form, upcoming batches, YouTube videos, gallery, institute visit/contact, FAQs, app downloads and footer. |
| Courses             | Category tabs, search, course type/mode/language/year/fee filters, sorting, course cards, comparison table, help/FAQ.                                                                      |
| Course detail       | Overview/highlights, syllabus, recordings and PDF information, free previews, brochure, schedule, fees, faculty, related courses, callback and enrollment CTA.                             |
| Batches             | Starting-soon countdown, course/category tabs, mode/start month/timing/language filters, batch cards/table, admission steps and FAQs.                                                      |
| Batch detail        | Start date, availability, seats, mode, schedule, venue/joining, fee/instalments, other batches, call/callback and seat-booking CTA.                                                        |
| Admin access        | Login, remember-session option, forgot-password entry and dashboard.                                                                                                                       |
| Admin catalogue     | Course listing, add/edit forms, preview, draft and publish; batch listing, add/edit forms and visibility.                                                                                  |
| Admin CRM           | Leads list, status tabs, search/filter, empty state, detail drawer, notes, WhatsApp/copy number and CSV export.                                                                            |
| Admin content       | Banners/promos list and add/edit drawer; YouTube list and add/edit modal; gallery list, upload modal and deletion confirmation; FAQs.                                                      |
| Admin configuration | Site settings: numbers, contact, maps, social, Upclass student login URL, notification email and WhatsApp number.                                                                          |

## 5. Public website and admission workflow

### 5.1 Discovery and enrollment

```mermaid
flowchart TD
    Start(["Open website"]) --> Home["Home: programmes, upcoming batches and teaching content"]
    Home --> Goal{"What does the visitor need?"}
    Goal -->|"Browse courses"| Courses["Search, filter and sort all courses"]
    Courses --> Match{"Matching results?"}
    Match -->|"No"| Empty["Show empty state; clear filters"] --> Courses
    Match -->|"Yes"| Compare["Inspect cards / compare courses"]
    Compare --> Detail["Open course detail"]
    Detail --> Preview["Read syllabus, previews, brochure, schedule and fees"]
    Goal -->|"Browse batches"| BatchList["Filter upcoming batches"]
    Preview -->|"See upcoming batches"| BatchList
    BatchList --> BatchDetail["Open batch detail; inspect timings, seats and fees"]
    Preview --> Ready{"Ready to enrol?"}
    BatchDetail --> Ready
    Goal -->|"Need advice"| Help["Book demo / request callback / contact institute"]
    Ready -->|"No"| Help
    Ready -->|"Yes"| Available{"Offer open and checkout configured?"}
    Available -->|"No"| Other["Show current availability; explore another batch or contact staff"]
    Other --> BatchList
    Available -->|"Yes"| Price["Select offered Online / Hybrid mode; review effective fee and available instalments"]
    Price --> Redirect["Redirect to configured Upclass checkout"]
    Redirect --> External["External checkout and payment"]
    External -->|"External success"| Student["Student app/login and joining instructions"]
    Student --> Orientation(["Attend orientation and classes"])
    External -->|"External failure / abandoned"| Help
    Goal -->|"Learn / contact"| Content["Videos, photo gallery, FAQs, directions and app links"]
    Content --> Help
```

> The exact behavior after redirection, transactional results, and whether a specific batch/mode is conveyed to Upclass are integration decisions, not confirmed website features.

### 5.2 Course listing and detail

1. Read published, visible courses.
2. Apply category tabs, search text and selected course type, delivery mode, language, target year, fee range and sort order.
3. Render consistent card attributes and comparison information from the catalogue. Show a meaningful empty result when nothing matches.
4. On selection, load course by unique slug. Display overview, features, fees, ordered syllabus, free previews, brochure if uploaded, FAQ, related courses and linked upcoming batches.
5. Where applicable, switch Online / Hybrid fee; only offer a mode with a configured price. Display the design's instalment messaging when enabled.
6. Enrol CTA opens the configured checkout destination. Request a callback / demo routes to lead capture; brochure downloads from the stored asset.

**Exceptions:** missing slug or hidden course → not-found/unavailable page; missing or invalid checkout URL → disable purchase CTA and offer contact; video unavailable → show a graceful fallback; optional brochure or feature → omit rather than show broken links.

### 5.3 Batch listing and detail

1. Read visible upcoming batches linked to eligible published courses.
2. Apply course/category, mode, start month, class timing and language filters.
3. Display countdown only if a valid start date is known; use the design's TBA fallback where information is not confirmed.
4. Show mode, start date, course and language, schedule, effective fee, seats and configured admission status.
5. Load batch details and weekly timetable, venue or online joining information, course linkage, other batches and applicable fees.
6. If admissions are open, offer seat-booking/checkout or contact. If closed, unavailable, or not yet open, indicate status and alternate batches.
7. Student follows the external checkout or staff-confirmed admission path, downloads/opens the student app, and attends orientation.

## 6. Lead generation, tracking and conversion

### 6.1 Lead capture

**Demo form fields visible in Figma:** full name, mobile number, interested course and target UPSC year. The lead detail/list also shows source, source page, received time, optional contact/email or message, status and admin notes. Callback/enquiry form details beyond the visible demo design must be confirmed.

```mermaid
flowchart TD
    Visitor(["Visitor"]) --> Entry{"Entry point"}
    Entry -->|"Book a free demo"| Demo["Enter name, mobile, course and target year"]
    Entry -->|"Request callback / enquiry"| Callback["Enter available contact and enquiry details"]
    Demo --> Submit["Submit"]
    Callback --> Submit
    Submit --> Valid{"Required inputs valid?"}
    Valid -->|"No"| Error["Show field errors; preserve entered data"] --> Submit
    Valid -->|"Yes"| Save["Save lead: New status, source, page and received timestamp"]
    Save --> Persist{"Saved successfully?"}
    Persist -->|"No"| Retry["Show retry message; avoid duplicate submission"] --> Submit
    Persist -->|"Yes"| Ack["Confirm submission and explain that staff will contact visitor"]
    Persist -->|"Yes"| DB[("Lead records")]
    DB --> Dashboard["Update dashboard and admin lead list"]
    DB -.-> Alert["Send alert to configured lead email"]
    Alert --> AlertResult{"Notification delivered?"}
    AlertResult -->|"No"| Log["Log/retry notification; keep saved lead"]
    AlertResult -->|"Yes"| Done(["Lead ready for follow-up"])
    Dashboard --> Done
```

**Proposed backend safeguards:** normalize mobile numbers; validate course selections against allowed options; use reasonable rate limiting and spam protection; store source metadata and consent/privacy information as required; use idempotency for retries. Do not expose private lead data in public responses. No OTP workflow is assumed in the Figma design.

### 6.2 Admin lead management

```mermaid
flowchart LR
    Dashboard(["Admin dashboard"]) --> List["Leads: search name / phone; course, source and date filters"]
    List --> Results{"Results?"}
    Results -->|"No"| Empty["Empty state / clear filters"]
    Results -->|"Yes"| Detail["Open lead detail drawer"]
    Detail --> Contact["Call / WhatsApp / copy number"]
    Contact --> Outcome{"Follow-up outcome?"}
    Outcome -->|"Follow-up pending"| Called["Called"]
    Outcome -->|"Admission confirmed by staff"| Enrolled["Enrolled"]
    Outcome -->|"Declined"| NotInterested["Not interested"]
    Detail --> Notes["Add / update admin notes"]
    Called --> Save["Save status and notes"]
    Enrolled --> Save
    NotInterested --> Save
    Notes --> Save
    Save --> Refresh["Refresh list, status tabs and dashboard counts"]
    List --> CSV["Export authorized filtered records as CSV"]
```

| Status         | Meaning                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------- |
| New            | Lead submitted and not yet handled. Default at creation.                                          |
| Called         | Staff has contacted or attempted follow-up; may require further action.                           |
| Enrolled       | Staff marks admission confirmed. This is a CRM outcome, not proof that any payment was processed. |
| Not interested | Prospect declines or staff closes the lead.                                                       |

Proposed transitions allow `New → Called → Enrolled / Not interested`, and allow an authorized staff member to correct a status when required. No automated transition from Upclass payment is confirmed. Admin exports should be restricted, audited if supported, and protected as personal data.

## 7. Administration access and dashboard

```mermaid
flowchart TD
    Staff(["Authorized staff"]) --> SignIn["Enter email and password"]
    SignIn --> Validate{"Valid credentials and active account?"}
    Validate -->|"No"| Reject["Generic sign-in error"]
    Reject --> SignIn
    Reject --> Reset["Forgot password entry; recovery flow to confirm"]
    Validate -->|"Yes"| Session["Create protected admin session"]
    Session --> Dash["Dashboard"]
    Dash --> Stats["New leads today, weekly leads, open batches, active banners"]
    Dash --> Recent["Recent leads and upcoming batch starts / seat summary"]
    Dash --> Actions["Quick actions: add course, batch, banner or video"]
    Dash --> Modules["Courses, batches, leads, CMS, FAQs and site settings"]
    Modules --> Guard{"Authorized session?"}
    Guard -->|"Yes"| Work["Read / change permitted records"]
    Guard -->|"No"| SignIn
    Work --> Logout["Sign out / expire session"]
    Logout --> SignIn
```

Dashboard metrics should be computed from current records, using the same definitions as their list screens. Define the institute timezone for date ranges, exclude unavailable/closed batches from open counts, and count banners using the active flag plus the current display window. Exact analytics definitions and time boundaries are implementation decisions.

Proposed security: server-side authorization on every admin operation, safe password handling (or delegated identity provider), protected sessions, rate-limited sign-in, CSRF protection as appropriate, and no public access to leads or private configuration. Separate role-based permissions are optional and not verified by design.

## 8. Course administration

```mermaid
flowchart TD
    List["Courses list: search, category, mode and status filters"] --> Operation{"Add / edit?"}
    Operation -->|"Add"| New["Create course"]
    Operation -->|"Edit"| Load["Load existing course"]
    New --> Basic["Name, category, mode, duration, language, student type, UPSC year"]
    Load --> Basic
    Basic --> Pricing["Online / Hybrid fees, instalment flag, Upclass checkout URL"]
    Pricing --> Description["Short and long descriptions"]
    Description --> Structure["Ordered syllabus, inclusions, free preview lectures and course FAQs"]
    Structure --> Media["Thumbnail and optional brochure PDF"]
    Media --> SEO["Unique slug, page title, status, visibility and homepage flag"]
    SEO --> Check{"Valid for chosen action?"}
    Check -->|"No"| Error["Show missing / invalid field errors"] --> Basic
    Check -->|"Yes"| Action{"Save action"}
    Action -->|"Preview"| Preview["Render draft preview; no public publication"] --> Action
    Action -->|"Save draft"| Draft["Persist private draft"]
    Action -->|"Publish changes"| Publish["Persist published content"]
    Publish --> Visibility{"Visible?"}
    Visibility -->|"Yes"| Website["Public list and course page; home if featured"]
    Visibility -->|"No"| Hidden["Do not display publicly"]
    Draft --> List
    Website --> List
    Hidden --> List
```

### 8.1 Course rules

- Course statuses in design: **Draft, Published, Hidden**; visibility and homepage flags are separate controls. Determine the definitive publication rule; recommended rule is published AND visible.
- Drafts can be incomplete; publish requires name, valid category, supported mode/language, unique slug and any mandatory content.
- Maintain one price per supported mode. Do not publish an unavailable-mode fee as a purchasable option.
- Instalments are shown for C2CA in the source design; do not enable them for other courses unless the institute confirms policy.
- Syllabus modules, inclusions, preview lectures and FAQs have stable display order. Reordering updates order, not identity.
- Verify URL format, allowed embeddable video providers and file types; avoid unsafe redirect or upload content.
- Preserve a course's related batches/leads when hiding it. Restrict destructive deletion; archive/hide instead or define a clear referential policy.
- Preview and draft operations must not expose unpublished content through public endpoints.

## 9. Batch administration and seat logic

```mermaid
flowchart TD
    List["Batches list: search, course, mode, month and status"] --> Action{"Add / edit?"}
    Action -->|"Add"| Link["Select existing course and batch name"]
    Action -->|"Edit"| Existing["Load linked course and current batch"]
    Link --> Dates["Start date, access until, class days and start/end time"]
    Existing --> Dates
    Dates --> Mode["Mode, venue and live class access"]
    Mode --> Fee["Inherit course fee; configure mode-specific override if needed"]
    Fee --> Installments{"Instalments enabled?"}
    Installments -->|"Yes"| Plan["Define instalment sequence, amount and intervals"]
    Installments -->|"No"| Seat["Set capacity and review booked / remaining seats"]
    Plan --> Seat
    Seat --> Flags["Admission status, visibility, show on Upcoming Batches and auto filling-fast"]
    Flags --> Validate{"Schedule, capacity, fees and status valid?"}
    Validate -->|"No"| Fix["Correct fields"] --> Dates
    Validate -->|"Yes"| Save["Save batch and schedule"]
    Save --> Derive{"Open and auto flag, seats known and under threshold?"}
    Derive -->|"Yes"| Fast["Effective status: Filling fast"]
    Derive -->|"No"| Normal["Use configured status"]
    Fast --> Public["Show eligible batch in public list / detail"]
    Normal --> Public
    Seat -.-> Confirm["Confirm source of booked_count and Upclass synchronization"]
```

### 9.1 Batch status and seat rules

| Status       | Public interpretation                                                         |
| ------------ | ----------------------------------------------------------------------------- |
| Opens soon   | Admission has not yet opened; show information and contact option.            |
| Open         | Open for admission, subject to availability.                                  |
| Filling fast | Scarce seats; manual status or computed label when automatic rule is enabled. |
| Closed       | Admission closed; do not offer booking.                                       |

- `seats_left = seat_capacity - booked_count` when both are known. Validate non-negative capacity and booked count, and require booked count ≤ capacity.
- **Design rule:** optional automatic “Filling fast” label when fewer than 30 seats are left. Apply only to an otherwise open batch with known available seats; an exhausted batch should not allow booking.
- Do not infer a numeric booked count from lead status or local click events. Determine whether it is managed manually, imported or synchronized with Upclass.
- Fee for a selected mode = valid batch override, otherwise the linked course's mode fee. Validate fee totals and instalments and confirm due-date rules.
- The course and batch visibility rules should agree. Closed/TBA/hidden batches should never present misleading admission availability.
- If the start date or class time is unknown, use an explicit TBA state rather than a fabricated schedule. Access-until must not precede a known start date.
- Classroom mode needs appropriate venue information; online access instructions are handled according to the external access configuration. Do not expose private joining links to unauthenticated visitors.

## 10. Website content administration

```mermaid
flowchart LR
    Dash(["Admin dashboard"]) --> Select{"Content module"}
    Select --> Banner["Banners / promos"]
    Banner --> BFields["Placement, desktop/mobile image, redirect, dates, active flag, order"]
    Select --> Videos["YouTube videos"]
    Videos --> VFields["Paste URL; fetch metadata; category, feature flag, ordering"]
    Select --> Gallery["Gallery"]
    Gallery --> GFields["Upload validated files; publish, reorder or confirm delete"]
    Select --> FAQ["Global FAQs"]
    FAQ --> FFields["Question, answer, category, visibility, order"]
    Select --> Settings["Site settings"]
    Settings --> SFields["Stats, contact, maps, socials, Upclass and lead-alert settings"]
    BFields --> Check{"Valid?"}
    VFields --> Check
    GFields --> Check
    FFields --> Check
    SFields --> Check
    Check -->|"No"| Error["Field / upload / provider error; correct or retry"] --> Select
    Check -->|"Yes"| Save["Save / publish"]
    Save --> Website["Update corresponding public website section"]
```

### 10.1 Banners and promos

1. Search/filter by placement and status; drag rows to reorder.
2. Add/edit drawer: internal name, placement (**Hero, Promo, Popup**), desktop and mobile images, optional redirect URL, start/end date and active flag.
3. Validate images and dates; save. A banner is display-eligible only when active and within its configured date window.
4. Render the appropriate responsive asset and respect placement/order. Inactive or expired banners are omitted. Popup frequency and responsive fallback behavior must be confirmed.

### 10.2 Teaching videos

```mermaid
flowchart LR
    Add["Add / edit video"] --> URL["Enter YouTube URL"]
    URL --> Valid{"Valid supported link?"}
    Valid -->|"No"| Error["Show URL error"] --> URL
    Valid -->|"Yes"| Fetch["Fetch video title, thumbnail and duration"]
    Fetch --> Meta{"Metadata fetched?"}
    Meta -->|"No"| Retry["Show retry / unavailable error"] --> Fetch
    Meta -->|"Yes"| Configure["Category, homepage feature flag and order"]
    Configure --> Save["Save"]
    Save --> View["Display eligible videos in Experience Our Teaching"]
```

Free preview lectures are managed on the course editor and may use supported embeddable links from Upclass, unlisted YouTube or other compatible providers. Public teaching videos and course previews are distinct concepts in the data model.

### 10.3 Institute gallery

- Upload one or more supported photos; display queued files and remove any invalid/unwanted file before submission.
- Validate MIME/type, file size and dimensions according to policy; save file and gallery record.
- Use publish-immediately option, reorder and edit as needed; only published items appear on the website.
- Deletion requires explicit confirmation; remove the gallery reference and clean up an underlying asset only if no remaining record uses it. Failed uploads must not leave broken public records.

### 10.4 FAQs

- Global FAQ list supports search, category filtering, add/edit and reorder. Show active/visible questions on associated public pages.
- Course-specific FAQs are edited within a course and are scoped to that course.
- Proposed single FAQ store with optional course relationship; determine whether batch-specific questions are global or need a separate targeting rule.

### 10.5 Settings

- Update institute metrics, phone, email, address, office hours, Maps URL, social links, Upclass student login URL, notification email and WhatsApp click-to-chat number.
- Validate counts and URLs/contacts; save changes and display acknowledgement. Handle failure without overwriting valid prior values.
- Public website receives only public-safe settings. Notification destinations and any private secrets remain server-side; they are not exposed in a public settings response.

## 11. External integration sequence

```mermaid
sequenceDiagram
    actor V as Visitor
    participant W as Website
    participant D as Local catalogue
    participant U as Upclass (external)
    V->>W: Select course or batch and mode
    W->>D: Read published data and checkout destination
    D-->>W: Effective fee, admission status, URL
    alt Purchase CTA available
        W-->>V: Show enrol / book seat CTA
        V->>W: Click CTA
        W-->>V: Redirect to configured Upclass checkout
        V->>U: Continue admission
        U-->>V: External checkout outcome and access
    else Unavailable or unconfigured
        W-->>V: Show alternative batch or contact option
    end
```

**No confirmed payment webhook or seat-sync interface** is represented as implemented. If the institute requires synchronization, define Upclass's actual API capabilities, secure event verification, external identifiers, idempotent updates, failure recovery and reconciliation before adding payment/enrollment tables.

## 12. Core cross-module business rules

| Rule                        | Expected behavior                                                                                                                                                     |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Course and batch publishing | Public pages use publish/status + visibility checks. Homepage and upcoming flags control placement, not access authorization.                                         |
| Local price presentation    | Show active supported mode fees, applicable override and taxes/instalments as configured. The external checkout price must be reconciled with the site configuration. |
| Seat availability           | Capacity and booked count are the sources for displayed seats, once the confirmed booking-count source is known.                                                      |
| Lead status                 | CRM follow-up, not a payment ledger.                                                                                                                                  |
| Lead notification           | Store lead successfully before notifying. Notification failure must not lose the lead.                                                                                |
| Media                       | Validate file format; keep reusable assets referenced; avoid broken URLs.                                                                                             |
| Content order               | Maintain deterministic ordering; changes appear on the appropriate public section.                                                                                    |
| Time-dependent data         | Interpret schedules and banner windows consistently in the configured institute timezone.                                                                             |
| Personal data               | Limit lead access to authorized staff; protect export, retention and deletion.                                                                                        |
| Input handling              | Validate client- and server-side; sanitize rich text and validate URLs to reduce injection/redirection risks.                                                         |

## 13. Suggested acceptance tests

| Scenario                                     | Expected result                                             |
| -------------------------------------------- | ----------------------------------------------------------- |
| Browse/sort/filter with no results           | Clear empty state and reusable filters.                     |
| View a hidden/draft course by URL            | Public route refuses unavailable content.                   |
| Click an unsupported mode or closed batch    | Purchase CTA unavailable; alternate contact path remains.   |
| Valid demo form                              | One New lead is persisted, shown in admin and acknowledged. |
| Invalid phone / missing required data        | Field errors, no record created.                            |
| Lead save succeeds but email fails           | Lead remains available; failure can be retried.             |
| Staff changes lead status/notes              | Admin list and dashboard refresh.                           |
| Staff saves a course draft                   | Public pages unchanged.                                     |
| Staff publishes a valid visible course       | Course list/detail and selected homepage placement update.  |
| Batch fee override removed                   | Website falls back to course fee for that mode.             |
| Seat count reaches threshold or zero         | Filling-fast/availability behavior follows effective rules. |
| Banner expired or inactive                   | Banner not shown.                                           |
| YouTube URL invalid or metadata lookup fails | Recoverable error and no broken public card.                |
| Gallery deletion cancelled                   | Photo and references remain intact.                         |
| Unauthorized admin/lead request              | Auth required; no private data disclosed.                   |

## 14. Decisions to confirm before development

1. Exact Upclass checkout URL mapping per course/batch/mode and how payment/access is handed back.
2. Booked-seat source, update frequency and handling of cancellation or overbooking; do not invent a synchronization API.
3. Whether callback/enquiry uses the same form as free demo; required fields plus consent and duplicate policies.
4. Exact staff roles, password-recovery mechanism, and who can export or remove sensitive lead records.
5. Global versus batch-specific FAQ scope, image formats, popup behavior and publication rules.
6. Exact instalment rules, tax/discount presentation and external checkout reconciliation.
7. Whether internal learning, attendance, tests, student enrollment and payment reporting are a future requirement. They are not confirmed local modules in the supplied design.

**Diagram usage:** Mermaid blocks can render in compatible Markdown viewers (e.g., GitHub or an IDE with Mermaid support), or can be pasted into a Mermaid editor. The corresponding editable FigJam board is linked at the top.
