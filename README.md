# NISQ Vanguard — Defence Technologies

Official web platform for **NISQ Vanguard** (`https://nisqvanguard.in/`), integrating **NISQ Vanguard Academy** (AI & Emerging Technologies and Cybersecurity & Defence Technologies), **IVVAB LABS**, and **IVVAB AI**.

## Tech Stack

- **Frontend**: React 19, Vite 8, TypeScript, Tailwind CSS v4, TanStack Router / TanStack Start
- **Backend & Database**: Supabase (`cbyoozhtubavksiolgxz` — PostgreSQL, Auth, RLS, Storage, RPC, Edge Functions), Nitro Serverless (`vercel` preset)
- **Credentials**: Server-side A4 landscape PDF generation (`pdf-lib` + `qrcode`), SHA-256 integrity hashing, private Supabase Storage, and privacy-preserving public verification

## Architecture

See detailed technical documentation in [`docs/`](./docs):
- [Architecture Overview](./docs/architecture/OVERVIEW.md) — `src/frontend`, `src/backend`, and `src/shared` boundaries
- [Database Schema & Security](./docs/database/SCHEMA.md) — Tables, column-level grants, RLS policies, and RPCs
- [API & Server Functions](./docs/api/ENDPOINTS.md) — Request/response contracts and Edge Functions
- [Deployment Guide](./docs/deployment/DEPLOYMENT.md) — Environment variables, Supabase migrations, and Vercel deployment

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment**:
   Copy `.env.example` to `.env` and populate `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY`.
3. **Start development server**:
   ```bash
   npm run dev
   ```

## Verification & Testing

```bash
# TypeScript & ESLint
npx tsc --noEmit
npm run lint -- --quiet

# Unit, Security/RLS, Static Lab & Live Course Integrity Audits
npm run test:unit
npm run test:security
npm run test:labs:static
npm run audit:courses

# Full End-to-End Playwright Production Journey (7 viewports + authenticated student flows)
npm run test:e2e:journey

# Production Build
npm run build
```
