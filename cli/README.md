# commit-tui

Developer-first habit tracker CLI and full-screen terminal UI for Commit.

## Install

```bash
npm install -g commit-tui
```

Or run locally from this repo:

```bash
cd cli && npm link
```

## Quick Start

Launch the interactive TUI:

```bash
commit
```

Point the CLI to a custom backend URL (defaults to `https://hobby-track.vercel.app`):

```bash
commit config --api https://your-api.example.com
```

Authenticate with email/password or a token from your web Profile page (for Google OAuth users):

```bash
commit login
commit login --token <your-cli-token>
```

## Commands

- `commit` — Launch full-screen interactive TUI
- `commit ls` — List habits and print contribution graph
- `commit add "Read 20 pages" -c Mind` — Create a habit
- `commit check 1 -n "Finished chapter 3"` — Commit a habit
- `commit undo 1` — Undo today's commit
- `commit timer 1 -m 25` — Start an interactive ASCII focus timer
- `commit wrapped` — View Monthly Wrapped stats
- `commit whoami` / `commit logout` — Manage session
