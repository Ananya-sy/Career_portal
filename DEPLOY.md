# Put the careers portal online (step by step, Windows)

You will end up with a link like `https://techforcz-careers.vercel.app` that you can send to anyone.

The order matters, so follow these steps from top to bottom:

1. **GitHub** holds the code.
2. **Render** runs the API (the backend).
3. **Vercel** runs the website (the frontend).
4. **Supabase** and **Google** get told about the new website address.

It takes about 30–45 minutes the first time. Everything here is free.

---

## Before you start: get a fresh secret key

The Supabase **service role / secret key** is like a master password for your database. If it was ever pasted in a chat, an email or a screenshot, make a new one before going live:

1. Go to supabase.com and open your project.
2. Open **Project Settings → API Keys**.
3. Create a new **secret** key (or roll the service_role key), then disable or delete the old one.
4. Copy the new key and put it in `api\.env` on your computer. You will also paste it into Render in step 2.

Never put this key in the website (`web`) or in GitHub. Only the API on Render gets it.

---

## Step 0: run the 3 database scripts (if you haven't yet)

In Supabase, open **SQL Editor → New query**. Paste in the full contents of each file below, then click **Run**. Do them one at a time, in this order:

1. `supabase\migrations\0001_init.sql` (skip it if you already ran it)
2. `supabase\migrations\0002_profiles.sql` (skip it if you already ran it)
3. `supabase\migrations\0003_job_ids_referrals.sql` (new: this adds the Job IDs and referrals)

It's safe to run file 3 twice.

---

## Step 1: put the code on GitHub

1. Go to github.com/Techforcz and click **New repository**. Name it `careers-portal` and choose **Private**. Leave the "Add README" box unchecked. Click **Create repository**.
2. Install **GitHub Desktop** (desktop.github.com) and sign in.
3. In GitHub Desktop, choose **File → Add local repository**.
   - Pick your `careers-portal` folder (the one that has `api`, `web` and `supabase` inside).
   - If it says "this is not a git repository", click **create a repository** there.
4. Before you commit, look at the list of files on the left. You must **not** see `api\.env` or `web\.env.local` there. They are hidden on purpose because they contain your keys. If you do see them, stop and ask me.
5. Type a summary like `First version`, click **Commit to main**, and then click **Publish repository**. Choose the Techforcz organization and keep it **private**.

---

## Step 2: put the API on Render

1. Go to render.com and sign in with GitHub. When it asks, allow access to the `careers-portal` repo.
2. Click **New → Blueprint** and pick the `careers-portal` repo. Render reads the `render.yaml` file and suggests a service called **careers-portal-api**.
3. It asks you to fill in values. Use these:

| Name | What to put |
| --- | --- |
| `SUPABASE_URL` | your Supabase Project URL, e.g. `https://abcd.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | the **new** secret key from "Before you start" |
| `ALLOWED_EMAIL_DOMAIN` | `techforcz.com` |
| `ADMIN_EMAILS` | your work email, plus your MD's if they should see the hiring workspace (separate them with commas) |
| `CORS_ORIGINS` | `http://localhost:3000` for now (you'll update it in step 4) |
| `WEB_URL` | `http://localhost:3000` for now (you'll update it in step 4) |
| `RESEND_API_KEY` | leave empty |
| `MAIL_FROM` | `Techforcz Careers <careers@techforcz.com>` |

4. Click **Apply** and wait until the status says **Live**. This takes about 3–5 minutes.
5. Copy the address at the top of the page, e.g. `https://careers-portal-api.onrender.com`.
6. Open that address with `/health` added at the end, e.g. `https://careers-portal-api.onrender.com/health`. It should show `{"ok":true}`.

**Free plan note:** Render's free plan goes to sleep after about 15 minutes with no visitors. The first visit after that takes 30–60 seconds while it wakes up, and then it's fast. Before you send the link to your MD, open it yourself once so it's already awake. For real use later, switch the service to the **Starter** plan in Render's settings.

---

## Step 3: put the website on Vercel

1. Go to vercel.com and sign in with GitHub.
2. Click **Add New → Project** and **Import** the `careers-portal` repo.
3. Next to **Root Directory**, click **Edit** and choose `web`.
4. Open **Environment Variables** and add each one:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | your Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the Supabase **anon / publishable** key (not the secret one) |
| `NEXT_PUBLIC_API_URL` | your Render address from step 2, with no `/` at the end |
| `NEXT_PUBLIC_COMPANY_EMAIL_DOMAIN` | `techforcz.com` |
| `NEXT_PUBLIC_COMPANY_NAME` | `Techforcz` |
| `NEXT_PUBLIC_LOGO_URL` | `https://www.techforcz.com/services-brand-badge-nav.webp` |

5. Click **Deploy** and wait about 2–3 minutes.
6. Copy your website address, e.g. `https://careers-portal-xyz.vercel.app`. This is the link for your MD. Under **Settings → Domains** you can change it to something nicer, like `techforcz-careers.vercel.app`, or later to `careers.techforcz.com`.

If you change a Vercel variable later, open **Deployments**, click **⋯** on the latest one, then click **Redeploy**. Otherwise the change doesn't apply.

---

## Step 4: connect everything to the new website address

Replace `https://YOUR-SITE.vercel.app` below with your real Vercel address.

**Render** (open the careers-portal-api service, then **Environment**):
- Set `CORS_ORIGINS` to `https://YOUR-SITE.vercel.app,http://localhost:3000`.
- Set `WEB_URL` to `https://YOUR-SITE.vercel.app`.
- Click **Save Changes**. Render restarts the API by itself.

**Supabase** (open **Authentication → URL Configuration**):
- Set **Site URL** to `https://YOUR-SITE.vercel.app`.
- Under **Redirect URLs**, add these (keep the localhost one too):
  - `https://YOUR-SITE.vercel.app/auth/callback`
  - `https://YOUR-SITE.vercel.app/**`
- Click **Save**.

**Google sign-in** (at console.cloud.google.com, open **APIs & Services → Credentials** and click your OAuth client):
- Under **Authorized JavaScript origins**, add `https://YOUR-SITE.vercel.app`.
- Under **Authorized redirect URIs**, keep the Supabase one, `https://<project>.supabase.co/auth/v1/callback`. You don't need a new one.
- Click **Save**.
- Then open **OAuth consent screen** (also called **Audience**) and look at the **User type**:
  - **Internal**: only @techforcz.com Google accounts can use Google sign-in. That's fine for your MD's demo. Outside candidates can still sign up with the email code.
  - **Testing** (External): only the people you add as **test users** can sign in. Add your MD, or click **Publish app**.
  - To let outside candidates use Google too, the consent screen must be **External** and published. Your current one is in a company project where it may be locked to Internal, so you may need a new Google Cloud project for it later.

---

## Final check before sending the link

Open the Vercel link in a private (incognito) window and check each item:

- [ ] The home page loads, with the logo, the moving hero, "Hear it from the team" and Open roles.
- [ ] `https://<your-api>.onrender.com/health` shows `{"ok":true}`.
- [ ] **Sign in → Continue with Google** works and brings you back to the site, not to localhost.
- [ ] **Sign up with email**: the email shows a 6-digit code, and typing it signs you in.
- [ ] Your avatar menu opens **Profile**, and the profile page loads.
- [ ] Signing in with your @techforcz.com email shows **Hiring workspace**.
- [ ] Post a test job (Status **Open**, Visibility **Public**). It appears on the home page with a Job ID like `TFZ-1001`, and searching `TFZ-1001` finds it.
- [ ] On a job page, signed in with @techforcz.com, you see **Refer a candidate**.
- [ ] Apply to the test job from a non-company account. The application shows up in the hiring workspace pipeline.

If all of these work, send the link to your MD. 🎉

### If something goes wrong

| What you see | Fix |
| --- | --- |
| "Can't reach the server right now" | Check that the API is awake (open `/health` and wait a minute). Then check that `NEXT_PUBLIC_API_URL` on Vercel is correct and that `CORS_ORIGINS` on Render has your exact Vercel address with no `/` at the end. |
| Google sign-in sends you to localhost | Fix the Supabase **Site URL** and **Redirect URLs** from step 4. |
| "Access blocked" from Google | The consent screen is Internal or in Testing mode. See the Google part of step 4. |
| The email has a link instead of a code | Update the Supabase email templates (README step 6). |
| A change you made doesn't show | Vercel: redeploy. Render: **Manual Deploy → Deploy latest commit**. |

### Updating the live site later

Make your change on your computer, then in GitHub Desktop click **Commit** and then **Push origin**. Vercel and Render notice the push and update the live site by themselves in a few minutes.
