# Commit

A developer-first habit tracker synced across a terminal TUI (`commit-tui`), a React web app, and an Express/MongoDB backend.

## Architecture

- [`backend/`](./backend) — Express 5 + MongoDB REST API (`/api/v1`) with JWT auth, CLI token issuance/revocation, AES-256-GCM encrypted habit titles, rate limiting, and monthly wrapped aggregation.
- [`frontend/`](./frontend) — React 19 + Vite + Tailwind CSS v4 web dashboard with a Linear-style cobalt contribution graph, focus timer, command palette (`⌘K`), and Monthly Wrapped.
- [`cli/`](./cli) — Global npm package (`commit-tui`) exposing the `commit` command with a full-screen TUI (habits, contribution matrix, focus timer, wrapped) and scriptable CLI subcommands.

## Getting Started

### 1. Backend

```bash
cd backend
npm install
```

Configure `backend/.env`:

```env
PORT=8000
MONGODB_URI=your_mongodb_connection_string
CORS_ORIGIN=http://localhost:5173
JWT_SECRET=your_jwt_secret
HABIT_ENCRYPTION_KEY=your_encryption_key
GOOGLE_CLIENT_ID=your_google_client_id
```

Start the API:

```bash
npm run dev
```

### 2. Web Frontend

```bash
cd frontend
npm install
```

Configure `frontend/.env`:

```env
VITE_API_URL=http://127.0.0.1:8000
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

Start the dev server:

```bash
npm run dev
```

### 3. Terminal CLI & TUI

Link locally or install globally:

```bash
cd cli
npm link
```

Run the interactive TUI:

```bash
commit
```

Point to a deployed API or authenticate via CLI token (from Web App → Profile → Terminal CLI Access):

```bash
commit config --api https://your-api.example.com
commit login --token <your-cli-token>
```

Direct CLI commands:

```bash
commit ls
commit add "Write 100 lines of code" --category Engineering
commit check 1 -n "Shipped auth hardening"
commit timer 1 -m 25
commit wrapped
```

## License

[MIT](./LICENSE)
