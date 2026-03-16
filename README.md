# CodeReviewAI

An AI-powered code review assistant that analyzes code for **readability**, **structure**, and **maintainability** before human review. Powered by GPT-4o.

## Features

- **Readability** — naming conventions, clarity, documentation
- **Structure** — function decomposition, separation of concerns, module design
- **Maintainability** — complexity, duplication, SOLID principles
- Per-category scores (0–10) with color-coded visualization
- Actionable issues with line references and concrete suggestions
- Highlights code strengths alongside problems

## Setup

### 1. Install backend dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env and add your OpenAI API key
```

### 3. Install frontend dependencies
```bash
cd frontend && npm install
```

## Running

Open two terminals:

**Backend** (port 3001):
```bash
npm run dev
```

**Frontend** (port 5173):
```bash
cd frontend && npm run dev
```

Then open [http://localhost:5173](http://localhost:5173).

## Project Structure

```
├── src/
│   ├── server.ts        # Express API server
│   ├── reviewAgent.ts   # OpenAI review logic
│   └── types.ts         # Shared TypeScript types
├── frontend/
│   └── src/
│       ├── App.tsx      # React UI
│       └── App.css      # Styles
├── .env.example
└── tsconfig.json
```

## API

### `POST /api/review`

**Request body:**
```json
{
  "code": "function foo() { ... }",
  "language": "JavaScript",
  "filename": "utils.js"
}
```

**Response:**
```json
{
  "overallScore": 7.2,
  "summary": "...",
  "readability": { "score": 7.5, "summary": "...", "issues": [...] },
  "structure":    { "score": 7.0, "summary": "...", "issues": [...] },
  "maintainability": { "score": 7.0, "summary": "...", "issues": [...] },
  "positives": ["..."],
  "reviewedAt": "2026-03-17T..."
}
```
