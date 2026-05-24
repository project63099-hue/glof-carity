# Production Architecture & Database Setup Blueprint
## Vercel + Supabase Migration for Golf Charity Subscription Platform

This guide details how to transition our full-stack Express + React application from the pre-seeded local JSON database to a persistent, server-safe, real-time relational database in **Supabase** (Postgres), and host the service live on a professional-tier **Vercel** pipeline without losing any interactive capability or security features.

---

## 🗺️ System Architecture

```text
[ React Client (Vite) ] --------> [ Express Server (Node.js) ] -------> [ Supabase Postgres Database ]
   (Runs in Browser)            (Bypasses CORS / Serverless)                 (Tables & Relational Keys)
                                      |
                                      +----> Serves build artifacts via Vercel Edge Networks
```

By retaining the full-stack architecture (`express` proxying the API routes), your **Secret Keys**, Postgres credentials, and admin logic remain completely protected from the client browser.

---

## Part 1: Supabase Database Schema

Open the SQL Editor on your clean, new **Supabase Project** dashboard, paste the following SQL commands, and click **Run**. This constructs your tables, registers numeric bounds, and links relationship foreign keys.

```sql
-- ==========================================
-- 1. SETUPPartner Charities & Organizations
-- ==========================================
CREATE TABLE charities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  image TEXT NOT NULL,
  featured BOOLEAN DEFAULT false,
  total_raised NUMERIC DEFAULT 0,
  upcoming_events JSONB DEFAULT '[]'::jsonb
);

-- ==========================================
-- 2. SETUP User & Roster Accounts
-- ==========================================
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT DEFAULT 'public' CHECK (role IN ('public', 'subscriber', 'admin')),
  subscription_status TEXT DEFAULT 'inactive' CHECK (subscription_status IN ('active', 'inactive')),
  subscription_plan_name TEXT DEFAULT NULL CHECK (subscription_plan_name IN ('monthly', 'yearly', NULL)),
  subscription_renewal_date DATE DEFAULT NULL,
  selected_charity_id TEXT REFERENCES charities(id) ON DELETE SET NULL,
  charity_percentage INTEGER DEFAULT 10 CHECK (charity_percentage >= 10),
  winnings_balance NUMERIC DEFAULT 0 CHECK (winnings_balance >= 0)
);

-- ==========================================
-- 3. SETUP Sports Scorecards (Rolling 5 Entries)
-- ==========================================
CREATE TABLE scores (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  value INTEGER NOT NULL CHECK (value BETWEEN 1 AND 45),
  date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- 4. SETUP Historical Draw Results
-- ==========================================
CREATE TABLE draws (
  id TEXT PRIMARY KEY,
  date DATE NOT NULL,
  draw_numbers INTEGER[] NOT NULL,
  drawn_by TEXT NOT NULL,
  logic_used TEXT NOT NULL CHECK (logic_used IN ('random', 'algorithmic')),
  prize_pool_total NUMERIC NOT NULL CHECK (prize_pool_total >= 0),
  jackpot_rollover NUMERIC NOT NULL CHECK (jackpot_rollover >= 0),
  tier5_winners JSONB DEFAULT '[]'::jsonb,
  tier4_winners JSONB DEFAULT '[]'::jsonb,
  tier3_winners JSONB DEFAULT '[]'::jsonb,
  published BOOLEAN DEFAULT true,
  simulation BOOLEAN DEFAULT false
);

-- ==========================================
-- 5. SETUP Winner Verification Payouts
-- ==========================================
CREATE TABLE payouts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  prize_tier INTEGER NOT NULL,
  amount NUMERIC NOT NULL CHECK (amount >= 0),
  proof_image TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
  request_date DATE NOT NULL,
  payout_date DATE DEFAULT NULL
);

-- ==========================================
-- 6. SETUP Dynamic Global System Metadata
-- ==========================================
CREATE TABLE system_metadata (
  key TEXT PRIMARY KEY,
  value NUMERIC NOT NULL
);

-- Insert starting non-zero indicators directly
INSERT INTO system_metadata (key, value) VALUES 
('current_jackpot_rollover', 1800),
('total_donation_only', 2450);
```

---

## 💎 Seed Initial Sports Data

To eliminate the "empty database problem" and give your production launch instant visual fidelity, run the following seed commands immediately after tables creation:

```sql
-- Populate 5 Diverse Partner Charities
INSERT INTO charities (id, name, description, image, featured, total_raised, upcoming_events) VALUES
('char_green_canopy', 'Green Canopy Foundation', 'Dedicated to restoring native woodlands, protecting micro-habitats, and establishing inner-city green belts with high-carbon absorbing plants.', 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&q=80&w=800', true, 18450, '[{"title": "Forest Planting Autumn Run", "date": "2026-09-12", "desc": "Participate in volunteer planting sessions."}, {"title": "Charity Dinner & Eco-Art Auction", "date": "2026-11-05", "desc": "Sustainable dining and art events."}]'::jsonb),
('char_save_swings', 'Beyond the Bounds (Youth Play)', 'Providing premium golf accessories, computer hardware, and professional tutoring to high-potential youth from under-served districts.', 'https://images.unsplash.com/photo-1544698310-74ea9d1c8258?auto=format&fit=crop&q=80&w=800', true, 24900, '[{"title": "Ambassador Open Mentoring Day", "date": "2026-06-18", "desc": "Youth golf sessions hosted by top pros."}]'::jsonb),
('char_girls_code', 'Empower Girls Code', 'Funding software developer courses, notebooks, and global developer communities for young girls entering technical careers.', 'https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&q=80&w=800', false, 12100, '[{"title": "AI Hackathon & Mentoring Sprint", "date": "2026-07-22", "desc": "An intensive coding marathon on real world cases."}]'::jsonb),
('char_ocean_recovery', 'Ocean Recovery Alliance', 'Removing ocean plastics through automated sweep vessels and establishing safe marine sanctuaries.', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=800', false, 9400, '[{"title": "Oceanic Cleanup Gala Night", "date": "2026-08-30", "desc": "Presentation on our marine recovery volumes."}]'::jsonb),
('char_mental_bonds', 'Beyond the Green (Mind Focus)', 'Establishing free public therapy clinics, suicide prevention lines, and nature-retreat programs.', 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=800', false, 15330, '[{"title": "Mindfulness Walk Day", "date": "2026-06-11", "desc": "Interactive seminar on meditative breathing exercises."}]'::jsonb);

-- Populate Core Test Credentials Accounts from your Checklist Requirements
INSERT INTO users (id, name, email, role, subscription_status, subscription_plan_name, subscription_renewal_date, selected_charity_id, charity_percentage, winnings_balance) VALUES
('usr_admin', 'Sarah Jenkins', 'admin@golfcharity.org', 'admin', 'active', 'yearly', '2027-04-15', 'char_save_swings', 15, 0),
('usr_sub', 'Alexander Mercer', 'subscriber@golfcharity.org', 'subscriber', 'active', 'yearly', '2027-03-20', 'char_green_canopy', 20, 450),
('usr_visitor', 'Elena Rostova', 'visitor@golfcharity.org', 'public', 'inactive', NULL, NULL, 'char_girls_code', 10, 0);

-- Populate Historic rolling Stableford scores
INSERT INTO scores (id, user_id, value, date) VALUES
('sc_1', 'usr_admin', 38, '2026-05-18'),
('sc_2', 'usr_admin', 42, '2026-05-12'),
('sc_3', 'usr_admin', 36, '2026-05-02'),
('sc_4', 'usr_admin', 39, '2026-04-25'),
('sc_5', 'usr_admin', 31, '2026-04-18'),
('sc_6', 'usr_sub', 35, '2026-05-20'),
('sc_7', 'usr_sub', 40, '2026-05-14'),
('sc_8', 'usr_sub', 38, '2026-05-05'),
('sc_9', 'usr_sub', 44, '2026-04-28'),
('sc_10', 'usr_sub', 37, '2026-04-20');

-- Populate Historic draw results
INSERT INTO draws (id, date, draw_numbers, drawn_by, logic_used, prize_pool_total, jackpot_rollover, tier5_winners, tier4_winners, tier3_winners, published, simulation) VALUES
('draw_1', '2026-04-30', ARRAY[31, 35, 38, 40, 44], 'System Auto', 'random', 4500, 1800, '[]'::jsonb, '[{"userId": "usr_sub", "name": "Alexander Mercer", "payout": 400}]'::jsonb, '[{"userId": "usr_admin", "name": "Sarah Jenkins", "payout": 250}]'::jsonb, true, false);

-- Populate Active pending payout
INSERT INTO payouts (id, user_id, user_name, prize_tier, amount, proof_image, status, request_date) VALUES
('pay_1', 'usr_sub', 'Alexander Mercer', 4, 400, 'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?auto=format&fit=crop&q=80&w=400', 'pending', '2026-05-01');
```

---

## Part 2: Connect Supabase in Node.js

### 1. Save Environment Variables
In your local project folder, open your `.env` (or setup these inside **Vercel Settings > Environment Variables**):

```env
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR... (Must use service role key to bypass RLS policies on scores/subscriptions)
```

### 2. Install Client Module
Install the official Client SDK wrapper in your app hierarchy directory:
```bash
npm install @supabase/supabase-js
```

---

## Part 3: Vercel Serverless Configuration (`vercel.json`)

To make sure Vercel routes `/api/*` requests to your Node Express handler dynamically, while providing immediate caching for your Vite CSS/JS statically, place the following configuration file in your root folder:

Create `vercel.json`:
```json
{
  "version": 2,
  "builds": [
    {
      "src": "dist/server.cjs",
      "use": "@vercel/node"
    },
    {
      "src": "dist/**/*",
      "use": "@vercel/static"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "dist/server.cjs"
    },
    {
      "src": "/(.*)",
      "dest": "dist/$1"
    }
  ]
}
```

---

## Part 4: Step-by-Step Vercel Deployment Tutorial

### Phase 1: Sign up and Link Repositories
1. Create a free account on [Vercel](https://vercel.com) using your preferred Git Provider (GitHub, GitLab, Bitbucket).
2. Create an organization or project, and click **Import Project**.
3. Point Vercel to the GitHub directory containing this application.

### Phase 2: Configure Settings
1. **Framework Preset**: Pick `Vite` or `Other`.
2. **Build and Install Commands**:
   * Build Command: `npm run build`
   * Output Directory: `dist`
3. **Environment Variables**: Add your values for:
   * `SUPABASE_URL`
   * `SUPABASE_ANON_KEY`
   * `SUPABASE_SERVICE_ROLE_KEY`
4. Click **Deploy**. Vercel launches a globally accessible live website URL for you!

---

## Part 5: Complete Verification Checklists

When your production server is connected to the live Supabase database, verify the following core parameters:

* [ ] **Sign-up & Login**: Fill the Register screen. Check that a new record is added to the `users` table on Supabase instantly.
* [ ] **Rolling Scores**: Add multiple score inputs. Check that only the 5 latest remain in the DB and user profile dashboard.
* [ ] **Subscriber Calculations**: Alter volunteer percentage allocations (e.g., from 15% to 35%). Check that payouts are correctly updated after a draw completes.
* [ ] **Admin Sweeps Control**: Select algorithmic logic on the admin panel. Simulate and publish the lottery. Ensure prize pools are calculated and distributed correctly across user winnings balances.
* [ ] **Proof of Payout Upload**: Submit a jackpot payout claim. Verify that admin checks approve the winnings, shifting status to `paid` instantly.
