# 🎓 SMART STUDY MEDIA

### One course. Multiple formats. Smarter learning.

SMART STUDY MEDIA is an educational web application designed to transform learning materials into interactive study resources.

Import a video, audio file, PDF, image, or text and turn it into a complete learning experience.

---

## 📌 Table of Contents

- [Project Overview](#-project-overview)
- [Key Features](#-key-features)
- [What's New in Version 2](#-whats-new-in-version-2)
- [Project Objectives](#-project-objectives)
- [How Does It Work?](#-how-does-it-work)
- [System Architecture](#-system-architecture)
- [Technologies Used](#-technologies-used)
- [Requirements](#-requirements)
- [Installation and Setup](#-installation-and-setup)
- [Project Structure](#-project-structure)
- [API Documentation](#-api-documentation)
- [Security](#-security)
- [Testing](#-testing)
- [Future Improvements](#-future-improvements)
- [Author](#-author)
- [License](#-license)

---

## 📖 Project Overview

Students often use different tools to organize their courses, summarize information, and prepare for exams.

SMART STUDY MEDIA aims to bring these activities together in one platform.

The application transforms educational content into:

- Organized text with timestamps.
- Structured study sheets.
- Audio lessons using text-to-speech.
- Interactive quizzes with corrections.
- Lightweight offline study packs.

The main goal is to make studying easier, more organized, and accessible to different types of learners.

---

## ✨ Key Features

### 1. Multiple Learning Formats
Import different types of educational content:
- Video files
- Audio files
- PDF documents
- Images
- Text

### 2. Timestamped Transcription
Convert course materials into organized text with timestamps and source navigation.

### 3. Smart Study Sheets
Generate structured summaries highlighting important concepts and key information.

### 4. Text-to-Speech
Listen to study sheets in:
- French
- English
- Arabic

### 5. Interactive Quizzes
Test your knowledge with automatically generated questions and corrections.

### 6. Offline Learning
Export lightweight HTML study packs for offline access.

### 7. Personal Library
Create an account and organize your courses in a personal library.

### 8. Multilingual Interface
The application supports French, English, and Arabic, including right-to-left text direction.

### 9. Customizable Interface
- Light and dark themes.
- Adjustable text size.
- Voice speed settings.

---

## 🚀 What's New in Version 2?

Version 2 introduces a server-based architecture and several improvements compared with the first version.

| Feature | Version 1 | Version 2 |
|---|---|---|
| Storage | IndexedDB | MongoDB + GridFS |
| User Accounts | Not available | Register / Login |
| File Handling | In-memory | Server streaming |
| Course Management | Browser storage | Personal library |
| AI Processing | Client-side | Server-side integration |
| Security | Basic | Authentication and validation |

---

## 🎯 Project Objectives

The main objectives of SMART STUDY MEDIA are:

- Simplify the learning process.
- Reduce the time needed to prepare study materials.
- Transform different educational formats into organized resources.
- Provide interactive tools for self-assessment.
- Support students with different learning preferences.
- Make educational content more accessible.

---

## 🧠 How Does It Work?

SMART STUDY MEDIA follows a simple learning workflow:

1. The user creates an account or logs in.
2. The user imports a learning document.
3. The application processes the uploaded content.
4. The system organizes the course into readable text.
5. A study sheet and quiz are generated.
6. The user can listen to the study sheet.
7. The user can complete quizzes and review corrections.
8. Courses and results are saved in the personal library.

---

## 🏗️ System Architecture

The application is organized into three main layers.

### 1. Frontend

The frontend is responsible for:
- Displaying the user interface.
- Managing user interactions.
- Displaying courses, summaries, and quizzes.
- Handling language and theme settings.

### 2. Backend

The backend is responsible for:
- User authentication.
- Managing API requests.
- Handling uploaded files.
- Processing educational content.
- Managing application logic.
- Communicating with the database.

### 3. Database

MongoDB and GridFS are used to manage:
- User information.
- Courses and subjects.
- Learning data.
- Uploaded files.

### Architecture Diagram

```text
                  USER
                    |
                    v
          FRONTEND (HTML/CSS/JS)
                    |
              HTTP Requests
                    |
                    v
           BACKEND (Node.js)
              Express.js
                    |
             +------+------+
             |             |
             v             v
          MongoDB        GridFS
          Users          Uploaded
          Courses        Files
          Subjects
```

---

## 🛠️ Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend
- Node.js
- Express.js

### Database
- MongoDB
- Mongoose
- GridFS

### Security and Additional Technologies
- bcrypt
- JWT
- HTTP-only Cookies
- HTTP Range Requests
- PDF.js
- Text-to-Speech API

---

## 📋 Requirements

Before running the project, make sure you have:

- Node.js 18 or newer.
- npm.
- MongoDB (local installation, Docker, or MongoDB Atlas).
- A modern web browser.

---

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/shirinsegni/SMART-STUDY.git
```

### 2. Open the Project Folder

```bash
cd SMART-STUDY
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file from the example file.

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

Edit `.env` and configure your environment variables.

Example:

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/smart_study_media
JWT_SECRET=your_private_secret
```

Never upload your real `.env` file or private API keys to GitHub.

### 5. Start MongoDB

If you are using Docker:

```bash
docker compose up -d
```

If you are using MongoDB Atlas, configure your connection string in `.env`.

### 6. Start the Application

```bash
npm run dev
```

### 7. Open the Application

Visit:

http://localhost:3000

Create an account and start exploring SMART STUDY MEDIA!

---

## 📁 Project Structure

```text
SMART-STUDY/
│
├── server.js
├── package.json
├── package-lock.json
├── docker-compose.yml
├── .env.example
│
└── public/
    ├── index.html
    ├── style.css
    └── app.js
```

### Main Files Description

| File | Description |
|---|---|
| server.js | Backend server, API routes, authentication and database management |
| index.html | Main application structure |
| style.css | Application design and styling |
| app.js | Frontend logic and user interactions |
| package.json | Project dependencies and scripts |
| .env.example | Environment configuration template |
| docker-compose.yml | MongoDB Docker configuration |

---

## 🔌 API Documentation

The application provides REST API endpoints under `/api`.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Create an account |
| POST | `/auth/login` | Authenticate a user |
| POST | `/auth/logout` | Log out |
| GET | `/me` | Get current user information |
| PUT | `/me/settings` | Update user settings |
| GET | `/library` | Retrieve personal courses |
| PUT | `/subjects/:id` | Create or update a subject |
| PUT | `/courses/:id` | Create or update a course |
| PUT | `/courses/:id/results` | Save quiz results |
| PUT | `/courses/:id/file` | Upload a course file |
| GET | `/courses/:id/file` | Retrieve or stream a file |
| DELETE | `/courses/:id` | Delete a course |
| DELETE | `/data` | Delete user data |
| POST | `/ai/study` | Generate study materials |
| POST | `/ai/ocr` | Extract text from images |

---

## 🔐 Security

SMART STUDY MEDIA includes several security mechanisms:

- Password hashing using bcrypt.
- HTTP-only cookie sessions.
- Rate limiting to reduce abusive requests.
- Content Security Policy (CSP).
- Origin validation.
- Input validation.
- Server-side protection of sensitive credentials.

Sensitive configuration values are stored in environment variables rather than exposed in frontend code.

---

## 🧪 Testing

The following features should be tested to verify the application.

| Test | Expected Result |
|---|---|
| User Registration | Account created successfully |
| User Login | User authenticated |
| Course Upload | File uploaded successfully |
| Personal Library | User's courses displayed |
| Study Sheet Generation | Study sheet created |
| Quiz Generation | Questions and corrections displayed |
| Text-to-Speech | Study sheet read aloud |
| Language Selection | Interface language updated |
| Theme Selection | Interface theme changed |
| Logout | User session terminated |

*Testing results should reflect the actual tests performed.*

---

## 🌍 Future Improvements

Potential improvements for future versions include:

- Advanced AI-powered learning recommendations.
- More interactive learning activities.
- Improved course organization.
- Additional language support.
- Enhanced offline capabilities.
- More advanced learning progress tracking.

---

## 👩‍💻 Author

**CHIFA BEN SALAH**

Computer Engineering Student

GitHub: [@shirinsegni](https://github.com/shirinsegni)

---

## 📄 License

This project is developed for educational purposes.

---

**SMART STUDY MEDIA — Making learning smarter, simpler, and more accessible.**
