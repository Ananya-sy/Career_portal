# Careers Portal

Techforcz careers portal, built to sit beside Ozone. One app, two sides:

- **External careers site** (`/`): public job listings, job pages, an application form, a Workday-style profile (`/profile`) and application tracking (`/my-applications`). People sign in at `/login` with **Google**, an **emailed 6-digit code**, or a password.
- **Internal hiring workspace** (`/admin`): anyone who signs in with a **company email** gets it. Post jobs, review applicants on a drag-and-drop pipeline, leave notes and ratings, schedule interviews, and manage the team.

| Part | Tech | Hosted on |
| --- | --- | --- |
| `web/` | Next.js 16, React 19, Tailwind 4 | Vercel (or Render) |
| `api/` | Node 22, Express 5, TypeScript, Zod | Render |
| `supabase/` | Postgres, Auth, Storage | Supabase |

```
Browser ──(Supabase Auth: Google / email link)──► Supabase Auth
   │
   └──(Bearer access token)──► Express API on Render ──(service role)──► Supabase Postgres + Storage
```

The browser only ever has the Supabase **anon** key. All reads and writes of hiring data go through the API, which checks the user's token, the company email domain and the staff role. Resumes live in a private bucket and staff open them through 5-minute signed links.

## Roles

| Role | Can do |
| --- | --- |
| Admin | Everything, plus team roles, departments, deleting jobs |
| Recruiter / HR | Create and edit jobs, move any candidate, schedule interviews |
| Hiring manager | See only jobs where they are the hiring manager; review, rate, note and move those candidates |

New staff start as **hiring manager** on their first sign-in. Emails listed in `ADMIN_EMAILS` start as **admin**, and admins can change anyone's role in Settings.

---

## 1. Supabase

1. Create a project at supabase.com.
2. **SQL Editor** → paste and run `supabase/migrations/0001_init.sql`, then `0002_profiles.sql`, then `0003_job_ids_referrals.sql` (one at a time, in order). This creates all tables, default pipeline stages, row level security and the private `resumes` bucket.
3. **Authentication → Providers**
   - **Email**: enabled (used for the staff sign-in link).
   - **Google**: enabled. Create an OAuth client in Google Cloud Console (APIs & Services → Credentials → OAuth client ID → Web application) and add the redirect URI Supabase shows you (`https://<project>.supabase.co/auth/v1/callback`). Paste the client ID and secret into Supabase.
4. **Authentication → URL Configuration**
   - Site URL: your frontend URL, e.g. `https://careers.yourcompany.com`
   - Redirect URLs: `http://localhost:3000/auth/callback` and `https://careers.yourcompany.com/auth/callback` (add your Vercel preview URL too if you want).
5. **Project Settings → API**: copy the Project URL, the `anon` key (for the web app) and the `service_role` key (for the API only, keep it secret).
6. **Email codes (OTP): make the email show the 6-digit code, not a link.** Go to **Authentication → Emails → Templates** (older dashboards: Email Templates). Do this for **Confirm signup**, **Magic Link** and **Reset Password**:
   - Delete everything in the **Message body** box, including any `{{ .ConfirmationURL }}` link.
   - Paste this, then click **Save**:

   ```html
   <h2>Your Techforcz Careers code</h2>
   <p>Enter this code on the website to continue:</p>
   <p style="font-size:32px;font-weight:bold;letter-spacing:8px;margin:16px 0">{{ .Token }}</p>
   <p>This code expires in 1 hour. If you didn't ask for it, you can ignore this email.</p>
   ```

   Suggested subjects: Confirm signup = `Your Techforcz Careers sign-up code`, Magic Link = `Your Techforcz Careers sign-in code`, Reset Password = `Your Techforcz Careers reset code`.
   New users get "Confirm signup", returning users get "Magic Link". If an email still shows a link, that template wasn't saved: open it again and check the body has `{{ .Token }}` and no `{{ .ConfirmationURL }}`.
   Also check **Authentication → Providers → Email → Email OTP Length** is 6.
7. **Send emails from your own address (not Supabase).** Supabase's built-in sender only allows about 2 emails per hour and shows Supabase as the sender, so codes often don't arrive. Set up your own SMTP under **Authentication → Emails → SMTP Settings → Enable custom SMTP**, then click **Save**:

   | Setting | Gmail / Google Workspace | Resend |
   | --- | --- | --- |
   | Sender email | `careers@techforcz.com` (or your Gmail) | `careers@techforcz.com` |
   | Sender name | `Techforcz Careers` | `Techforcz Careers` |
   | Host | `smtp.gmail.com` | `smtp.resend.com` |
   | Port | `465` | `465` |
   | Username | the full email address | `resend` |
   | Password | a 16-letter **App password** (not your normal password) | your Resend API key |

   - **Gmail app password:** turn on 2-Step Verification at myaccount.google.com/security, then open myaccount.google.com/apppasswords, create one called "Supabase", and paste the 16 letters (no spaces). Google Workspace admins may need to allow this for the account. Gmail sends up to about 500 emails a day.
   - **Resend:** sign up at resend.com, add and verify the `techforcz.com` domain (it gives you DNS records to add), then create an API key.
   - After saving, go to **Authentication → Rate Limits** and raise "Emails per hour" (e.g. 100).
   - Test: sign up on `/login` with your own email. The code email should arrive from your address within a minute.

## How to log in as HR / admin and post a job

1. In `api/.env` (and in Render later) set `ALLOWED_EMAIL_DOMAIN=techforcz.com` and put your own work email in `ADMIN_EMAILS`, e.g. `ADMIN_EMAILS=you@techforcz.com`. Restart the API.
2. In `web/.env.local` set `NEXT_PUBLIC_COMPANY_EMAIL_DOMAIN=techforcz.com`. Restart the web app.
3. Open the site and click **Sign in**. Use your @techforcz.com email (Google, or type the email and enter the 6-digit code).
4. You now see **Hiring workspace** in the top bar and a **Hiring** section in your avatar menu. Click it.
5. First time only: go to **Settings** and add your departments (e.g. Engineering, Design).
6. Go to **Jobs → New job**. Fill in the title, department, location, description and requirements. Set **Status = Open** and **Visibility = Public careers site**, then click **Create job**.
7. The job appears on the home page under **Open roles**. Applicants show up in **Jobs → Pipeline**, where you drag them between stages.

**Adding other HR people:** ask them to sign in once with their @techforcz.com email. Then, as admin, open **Settings → Team** and change their role to **Recruiter / HR** (can post jobs and manage all candidates) or **Hiring manager** (sees only the jobs assigned to them). Anyone listed in `ADMIN_EMAILS` is made admin automatically.

## 2. API on Render

1. Push this repo to GitHub.
2. Render → **New → Blueprint** → choose the repo (it reads `render.yaml`), or create a **Web Service** with root directory `api`, build `npm ci && npm run build`, start `npm start`.
3. Set the environment variables (see `api/.env.example`):

| Variable | Example |
| --- | --- |
| `SUPABASE_URL` | `https://abcd.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | service role key |
| `ALLOWED_EMAIL_DOMAIN` | `yourcompany.com` |
| `ADMIN_EMAILS` | `hr.lead@yourcompany.com` |
| `CORS_ORIGINS` | `https://careers.yourcompany.com,http://localhost:3000` |
| `WEB_URL` | `https://careers.yourcompany.com` |
| `RESEND_API_KEY` | optional, for candidate emails |
| `MAIL_FROM` | `Careers <careers@yourcompany.com>` |

4. Check `https://<your-api>.onrender.com/health` returns `{"ok":true}`.

Note: Render's free plan sleeps after inactivity, so the first request can take ~30 seconds. Use the Starter plan for production.

## 3. Web app on Vercel

1. Vercel → **Add New Project** → import the repo → set **Root Directory** to `web`.
2. Environment variables (see `web/.env.example`):

| Variable | Example |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://abcd.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key |
| `NEXT_PUBLIC_API_URL` | `https://careers-portal-api.onrender.com` |
| `NEXT_PUBLIC_COMPANY_EMAIL_DOMAIN` | `yourcompany.com` |
| `NEXT_PUBLIC_COMPANY_NAME` | `Techforcz` |
| `NEXT_PUBLIC_LOGO_URL` | `https://www.techforcz.com/services-brand-badge-nav.webp` or `/logo.webp` |

3. Deploy, then add your custom domain (e.g. `careers.yourcompany.com`) and put it in Supabase redirect URLs and the API's `CORS_ORIGINS`.

On Render instead: create a Web Service with root `web`, build `npm ci && npm run build`, start `npm start`, same variables.

## Run locally

Needs Node 20.12 or newer. Run the API and the web app in two terminals.

```bash
# API  (Windows: use "copy" instead of "cp")
cd api
cp .env.example .env             # then fill in your Supabase values
npm install
npm run dev                      # http://localhost:4000/health should return {"ok":true}

# Web
cd web
cp .env.example .env.local       # then fill in your Supabase values
npm install
npm run dev                      # http://localhost:3000
```

The API reads `api/.env` automatically. The web app reads `web/.env.local` (restart `npm run dev` after editing it).

First time: sign in at `/admin/login` with an email listed in `ADMIN_EMAILS`, add departments in Settings, then post a job with status **Open** and visibility **Public**. It shows up on `/` within a minute.

## Branding

The Techforcz logo comes from `NEXT_PUBLIC_LOGO_URL` (rendered by `web/src/components/Logo.tsx`). To self-host it, save the file as `web/public/logo.webp` and set the variable to `/logo.webp`.

All brand colors are CSS variables at the top of `web/src/app/globals.css` (`--brand`, `--brand-dark`, `--brand-soft`, `--ink`, ...). The font is set in `web/src/app/layout.tsx`.

## API reference

Public (`/api`): `GET /jobs`, `GET /jobs/:slug`, `GET /departments`
Candidate, Google sign-in required: `GET /me`, `GET /me/applications`, `POST /applications` (multipart with `resume`)
Staff (`/api/admin`, company email required): `me`, `dashboard`, `stages`, `departments`, `users`, `jobs`, `applications`, `applications/:id/{resume,stage,notes,feedback,interviews}`, `interviews`

## Next ideas

- Internal job board for staff (jobs with visibility "internal" are already supported in the data model)
- Referrals, CSV export, calendar invites for interviews, email templates per stage
