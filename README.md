# Insight Observer

React + Vite web app with an Express backend that helps you observe how a viewer reacts to a YouTube video.

**Stack:** React, Vite, Express, OpenAI (`gpt-5.6-luna`), `react-youtube`, webcam capture.

The OpenAI API key stays on the server only. Never use `VITE_OPENAI_API_KEY`.

## Features

1. Paste a YouTube URL and load:
   - Title
   - Duration (seconds + readable format)
   - Description
   - Transcript (when captions exist)
2. Embedded YouTube player
3. Webcam reaction capture (max **20** images) while watching
4. Visual evaluation via OpenAI (automatic when the video ends)
5. AI interview chatbot (one question at a time, remembers answers)
6. Final sentiment report after **End Chat**

## Prerequisites

- Node.js 18+
- An OpenAI API key with access to `gpt-5.6-luna`
- A modern browser with webcam support (Chrome/Edge/Firefox recommended)
- HTTPS or `localhost` for webcam permissions

## Setup

```bash
npm install
cp .env.example .env
```

Edit `.env`:

```env
OPENAI_API_KEY=your_openai_api_key_here
PORT=3001
```

## Run

```bash
npm run dev
```

This starts:

- Vite frontend: [http://localhost:5173](http://localhost:5173)
- Express API: [http://localhost:3001](http://localhost:3001)

Frontend calls to `/api/*` are proxied to the Express server.

### Other scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Client + server together |
| `npm run dev:client` | Vite only |
| `npm run dev:server` | Express + nodemon only |
| `npm run build` | Production frontend build |
| `npm start` | Run Express server |

## How to use

1. Open the app in your browser.
2. Paste a public YouTube URL and click **Load Video**.
3. Review title, duration, description, and transcript.
4. Click **Start Observation** and allow webcam access.
5. Play the YouTube video. The app captures reaction frames (up to 20).
6. When the video ends, images are sent to OpenAI for visual analysis.
7. Click **Start Interview** and answer the chatbot (one question at a time).
8. Click **End Chat** to generate the final sentiment report.

## Project structure

```text
├── package.json
├── vite.config.js
├── .env.example
├── README.md
├── server/
│   ├── index.js
│   ├── routes/
│   │   ├── youtube.js
│   │   └── ai.js
│   ├── services/
│   │   ├── youtube.js
│   │   ├── openai.js
│   │   └── analysis.js
│   └── utils/
│       └── youtubeUrl.js
└── src/
    ├── App.jsx
    ├── components/
    ├── hooks/
    ├── services/
    └── utils/
```

## API endpoints

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/youtube/metadata` | Fetch title, duration, description, transcript |
| `POST` | `/api/ai/analyze` | Visual reaction analysis |
| `POST` | `/api/ai/interview` | Interview chatbot turn |
| `POST` | `/api/ai/report` | Final sentiment report |

All AI routes use model: `gpt-5.6-luna`.

## Error handling

- Invalid YouTube URLs
- Missing / unavailable transcripts (app continues with a clear notice)
- Webcam permission denied
- OpenAI failures (missing key, auth, rate limits, model errors)

## Security notes

- Keep `OPENAI_API_KEY` in `.env` only
- `.env` is gitignored
- Do not commit real API keys
- Do not expose the key through any `VITE_*` variable

## AI grading artifacts

After a full test run, the server writes these files to `ai_grading/` (text/JSON only):

| File | Contents |
|------|----------|
| `final_prompt.txt` | Exact Final Synthesis prompt (YouTube metadata + visual evaluation + chat history) |
| `visual_evaluation.txt` | Visual evaluation text from that test run |
| `video_metadata.json` | `title`, `duration_seconds`, `description`, `transcript` |
| `final_report.txt` | Final report text as displayed after End Chat |

Rules for submission:
- Do **not** commit webcam images or large media files
- Do **not** commit `node_modules/` or secrets (`.env`)
- Keep `ai_grading/` text/JSON only
- Do **not** submit a Streamlit `app.py` zip

These files are overwritten each time you load a video / analyze reactions / end chat.