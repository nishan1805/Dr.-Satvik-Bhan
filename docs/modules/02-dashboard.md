# Module: Dashboard

Figma: Dashboard `817:50483`, empty state `817:51836`, menus and popovers `834:84068`.

**Code:** `src/modules/dashboard/` (reads other modules through their **services**, never their repositories; its own repository calls only the two dashboard SQL functions), `src/features/dashboard/`, `src/app/(admin)/(panel)/dashboard`, `src/app/api/v1/attention`. Database: `supabase/migrations/20261227300000_create_dashboard.sql`.

There is no notification feature. The bell in the top bar shows **Needs attention** instead: a list worked out from the current data. Nothing is stored and there is no "read" state.

## 1. Process flow

```mermaid
flowchart TD
    Open(["Admin opens /dashboard"]) --> Load["Load cards and widgets"]
    Load --> View["Show dashboard; a widget with no data shows its empty state"]
    View --> Action{"Admin action"}
    Action -->|"Refresh"| Load
    Action -->|"Trend: 7 days / 30 days / custom"| Trend["Reload chart for the range"] --> View
    Action -->|"Quick Action"| Quick["Add course, Add batch, Add banner, Export leads CSV"]
    Action -->|"See all / View all / a Needs attention row"| Lists["Leads, Batches or Banners"]
    Action -->|"Lead row menu"| Row["View, WhatsApp, copy phone, change status, delete"]
```

## 2. Workflow: Needs attention

```mermaid
flowchart TD
    Page(["Any admin page"]) --> Fetch["GET /api/v1/attention"]
    Fetch --> Any{"Anything to do?"}
    Any -->|"No"| Quiet["Bell without a mark; 'You are all caught up'"]
    Any -->|"Yes"| Badge["Bell shows the number of rows"]
    Badge --> Pick["Admin opens a row"] --> Fix["Fix it in Leads, Batches or Banners"]
    Fix --> Gone["The row is gone on the next load"]
```

The bell and the dashboard box show the same list, from one source.

| Row                   | Shown when                                                                                                       | Opens      |
| --------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------- |
| Follow-ups due        | Status FOLLOW_UP and `follow_up_at` is today or earlier; one row with the count                                  | Leads      |
| Leads not contacted   | Status NEW and received 2 or more days ago (by date); one row with the count                                     | Leads      |
| Batch already started | Visible, status UPCOMING and `start_date` before today; one row per batch, up to 5, then a row counting the rest | That batch |
| Home banner ending    | The live Hero banner ends within 3 days and no other Hero banner follows it                                      | Banners    |
| No home banner        | No Hero banner is live today                                                                                     | Banners    |

A published or upcoming course cannot be missing its mode or fee (publishing checks both), so there is no row for that.

## 3. Screen layout

| Row | Left (wide)              | Right            |
| --- | ------------------------ | ---------------- |
| 1   | Four cards across        |                  |
| 2   | Admissions Enquiry Trend | Needs attention  |
| 3   | Today's follow-ups       | Upcoming batches |
| 4   | Course-wise enquiries    | Lead status      |
| 5   | Recent leads, full width |                  |

Above the cards: today's date, "Last updated", Refresh and Quick Action. On a narrow screen everything is one column in this order.

## 4. Card and widget definitions

All day boundaries use `Asia/Kolkata`. Nothing here is stored; it is calculated on read.

| Widget                   | Calculation                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------------- |
| New leads today          | `leads.received_at` today; delta = today minus yesterday                                                |
| Leads this week          | Since Monday; delta % against the same days of the previous week; no % when that was zero               |
| Active batches           | Visible, `status` OPEN or UPCOMING; sub-line "open · upcoming"                                          |
| Leads to contact         | `status` NEW or FOLLOW_UP; sub-line "new · follow-up"                                                   |
| Admissions Enquiry Trend | Lead count per day; last 7 days, last 30 days or a custom range of up to 90 days                        |
| Today's follow-ups       | FOLLOW_UP leads due today or overdue: name, phone, time, channel, note, WhatsApp; 5 rows and "View all" |
| Upcoming batches         | Visible, not CLOSED, `start_date` today or later, or TBA (last); the next 3                             |
| Course-wise enquiries    | Leads received in the last 30 days, counted by course; top 5; leads without a course are left out       |
| Lead status              | Leads received in the last 30 days, counted by status                                                   |
| Recent leads             | Latest 4 by `received_at`, then `id`                                                                    |
| Last updated             | Time of the last successful load (client side)                                                          |

Order: lists are newest first. Today's follow-ups are ordered by `follow_up_at`, latest first, so today's are above older overdue ones. Upcoming batches is the exception: nearest start date first.

## 5. Data

No new table. The dashboard reads `leads`, `courses`, `batches` and `banners`. The migration adds two SQL functions (leads per Indian day, leads per course) and an index for the follow-up list.

`leads.follow_up_reminded_at` was for the reminder job. It stays in the database, unused.

## 6. API and rules

| Method and path            | Purpose                                                                     |
| -------------------------- | --------------------------------------------------------------------------- |
| `GET /api/v1/attention`    | The Needs attention rows for the bell                                       |
| `GET /api/v1/leads/export` | `ids` is now optional; without it, the leads of the last 30 days (max 1000) |

- The dashboard page reads through services on the server. The trend range is in the URL (`range`, `from`, `to`), and Refresh reads the page again.
- Lead actions (status, delete) use the existing leads endpoints.
- The not-contacted row opens the Leads list on the New tab with the date filter set to the same last day, so it lists what was counted. The follow-ups row opens the Follow-up tab. A Lead status row opens that status for the last 30 days.
- Count with aggregate queries or SQL functions; no query per card or row in a loop.
- A failed widget shows its own error; the rest of the page still renders.
- The bell loads after the page, so it never delays it.

## 7. Where this differs from the Figma design

| Design shows                              | We build                                                                     |
| ----------------------------------------- | ---------------------------------------------------------------------------- |
| Notifications popover and "Mark all read" | Needs attention; a row goes away when its problem is fixed                   |
| Trend and upcoming batches, then leads    | Also Needs attention, Today's follow-ups, Course-wise enquiries, Lead status |
| A batch with mode "Live"                  | Online, Offline or Hybrid                                                    |
| "View live website" in the profile menu   | Added with the website                                                       |

## 8. Not included

- Fees or revenue: payment happens on another site.
- Website visitors: needs an analytics service.
- Admission conversion: leads have no "Enrolled" status.

## 9. Status

Built. The cards, the trend and the course-wise widget need the migration on the database; without it they show their own error.
