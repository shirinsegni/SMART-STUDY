# SMART STUDY MEDIA

One course, every format, for every student.
Import a video, audio, PDF, image or text and get:

- the **text with timestamps** (click a passage to jump to that minute / page),
- a **study sheet** (key points linked to their source),
- a **voice** that reads the sheet (French, English, Arabic),
- a **quiz** with corrections that point back to the course,
- an **offline "light pack"** (one small HTML file) for slow internet.

Interface in **French, English and Arabic** (right-to-left), light/dark theme, text size.

## What is new in v2

| | v1 (single HTML file) | v2 (this project) |
|---|---|---|
| Storage | browser only (IndexedDB) | **MongoDB** (courses) + **GridFS** (your uploaded files) |
| Accounts | none | register / login, one library per user, works on every device |
| Video/audio/PDF | loaded fully in memory | **streamed from the server with HTTP Range** (seek instantly, big files OK) |
| AI | only inside Claude | **Claude on the server** (key never reaches the browser) + image OCR; falls back to a much better built-in generator |
| Built-in generator | random blanks, silly wrong answers | blanks real key terms (acronyms, names, nouns); wrong answers match gender, number and kind; covers every part of the course |
| Security | n/a | bcrypt passwords, httpOnly cookie sessions, rate limits, CSP, origin check, strict validation |

## Requirements

- **Node.js 18 or newer**
- **MongoDB** (pick one):
  - Docker: `docker compose up -d` (uses the included `docker-compose.yml`)
  - Local install: https://www.mongodb.com/docs/manual/installation/
  - Free cloud: MongoDB Atlas, then put its connection string in `MONGODB_URI`

## Run it

```bash
npm install
cp .env.example .env        # on Windows: copy .env.example .env
# edit .env: set JWT_SECRET (and optionally ANTHROPIC_API_KEY)
npm start
```

Open **http://localhost:3000**, create an account, then click
"Try a sample course" to see everything working.

Generate a JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Use Claude for better sheets and quizzes (optional)

Put your key in `.env`:

```
ANTHROPIC_API_KEY=sk-ant-...
```

Restart. The "Create sheets and quizzes with Claude" switch in the profile page is
then enabled, and image / scanned-PDF text is read with OCR. If the model name is ever
rejected, set `ANTHROPIC_MODEL` to a model available on your account.
Without a key the app uses the built-in generator.

## Project layout

```
server.js            Express API + MongoDB (Mongoose) + GridFS + Claude proxy
public/index.html    page shell
public/style.css     styles
public/app.js        the whole front-end (views, quiz, text-to-speech, offline pack)
.env.example         configuration template
docker-compose.yml   local MongoDB
```

## API (all under /api, cookie session)

| Method | Path | Purpose |
|---|---|---|
| POST | /auth/register, /auth/login, /auth/logout | accounts |
| GET | /me | current user + whether Claude is configured |
| PUT | /me/settings | language, theme, text size, voice speed |
| GET | /library | all subjects and courses of the user |
| PUT | /subjects/:id | create/update a subject |
| PUT | /courses/:id | create/update a course (text, sheet, quiz) |
| PUT | /courses/:id/results | save quiz results |
| PUT / GET | /courses/:id/file | upload (raw body) / stream (Range) the original file |
| DELETE | /courses/:id, /data | delete one course / everything of the user |
| POST | /ai/study, /ai/ocr | Claude: sheet + quiz, image text |

## Deploying

- Use HTTPS and set `COOKIE_SECURE=true`.
- Behind a proxy set `TRUST_PROXY=1`.
- Use a strong, private `JWT_SECRET` and a MongoDB user with a password
  (never expose port 27017 to the internet).
- Back up the `smart_study_media` database (courses **and** the `files.*` collections).

## Troubleshooting

- **"Cannot connect to MongoDB"**: start MongoDB (`docker compose up -d`) or fix `MONGODB_URI`.
- **Everybody logged out after each restart**: set a real `JWT_SECRET` in `.env`.
- **PDF page images do not show**: the PDF viewer loads pdf.js from cdnjs.cloudflare.com, so it needs internet once.
- **Upload fails for a huge file**: raise `MAX_UPLOAD_MB` (and any proxy limit such as nginx `client_max_body_size`).
