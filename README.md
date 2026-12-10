# SMART STUDY MEDIA

**Turn your course materials into organized and interactive study resources.**

SMART STUDY MEDIA is a web application designed to help students organize their courses and prepare for exams. It supports different learning materials and provides study sheets, quizzes, explanatory video scripts, and text-to-speech playback.

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [How It Works](#how-it-works)
- [Technologies](#technologies)
- [Requirements](#requirements)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Project Structure](#project-structure)
- [API Endpoints](#api-endpoints)
- [Security](#security)
- [Limitations](#limitations)
- [Future Improvements](#future-improvements)
- [Author](#author)
- [License](#license)

## Overview

SMART STUDY MEDIA helps students transform course materials into structured revision resources.

The application supports text, PDF documents, images, audio, and video files. Depending on the source material, it can organize course content into segments, generate revision sheets and quizzes, and prepare explanatory video scripts.

The interface supports three languages:

- French
- English
- Arabic

## Features

### 1. Course Management
- Import and organize course materials.
- Create and manage subjects.
- Store courses and uploaded files.
- Save study progress and quiz results.
- Manage personal application settings.

### 2. Multiple Learning Materials
The application interface supports:
- Text documents
- PDF documents
- Images
- Audio files
- Video files
- Subtitle and transcript files

### 3. Study Sheet Generation
- Generate structured revision points.
- Organize important course information.
- Link study points to their original course segments.

### 4. Interactive Quizzes
- Generate multiple-choice questions.
- Display answer explanations.
- Link questions to course segments.
- Save quiz results.

### 5. Explanatory Video Scripts
- Generate an educational script.
- Organize explanations into scenes.
- Display short points for each scene.
- Provide narration text for each scene.

### 6. Text-to-Speech
- Read course content aloud.
- Use the browser's speech synthesis functionality.
- Adjust the reading speed.

### 7. Optical Character Recognition (OCR)
- Extract visible text from supported images.
- Use Claude for image transcription when AI is configured.
- Support OCR for PDF pages when the frontend requests it and the AI service is available.

### 8. Multilingual Interface
- French
- English
- Arabic

The application also provides theme, text-size, and speech-rate settings.

### 9. Export
- Export a lightweight standalone HTML study pack.
- Include revision content and quiz material.
- Provide text and voice-reading functionality.

## How It Works

The application follows this general workflow:

1. The student imports course material.
2. The application processes the supported content.
3. Course content is organized into segments and references.
4. Study sheets and quizzes can be generated.
5. An explanatory video script can be prepared.
6. The student reviews the material and listens to the content.
7. The student can export a lightweight study pack.

## Technologies

### Frontend
- HTML5
- CSS3
- JavaScript
- PDF.js
- Web Speech API

### Backend
- Node.js
- Express.js 5
- MongoDB
- Mongoose
- GridFS

### Artificial Intelligence
- Anthropic Claude API
- Local fallback generation when AI is unavailable

### Security and Authentication
- JSON Web Token (JWT)
- bcryptjs
- Helmet
- Cookie Parser
- Express Rate Limit

## Requirements

Before installing the project, make sure you have:

- Node.js 18 or later
- npm
- MongoDB running locally or through a MongoDB server
- Git

An Anthropic API key is optional. It is required for the Claude-powered features.

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/shirinsegni/SMART-STUDY.git
```

### 2. Open the Project

```bash
cd SMART-STUDY
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root directory.

You can use `.env.example` as a starting point if it is included in the repository.

Configure the required MongoDB connection and a persistent JWT secret.

Example:

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/smart_study_media
JWT_SECRET=replace_with_a_long_random_secret
COOKIE_SECURE=false
MAX_UPLOAD_MB=150
```

To enable Claude-powered features, also configure:

```env
ANTHROPIC_API_KEY=your_anthropic_api_key
```

Never publish your API key or commit your `.env` file to GitHub.

### 5. Start the Application

Development mode:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

### 6. Open the Application

Visit:

```text
http://localhost:3000
```

Make sure MongoDB is running before starting the application.

## Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Application port (default: 3000) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign authentication tokens |
| `COOKIE_SECURE` | Enables secure cookies when set to `true` |
| `MAX_UPLOAD_MB` | Maximum uploaded file size in MB (default: 150) |
| `ANTHROPIC_API_KEY` | Optional Claude API key |
| `ANTHROPIC_MODEL` | Claude model used for study and video-script generation |
| `ANTHROPIC_OCR_MODEL` | Model used for OCR |
| `ANTHROPIC_API_URL` | Anthropic API endpoint |
| `AUTH_RATE_LIMIT` | Authentication request limit |
| `AI_RATE_LIMIT` | AI request limit |
| `TRUST_PROXY` | Optional trusted proxy configuration |

## Project Structure

```text
SMART-STUDY/
│
├── public/
│   ├── index.html
│   ├── app.js
│   └── style.css
│
├── server.js
├── package.json
├── package-lock.json
├── .env.example
├── .gitignore
├── docker-compose.yml
└── README.md
```

## API Endpoints

The backend exposes REST API endpoints under `/api`.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new account |
| POST | `/api/auth/login` | Log in |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/me` | Get the authenticated user |
| PUT | `/api/me/settings` | Update user settings |

### Library and Courses

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/library` | Retrieve subjects and courses |
| PUT | `/api/subjects/:sid` | Create or update a subject |
| PUT | `/api/courses/:cid` | Create or update a course |
| DELETE | `/api/courses/:cid` | Delete a course |
| PUT | `/api/courses/:cid/results` | Save quiz results |
| PUT | `/api/courses/:cid/video` | Save or update an explanatory video script |
| PUT | `/api/courses/:cid/file` | Upload a course file |
| GET | `/api/courses/:cid/file` | Retrieve a stored course file |

### Artificial Intelligence

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/ai/study` | Generate a study sheet and quiz |
| POST | `/api/ai/video` | Generate an explanatory video script |
| POST | `/api/ai/ocr` | Extract text from an image |

### Other

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check application and database status |
| DELETE | `/api/data` | Delete the authenticated user's courses and subjects |

## Security

The backend includes several security mechanisms:

- Password hashing with bcryptjs.
- JWT-based authentication.
- HTTP-only authentication cookies.
- Helmet security headers and Content Security Policy.
- Rate limiting for authentication and AI endpoints.
- Input validation for user data and course content.
- File type and upload size validation.
- User-specific access to courses and uploaded files.
- Basic Origin validation for state-changing API requests.
- Server-side handling of the Anthropic API key.

## Limitations

- Claude-powered features require a valid Anthropic API key.
- Without an API key, the application uses its local generation functionality where available.
- Audio and video files can be uploaded and stored, but automatic speech transcription is not implemented in the provided backend.
- The explanatory video feature generates scenes and narration scripts rather than rendering a complete video file.
- Text-to-speech depends on browser speech synthesis support.

## Future Improvements

Possible future enhancements include:

- Automatic audio and video transcription.
- More advanced course summarization.
- Improved quiz customization.
- Actual video rendering from explanatory scenes.
- Additional export formats.
- More learning and progress-tracking tools.

## Author

**CHIFA BEN SALAH**

Computer Engineering Student  
GitHub: [@shirinsegni](https://github.com/shirinsegni)

## License

This project is licensed under the MIT License.
