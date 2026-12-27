# Module: Batches

Figma: list `834:65298`, add `834:65047`, edit `834:65173`, menus `834:67536`, delete `834:67930`, empty states `875:6882` / `875:7265`.

**Code:** `src/modules/batches/` (reads course data through the courses **service**), `src/features/batches/`, `src/app/(admin)/(panel)/batches`, `src/app/api/v1/batches`. Database: `supabase/migrations/20261227200000_create_batches.sql`.

## 1. Process flow: add or edit a batch

```mermaid
flowchart TD
    List(["Batches list"]) --> Form["Add new batch / Edit / Duplicate"]
    Form --> Course["Linked course * and batch name *"]
    Course --> Mode["Mode *: one of the course's modes"]
    Mode --> Fee["Fee and original fee fill from that mode; editable"]
    Fee --> Dates["Start date or TBA, class days, start and end time"]
    Dates --> Kind{"Mode"}
    Kind -->|"Online"| Access["Live class access"]
    Kind -->|"Offline / Hybrid"| Venue["Venue + live class access"]
    Access --> Status["Status, Visible on website, Show on Upcoming page"]
    Venue --> Status
    Status --> Valid{"Valid?"}
    Valid -->|"No"| Fix["Field errors"] --> Form
    Valid -->|"Yes"| Save["Save and revalidate public pages"] --> List
```

Each batch has exactly one mode, chosen from the modes of its course. Duration and instalments are read from the course. Add and edit use the same form; the edit screen opens it filled in. Leaving it with typed changes asks first.

## 2. Workflow: batch status

```mermaid
stateDiagram-v2
    [*] --> UPCOMING: created (default)
    UPCOMING --> OPEN: admissions open
    OPEN --> CLOSED: admissions close
    UPCOMING --> CLOSED: cancelled
    CLOSED --> OPEN: reopened
```

## 3. ER diagram

```mermaid
erDiagram
    direction LR
    courses o|..o{ batches : "scheduled as"
    batches {
        uuid id PK
        uuid course_id FK "nullable"
        text name
        date start_date "nullable"
        weekday[] class_days
        time class_start_time "nullable"
        time class_end_time "nullable"
        delivery_mode mode
        numeric fee_inr "nullable"
        numeric original_fee_inr "nullable"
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
    courses {
        uuid id PK
        text name
    }
```

## 4. Field dictionary

#### `batches`

One scheduled run of a course. It keeps its own mode and price; duration and instalments are read from the course.

| Column              | Type              | Null | Key | Rule / reference                                                      | Screen field                  |
| ------------------- | ----------------- | ---- | --- | --------------------------------------------------------------------- | ----------------------------- |
| `id`                | uuid              | no   | PK  | default gen_random_uuid()                                             |                               |
| `course_id`         | uuid              | yes  | FK  | courses.id; required on create, NULL only after its course is deleted | Linked course *               |
| `name`              | text              | no   |     |                                                                       | Batch name *                  |
| `start_date`        | date              | yes  |     | NULL = TBA; shown formatted; used for filters and countdown           | Start date                    |
| `class_days`        | weekday[]         | no   |     | default empty                                                         | Class days                    |
| `class_start_time`  | time              | yes  |     | NULL = TBA                                                            | Class starts                  |
| `class_end_time`    | time              | yes  |     | after class_start_time                                                | Class ends                    |
| `mode`              | delivery_mode     | no   |     | one of the course's modes                                             | Mode *                        |
| `fee_inr`           | numeric           | yes  |     | numeric(10,2), >= 0; copied from the course's mode; NULL = Fee TBA    | Fee (₹)                       |
| `original_fee_inr`  | numeric           | yes  |     | >= fee_inr; copied with the fee                                       | Original Fee (₹), optional    |
| `venue`             | text              | yes  |     | required for OFFLINE and HYBRID                                       | Venue                         |
| `live_class_access` | live_class_access | yes  |     |                                                                       | Live class access             |
| `status`            | batch_status      | no   |     | default UPCOMING                                                      | Status                        |
| `is_visible`        | boolean           | no   |     | default true                                                          | Visible on website            |
| `show_on_upcoming`  | boolean           | no   |     | default true                                                          | Show on Upcoming Batches page |
| `created_by`        | uuid              | yes  | FK  | admin_profiles.id                                                     |                               |
| `updated_by`        | uuid              | yes  | FK  | admin_profiles.id                                                     |                               |
| `created_at`        | timestamptz       | no   |     | default now()                                                         |                               |
| `updated_at`        | timestamptz       | no   |     | default now()                                                         |                               |

## 5. API and rules

### Mode and price

- The mode list has the modes of the linked course.
- Choosing a course or a mode fills Fee and Original Fee from the course. Both can be changed by hand.
- The saved price belongs to the batch: a later change to the course's price does not touch it.
- When editing, a hint under the fee shows what the course charges for that mode now.
- If the course no longer offers the saved mode, the batch keeps it, and it stays selectable on that batch.
- A course marked Fee TBA fills an empty fee; an empty fee shows "Fee TBA".
- Payment happens on the other site, through the course's checkout URL. A batch price is what this site shows; it does not change what that site charges.

### Form rules

- Linked course, batch name and mode are required. A course without a mode cannot have a batch; the form links to the course so modes can be added.
- Venue is required for Offline and Hybrid, and cleared for Online.
- An end time needs a start time and must be after it. Days, times and start date can be left as TBA.
- A past start date is allowed, so a batch that has already started can be recorded.
- A duplicate is named "Copy of …", is Upcoming and is hidden from the website until switched on.
- The list shows a "Hidden" mark on batches that are not visible on the website.

### API

| Method and path                        | Purpose                                        |
| -------------------------------------- | ---------------------------------------------- |
| `POST /api/v1/batches`                 | Create                                         |
| `PATCH`, `DELETE /api/v1/batches/[id]` | Save the edit form, delete                     |
| `PATCH /api/v1/batches/[id]/status`    | Open, Upcoming or Closed                       |
| `POST /api/v1/batches/[id]/duplicate`  | Copy                                           |
| `GET /api/v1/courses/[id]`             | The course's modes, prices and duration (form) |

The list and edit screens read through the service on the server, so there is no `GET` for batches.

- Website (later): only `is_visible` batches; the Upcoming page also needs `show_on_upcoming` and status not CLOSED.
- Seat capacity is not collected or shown.
- The edit screen sample shows live class access "Student app and PC", which is not a dropdown value. The dropdown values are used.
- Order: newest first, `created_at desc, id desc`.
- The "start month" filter comes from `start_date`; it matches that month in any year, and TBA matches batches without a date.
- Delete is permanent, the course stays published.

## 6. Where this differs from the Figma design

| Design shows                                           | We build                                                 |
| ------------------------------------------------------ | -------------------------------------------------------- |
| Fee and instalments "inherited from the linked course" | The batch's own fee, filled from the course and editable |
| Two fees on a row, such as "₹22,000 / ₹28,000"         | One fee, for the batch's mode                            |
| A start date such as "7th / 10th Jan"                  | One date, formatted when shown, or TBA                   |
| All three modes to choose from                         | Only the modes of the linked course                      |
| Read-only cards on the edit screen, each with Edit     | The form itself, filled in                               |
| "Preview" button on the edit screen                    | Built with the website                                   |
| "Save and exit" in the header of the add screen        | Only "Create batch", which does the same                 |
| No serial number column                                | S.No. column, as in the other lists                      |

## 7. Status

Built: list with tabs, search, filters and pagination; add, edit, duplicate, change status and delete. The website part (Upcoming Batches page, Preview) is not built.
