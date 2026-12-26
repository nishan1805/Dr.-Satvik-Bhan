# Module: Authentication

Figma section `817:50197`: sign in (9 states), forgot / reset password (6 states), change password (`834:84197`).

**Code:** `src/modules/auth/`, `src/features/auth/`, `src/app/(admin)/(auth)`, `src/app/(admin)/(panel)`, `src/app/api/v1/auth`. Guard: `src/proxy.ts`. **Status:** built.

## 1. Process flow: sign in

```mermaid
flowchart TD
    Open(["Open an admin URL"]) --> Has{"Valid session?"}
    Has -->|"Yes"| Dash["Show the requested page"]
    Has -->|"No, it expired"| Expired["Login with 'Session expired' alert"] --> Form
    Has -->|"No"| Form["Login: email + password (Show / Hide)"]
    Form --> Fields{"Fields valid?"}
    Fields -->|"No"| FieldError["Field validation messages"] --> Form
    Fields -->|"Yes"| Submit["Submitting state, button disabled"]
    Submit --> Result{"Result"}
    Result -->|"Network failure"| Network["'Network error' alert"] --> Form
    Result -->|"Too many attempts"| Limited["'Too many attempts' alert"] --> Form
    Result -->|"Wrong credentials or inactive admin"| Invalid["'Couldn't sign in' (same text for both)"] --> Form
    Result -->|"Success"| Session["Set session cookie"] --> Dash
    Dash --> Menu["Profile menu"]
    Menu -->|"Log out"| Out["Clear session"] --> Form
    Menu -->|"View live website"| Site(["Public site"])
```

## 2. Process flow: password

A new password needs 8 to 72 characters with an uppercase letter, a lowercase letter, a number and
a special character. Sign-in does not check this, so older passwords keep working.

```mermaid
flowchart TD
    Forgot(["Forgot password?"]) --> Email["Enter staff email"]
    Email --> Sent["'Check your email' (same answer for unknown emails)"]
    Sent -->|"Resend reset link"| Email
    Sent --> Link["Open link from email"]
    Link --> Valid{"Link still valid?"}
    Valid -->|"No"| Dead["'Reset link expired', back to sign in"]
    Valid -->|"Yes"| New["New password + confirm"]
    New --> Match{"Match and strong enough?"}
    Match -->|"No"| Fix["Highlight field"] --> New
    Match -->|"Yes"| Done(["'Password updated', sign in again"])
    Change(["Profile menu: Change password"]) --> Modal["Current, new (strong), confirm"]
    Modal --> Check{"Current correct and new ones match?"}
    Check -->|"No"| Err["Show error in modal"] --> Modal
    Check -->|"Yes"| Saved(["Password changed"])
```

## 3. Workflow: who calls what

```mermaid
sequenceDiagram
    actor A as Admin
    participant P as Login page
    participant R as api/v1/auth
    participant S as auth.service
    participant SB as Supabase Auth
    participant DB as auth.repository
    A->>P: email + password
    P->>R: POST /login
    R->>R: rate limit, Zod validation
    R->>S: signIn(email, password)
    S->>DB: signInWithPassword
    DB->>SB: verify
    SB-->>DB: session or error
    S->>DB: find admin_profiles by user id
    alt no profile or is_active = false
        S-->>R: AppError (generic message)
    else active admin
        S-->>R: session
        R-->>P: Set-Cookie (httpOnly)
        P-->>A: redirect to next or /dashboard
    end
```

## 4. ER diagram

```mermaid
erDiagram
    direction LR
    auth_users ||--o| admin_profiles : "has profile"
    media_assets o|..o{ admin_profiles : "avatar"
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
        text file_name
    }
```

No session, reset-token or login-attempt tables: Supabase Auth owns those. `enable_signup = false` is already set, so admins are created with `pnpm admin:create`.

The first migration creates only `admin_role` and `admin_profiles`. `avatar_asset_id` is added later, together with `media_assets`; until then the top bar shows initials.

## 5. Field dictionary

#### `auth_users`

Managed by Supabase Auth (`auth.users`). We never write password or token columns ourselves.

| Column               | Type        | Null | Key | Rule / reference               | Screen field  |
| -------------------- | ----------- | ---- | --- | ------------------------------ | ------------- |
| `id`                 | uuid        | no   | PK  | managed by Supabase            |               |
| `email`              | text        | no   | UK  | unique, managed                | Email address |
| `encrypted_password` | text        | no   |     | managed, never read by the app | Password      |
| `last_sign_in_at`    | timestamptz | yes  |     | managed                        |               |

#### `admin_profiles`

App data for an admin. One row per staff login.

| Column            | Type        | Null | Key    | Rule / reference                             | Screen field               |
| ----------------- | ----------- | ---- | ------ | -------------------------------------------- | -------------------------- |
| `id`              | uuid        | no   | PK, FK | auth_users.id                                |                            |
| `full_name`       | text        | no   |        |                                              | Top bar name               |
| `role`            | admin_role  | no   |        | default ADMIN                                | Top bar role (Super Admin) |
| `avatar_asset_id` | uuid        | yes  | FK     | media_assets.id                              | Top bar photo              |
| `is_active`       | boolean     | no   |        | default true; inactive admins cannot sign in |                            |
| `created_at`      | timestamptz | no   |        | default now()                                |                            |
| `updated_at`      | timestamptz | no   |        | default now()                                |                            |

## 6. API and rules

| Method and path                     | Purpose                          |
| ----------------------------------- | -------------------------------- |
| `POST /api/v1/auth/login`           | Sign in (rate limited)           |
| `POST /api/v1/auth/logout`          | Sign out                         |
| `POST /api/v1/auth/forgot-password` | Send reset mail (rate limited)   |
| `POST /api/v1/auth/reset-password`  | Set password from a reset link   |
| `POST /api/v1/auth/change-password` | Signed-in admin changes password |

- Every route is protected unless it is on the public list: [code-rules 9.4](../code-rules.md).
- Every admin route handler verifies the session and the admin's `is_active` and role. The cookie existing is not enough.
- Sign-in and forgot-password never reveal whether an email exists.
- Passwords and tokens are never logged.
- A password reset ends every session of the account. A password change also ends every session, including the current one, so the admin signs in again with the new password.
- The reset mail links to `/reset-password?token_hash=…` (`supabase/templates/recovery.html`); the link works once.
- Rate limits are counted per server instance (`src/lib/rate-limit.ts`), on top of Supabase's own limits.
