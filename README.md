# GrievanceFlow — AI-Powered Civic Grievance Assistance, Routing & SLA Layer

**Team BINGO · AI for Bharat / Governance & Public Services**

GrievanceFlow is a non-replacement companion layer that operates alongside existing government grievance portals such as **CPGRAMS** and **Odisha's Jana Sunani**. It enables citizens to submit grievances via voice or text in regional Indian languages, translates and structures them into official English summaries with explicit consent, recommends the appropriate department, supports both **Mock Authorized Submission** and **Assisted Official Portal Hand-off**, and equips public officers with duplicate detection, SLA monitoring, escalation workflows, ward hotspot mapping, and immutable audit logs.

---

## Architecture Overview

- **Frontend (`/client`)**: React 19 + Vite + Tailwind CSS v4 + Lucide Icons
  - **Citizen Workspace**: Multilingual Voice (Web Speech API + sample simulator) & Text intake, interactive Odisha Geo Coordinate & Ward Picker (`CivicMap`), AI Draft Review, Duplicate Warning, Mock Authorized Bridge vs Assisted Portal Hand-off toggle, Explicit Consent gate, Tracking Timeline, Official Portal Ref linking, and Post-Resolution Feedback / Reopen.
  - **Officer Operations Workspace**: Filterable Grievance Queue & Triage, Duplicate Suggestions, Status & Department Re-routing, SLA Policies & Automated Reminder/Breach Sweep, Escalation Workflow, Interactive Hotspot Cluster Map & Category Volume Breakdown, and Audit Log.
- **Backend (`/server`)**: Node.js + Express.js REST API
  - **Auth & RBAC**: JWT authentication (`bcryptjs` password hashing) with `CITIZEN` and `OFFICER` role isolation.
  - **AI & Language Layer**: Pluggable LLM service (`server/src/services/aiService.js`) supporting OpenAI when configured, with a working deterministic multilingual fallback (Odia, Hindi, Bengali, Tamil, Telugu, Marathi, English). Pluggable STT service (`server/src/services/sttService.js`) supporting browser Web Speech API transcripts and regional voice sample fallback.
  - **Workflow Engines**: Duplicate similarity & Haversine geo-proximity detector (`duplicateService.js`), SLA policy evaluator & reminder sweep (`slaService.js`), and immutable audit logger (`auditService.js`).
- **Database (`/server/src/db`)**: PostgreSQL (`pg`)
  - Full relational schema in `server/src/db/schema.sql` (`users`, `departments`, `sla_policies`, `grievances`, `grievance_status_history`, `sla_reminders`, `grievance_feedback`, `audit_logs`).
  - Realistic Odisha pilot seed data (`server/src/db/seedData.js` & `server/src/db/seed.sql`).
  - Includes an automatic **`pg-mem` in-memory PostgreSQL mode** (`USE_INMEMORY_DB=true` or when `DATABASE_URL` is omitted) so the full SQL backend runs cleanly out of the box without requiring a local PostgreSQL server during demos.

---

## Quick Start (Local Demo — Zero DB Setup Required)

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Start Backend API (Terminal 1)
By default (when `DATABASE_URL` is not set or `USE_INMEMORY_DB=true`), the server automatically initializes the schema and seeds realistic demo data in `pg-mem`:
```bash
npm run dev:server
```
API runs at `http://localhost:4000` (health check: `GET http://localhost:4000/api/health`).

### 3. Start Frontend App (Terminal 2)
```bash
npm run dev:client
```
Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests to `http://localhost:4000`.

---

## Connecting to Real PostgreSQL

1. Create a PostgreSQL database (e.g., `createdb grievanceflow`).
2. Copy `server/.env.example` to `server/.env` and set:
   ```env
   USE_INMEMORY_DB=false
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/grievanceflow
   ```
3. Initialize the schema and seed data:
   ```bash
   npm run db:init
   npm run db:seed
   ```
4. Start the server:
   ```bash
   npm run dev:server
   ```

---

## Demo Accounts (Password for all: `Demo@1234`)

| Role | Name | Email | District / Dept |
| :--- | :--- | :--- | :--- |
| **CITIZEN** | Subhashree Patra | `subhashree.patra@citizen.odisha.in` | Bhubaneswar (`or`) |
| **CITIZEN** | Rajesh Mohanty | `rajesh.mohanty@citizen.odisha.in` | Cuttack (`hi`) |
| **CITIZEN** | Ananya Behera | `ananya.behera@citizen.odisha.in` | Rourkela (`en`) |
| **OFFICER** | Prakash Narayan Das | `prakash.das@odisha.gov.in` | Bhubaneswar / `WATER_SUPPLY` |
| **OFFICER** | Meenakshi Sahu | `meenakshi.sahu@odisha.gov.in` | Cuttack / `PWD_ROADS` |

---

## Running Automated Tests & Production Build

```bash
# Run backend API integration tests (Auth, RBAC, AI intake, Portal Hand-off, SLA sweep, Audit logs)
npm run test:server

# Build production React bundle
npm run build:client
```

---

## Deployment Readiness

- **Backend + Managed PostgreSQL (Render)**: Blueprint included in [`render.yaml`](./render.yaml). Set `CORS_ORIGIN` to your Vercel frontend URL and configure `OPENAI_API_KEY` if you want live OpenAI translation instead of the built-in multilingual fallback.
- **Frontend (Vercel)**: Root directory `client`, build command `npm run build`, output directory `dist`, SPA routing configured in [`client/vercel.json`](./client/vercel.json). Set `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
