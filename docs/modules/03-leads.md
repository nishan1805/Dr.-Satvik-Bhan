# Module: Leads

Figma: list `834:71466`, drawer `834:71787`, menus `834:72658`, follow-up / delete modals `834:72845`, notes `834:73401`, bulk `880:6564`.

**Code:** `src/modules/leads/`, `src/features/leads/`, `src/app/(admin)/(panel)/leads`, `src/app/api/v1/leads`.

## 1. Process flow: enquiry from the website (website phase)

Built with the website. Until then the admin panel is tested with seed leads. The website has one enquiry form, Contact Us, and it writes to the `leads` table.

```mermaid
flowchart TD
    V(["Visitor"]) --> Form["Contact Us form: name *, +91 mobile *, email, course *, target year, message"]
    Form --> Post["POST /api/v1/leads"]
    Post --> Guard{"Rate limit and validation pass?"}
    Guard -->|"No"| Err["Show errors, keep typed values"]
    Guard -->|"Yes"| Save["Insert lead: NEW"]
    Save --> Ok(["'Our team will contact you'"])
```

## 2. Process flow: admin follow-up

```mermaid
flowchart TD
    List["Leads list: tabs All / New / Called / Follow-up / Not interested"] --> Find["Search name, phone, course; filter course and dates (default 30 days)"]
    Find --> Any{"Results?"}
    Any -->|"No"| Empty["Empty / no-results state, clear filters"]
    Any -->|"Yes"| Pick{"Action"}
    Pick -->|"Open row"| Drawer["Details drawer"]
    Pick -->|"Select rows"| Bulk["Change status, Export CSV, Delete"]
    Drawer --> Edit["Edit basic details"]
    Drawer --> Wa["WhatsApp / copy phone or email"]
    Drawer --> Status["Change Lead Status"]
    Drawer --> Note["Add internal note"]
    Drawer --> Follow["Schedule follow-up: date *, time *, channel, note"]
    Follow --> SetFollow["Status becomes FOLLOW_UP"]
    Pick -->|"Delete lead"| Confirm{"Confirm permanent delete?"}
    Confirm -->|"Yes"| Gone["Delete the lead row, notes and follow-up included"]
    Confirm -->|"No"| List
```

## 3. Workflow: lead status

```mermaid
stateDiagram-v2
    [*] --> NEW: Contact Us form
    NEW --> CALLED: spoke with the lead
    NEW --> FOLLOW_UP: follow-up scheduled
    CALLED --> FOLLOW_UP: callback scheduled
    FOLLOW_UP --> CALLED: follow-up done
    NEW --> NOT_INTERESTED
    CALLED --> NOT_INTERESTED
    FOLLOW_UP --> NOT_INTERESTED
    NOT_INTERESTED --> CALLED: reopened by admin
```

The dropdown lets an admin pick any status; the arrows show the normal path. There is no "Enrolled" status for now.

## 4. ER diagram

```mermaid
erDiagram
    direction LR
    courses o|..o{ leads : "interests"
    leads {
        uuid id PK
        text full_name
        text phone
        text email "nullable"
        uuid course_id FK "nullable"
        text course_interest_label "nullable"
        smallint target_year "nullable"
        text message "nullable"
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
    courses {
        uuid id PK
        text name
    }
```

## 5. Field dictionary

#### `leads`

Every enquiry, its follow-up and its notes. The only leads table.

| Column                  | Type              | Null | Key | Rule / reference                                    | Screen field              |
| ----------------------- | ----------------- | ---- | --- | --------------------------------------------------- | ------------------------- |
| `id`                    | uuid              | no   | PK  | default gen_random_uuid()                           |                           |
| `full_name`             | text              | no   |     |                                                     | Full Name *               |
| `phone`                 | text              | no   |     | stored as +91XXXXXXXXXX                             | Mobile Number *           |
| `email`                 | text              | yes  |     |                                                     | Email (Optional)          |
| `course_id`             | uuid              | yes  | FK  | courses.id                                          | Interested Course *       |
| `course_interest_label` | text              | yes  |     | course name at submit time; survives course delete  | Course interest           |
| `target_year`           | smallint          | yes  |     |                                                     | Target UPSC Year          |
| `message`               | text              | yes  |     |                                                     | Lead Message              |
| `status`                | lead_status       | no   |     | default NEW                                         | Lead Status               |
| `notes`                 | jsonb             | no   |     | default []; items {id, body, author_id, created_at} | Activity & notes          |
| `follow_up_at`          | timestamptz       | yes  |     | entered in Asia/Kolkata                             | Follow-up date * + Time * |
| `follow_up_channel`     | follow_up_channel | yes  |     |                                                     | Channel                   |
| `follow_up_note`        | text              | yes  |     |                                                     | Reminder note             |
| `follow_up_reminded_at` | timestamptz       | yes  |     | not used (no reminders)                             |                           |
| `updated_by`            | uuid              | yes  | FK  | admin_profiles.id                                   |                           |
| `received_at`           | timestamptz       | no   |     | default now()                                       | Received / Submitted      |
| `updated_at`            | timestamptz       | no   |     | default now()                                       |                           |

## 6. API and rules

| Method and path                    | Purpose                                                    |
| ---------------------------------- | ---------------------------------------------------------- |
| `POST /api/v1/leads`               | Public submit, rate limited (website phase, not built yet) |
| `GET /api/v1/leads/[id]`           | Drawer data                                                |
| `PATCH /api/v1/leads/[id]`         | Basic details                                              |
| `PATCH /api/v1/leads/bulk`         | Status of one or many: `{ids, status}`, at most 50         |
| `DELETE /api/v1/leads/bulk`        | Permanent delete of one or many: `{ids}`, at most 50       |
| `GET /api/v1/leads/export?ids=`    | CSV of the ticked rows; without `ids`, the last 30 days    |
| `POST /api/v1/leads/[id]/notes`    | Add note                                                   |
| `PUT /api/v1/leads/[id]/follow-up` | Schedule or replace the follow-up                          |
| `GET /api/v1/courses?q=`           | Course dropdown: 10 options and `meta.total`               |

The admin list has no API: the page calls the service directly. Its URL takes `page`, `pageSize`, `status`, `q`, `course`, `range` (`7d`, `30d`, `month`, `90d`, `custom`), `from` and `to`.

- List order: `received_at desc, id desc`. Indexes: `(status, received_at)`, `(course_id, received_at)`, `(phone)`.
- Search (`q`) matches name, phone or course label (contains, any case), each with a trigram index. The words must be in one of them, not spread across two.
- Adding a note appends to `notes` in one database function, so two admins cannot overwrite each other.
- Scheduling sets the `follow_up_*` columns, sets status FOLLOW_UP and appends an activity note, so earlier follow-ups stay in the history.
- No reminder is sent. Due follow-ups are shown on the [Dashboard](02-dashboard.md), while status is FOLLOW_UP.
- CSV export: escape cells that start with `= + - @` to block spreadsheet formula injection.
- Phone, email and message are personal data: never logged, never in a public response.
