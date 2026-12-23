# TNPSC வெற்றி (TNPSC Vetri)

**உங்கள் அரசு வேலை கனவை நனவாக்குவோம்!**

A free, bilingual (Tamil primary + English toggle), responsive full-stack TNPSC preparation platform built with **React + TypeScript + Vite + Tailwind CSS + Supabase + Recharts**, ready for deployment on **Vercel**.

---

## Honesty & Official Data Policy

- All syllabus content, study materials, daily quizzes, and mock tests are **100% free** — no payment gateway, no subscription wall.
- This project contains **no fake statistics, no fake leaderboard rows, no fabricated current affairs, and no fabricated official TNPSC notifications**.
- High-level TNPSC exam category structures (`Group 1`, `Group 2`, `Group 2A`, `Group 4`) and unit headings are provided in `supabase/seed.sql` and marked `is_verified = false` until an administrator cross-checks them against the latest official notification PDF on **[tnpsc.gov.in](https://www.tnpsc.gov.in)**.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router
- **Backend / Database / Auth / Storage:** Supabase (PostgreSQL + RLS + Supabase Auth + Storage)
- **Icons:** Lucide React
- **Charts:** Recharts
- **Typography:** Noto Sans Tamil + Inter (Google Fonts)
- **Hosting:** Vercel (`vercel.json` included)

---

## Features Implemented

1. **Bilingual UI (தமிழ் / English):** Switch anytime from the top navigation bar; persisted to `localStorage` and user profile.
2. **Exam Categories:** Dedicated pages for Group 1, Group 2, Group 2A, and Group 4 (`/exams/:slug`) with overview, eligibility, exam pattern, subjects, syllabus units, materials, PYQs, mock tests, and quizzes.
3. **Free Syllabus Module (`/syllabus`):** Group-wise, subject-wise, and topic-wise syllabus with completion checkboxes, live progress bar, bookmarking, and Tamil-safe Print/PDF export.
4. **Study Materials (`/materials`):** All 10 requested subjects with chapters, detailed notes, important & practice questions, PDF download/print, and bookmarking.
5. **Daily Quiz (`/daily-quiz`):** Daily, topic-wise, and current affairs quizzes with countdown timer, instant validation, explanations, quiz history, and **real-only** daily leaderboard via `get_daily_leaderboard()` RPC.
6. **Mock Test Engine (`/mock-tests`):** Full-length, subject-wise, and PYQ mock tests with exam timer, question navigation palette, mark-for-review, submit confirmation modal, configurable positive/negative marking, and detailed result analysis.
7. **Current Affairs (`/current-affairs`):** 8 categories, daily & monthly filtering, required source references (`source_name` + `source_url`), bilingual content, bookmarking, and PDF download.
8. **Student Dashboard (`/dashboard`):** Profile editor, target TNPSC group, syllabus completion %, quiz/mock counts, average score, recent results, daily study streak, bookmarks, and recommended next topics.
9. **Performance Analysis (`/performance`):** Recharts bar & line charts showing subject-wise accuracy, weekly/monthly trends, strong/weak subjects, improvement suggestions, and histories computed strictly from real saved attempts.
10. **Authentication (`/auth`, `/reset-password`):** Email/password registration, login, logout, forgot password, and password update via Supabase Auth.
11. **Protected Admin CMS (`/admin`):** Role-gated via `public.admin_roles` + RLS. Manage exam categories & verification badges, syllabus & topics, study materials + PDF upload to Supabase Storage, quizzes & questions, mock tests & questions, current affairs publishing workflow, users table, and aggregate stats.

---

## Local Development Setup

### 1. Install Dependencies
```bash
npm install
```
*(On Windows PowerShell where `npm.ps1` is blocked, use `npm.cmd install`.)*

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your **public** Supabase keys:
```bash
cp .env.example .env
```
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```
> **Security Note:** Never expose `SUPABASE_SERVICE_ROLE_KEY` or any database password in frontend code or `VITE_*` variables.

### 3. Run the App Locally
```bash
npm run dev
```

---

## Supabase Setup Instructions

1. Create a free project at [supabase.com](https://supabase.com/dashboard).
2. Open **SQL Editor** in your Supabase project.
3. Paste and run the entire [`supabase/schema.sql`](./supabase/schema.sql).
   - Creates all **15 tables**: `profiles`, `exam_categories`, `syllabus`, `syllabus_topics`, `study_materials`, `quizzes`, `quiz_questions`, `quiz_attempts`, `mock_tests`, `mock_test_questions`, `mock_test_attempts`, `current_affairs`, `bookmarks`, `user_progress`, `admin_roles`.
   - Configures foreign keys, indexes, `updated_at` triggers, study streak triggers, public-safe `get_daily_leaderboard()` RPC, admin-only `get_admin_stats()` RPC, **Row Level Security (RLS)** on every table, and the `tnpsc-pdfs` Storage bucket.
4. Paste and run [`supabase/seed.sql`](./supabase/seed.sql) to insert the baseline Group 1/2/2A/4 exam category structures and official unit headings (marked `is_verified = false`).
5. Under **Authentication -> URL Configuration**, add your local (`http://localhost:5173`) and deployed Vercel URLs to **Redirect URLs**.
6. **Grant your first Admin account** (run in SQL Editor after registering your own account through `/auth`):
   ```sql
   insert into public.admin_roles (user_id, role)
   select id, 'super_admin'
   from auth.users
   where email = 'your-admin-email@example.com'
   on conflict (user_id) do update set role = 'super_admin';
   ```
7. Copy your **Project URL** and **Anon (public) Key** from **Project Settings -> API** into `.env` (and later into Vercel Environment Variables).

---

## Deployment (GitHub + Vercel)

1. Push this repository to GitHub (`.env` is gitignored — never commit secrets).
2. Import the GitHub repository into [vercel.com](https://vercel.com).
3. Framework preset: **Vite** (`npm run build`, output directory `dist`).
4. Add Environment Variables in Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy! `vercel.json` is already configured with SPA rewrites and security headers.

---

## Project Structure

```
src/
  components/layout/   # Navbar, Footer, SupabaseNotice
  components/ui/       # States (Loading/Error/Empty/VerifiedBadge/PageHeader), Modal
  constants/           # 10 subjects, 8 CA categories, TN districts, baseline exam structure
  contexts/            # LanguageContext (Tamil/English), AuthContext (Supabase Auth)
  i18n/                # Bilingual translation strings
  lib/                 # supabase.ts client, pdf.ts helper
  pages/               # Home, ExamDetail, Syllabus, Materials, DailyQuiz, MockTest,
                       # CurrentAffairs, Performance, Dashboard, Auth, ResetPassword, Admin, 404
  services/            # api.ts — Supabase CRUD, Storage upload, RPCs
  types/               # database.ts TypeScript interfaces
supabase/
  schema.sql           # Complete 15-table PostgreSQL schema + RLS + RPCs + Storage
  seed.sql             # Baseline TNPSC Group 1/2/2A/4 structure (unverified until checked)
```

---

## Build & Verify

```bash
npm run build
npm run lint
```

Note: When Supabase credentials (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`) are not yet configured, the app displays an honest setup banner and renders baseline exam structures and empty states cleanly without fabricating data.
