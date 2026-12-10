# 🎓 SMART STUDY MEDIA

### One course. Multiple formats. Smarter learning.

SMART STUDY MEDIA is an educational web application designed to transform learning materials into interactive study resources.

Import a video, audio file, PDF, image, or text and turn it into a complete learning experience.

## ✨ Key Features

- **Timestamped Transcription:** Convert course materials into organized text with timestamps and source navigation.
- **Smart Study Sheets:** Generate structured summaries highlighting important concepts.
- **Text-to-Speech:** Listen to your study sheets in French, English, or Arabic.
- **Interactive Quizzes:** Test your knowledge with automatically generated questions and corrections.
- **Offline Learning:** Export lightweight HTML study packs for offline access.
- **Multilingual Interface:** French, English, and Arabic with RTL support.
- **Personal Library:** Organize and access your courses through your account.
- **Modern Interface:** Light and dark themes with adjustable text size.

## 🚀 What's New in Version 2?

Version 2 introduces a new server-based architecture and several improvements.

| Feature | Version 1 | Version 2 |
|---|---|---|
| Storage | Browser (IndexedDB) | MongoDB + GridFS |
| User accounts | Not available | Register / Login |
| File handling | In-memory | Server streaming |
| Course management | Local storage | Personal cloud library |
| AI processing | Client-side | Server-side integration |
| Security | Basic | Authentication, validation and rate limiting |

## 🛠️ Technologies Used

**Frontend**
- HTML5
- CSS3
- JavaScript

**Backend**
- Node.js
- Express.js
- MongoDB
- Mongoose
- GridFS

**Additional Technologies**
- JWT
- bcrypt
- HTTP Range Requests
- Text-to-Speech
- PDF.js

## 📋 Requirements

Before running the project, make sure you have:

- Node.js 18 or newer
- MongoDB (local installation, Docker, or MongoDB Atlas)
- npm

## ⚙️ Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/shirinsegni/SMART-STUDY.git
```

### 2. Open the project folder

```bash
cd SMART-STUDY
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create your `.env` file using the example:

**Windows PowerShell:**
```powershell
Copy-Item .env.example .env
```

Edit `.env` and configure your MongoDB connection and JWT secret.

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

If you use MongoDB Atlas, configure your connection string in `.env`.

### 6. Run the application

```bash
npm run dev
```

### 7. Open the application

Visit:

http://localhost:3000

Create an account and start exploring SMART STUDY MEDIA!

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

## 🔐 Security

SMART STUDY MEDIA includes several security mechanisms:

- Password hashing with bcrypt.
- HTTP-only cookie sessions.
- Rate limiting.
- Content Security Policy (CSP).
- Origin validation.
- Input validation.
- Server-side protection of sensitive credentials.

## 🌍 Future Improvements

Potential improvements for future versions:

- Advanced AI-powered learning recommendations.
- More interactive learning activities.
- Improved course organization.
- Additional language support.
- Enhanced offline capabilities.

## 👩‍💻 Author

**CHIFA BEN SALAH**

Computer Engineering Student

GitHub: [@shirinsegni](https://github.com/shirinsegni)

## 📄 License

This project is developed for educational purposes.
