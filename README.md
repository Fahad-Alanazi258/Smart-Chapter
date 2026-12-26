# Smart Chapter

**Graduation project** — AI-powered platform that turns academic chapters into summaries and exam-style questions.

Students upload PDF or DOCX content; the backend extracts text and generates study materials using **Groq** with **Google Gemini** as fallback.

---

## Features

- Upload academic chapters (PDF / DOCX)
- AI question generation & content summarization
- Question bank to save and review results
- User authentication (JWT + bcrypt)
- MongoDB persistence

## Tech Stack

| Layer | Technologies |
|-------|----------------|
| Backend | Node.js, Express.js |
| Database | MongoDB (Mongoose) |
| AI | Groq API, Google Gemini API |
| Auth | JWT, bcryptjs |
| Frontend | HTML, CSS, JavaScript |
| Files | Multer, pdf-parse, mammoth |

## Project Structure

```
SmartChapter/
├── public/           # Frontend (HTML, CSS, JS)
├── server/
│   ├── config/       # Database connection
│   ├── middleware/   # Auth middleware
│   ├── models/       # User & QuestionBank schemas
│   ├── routes/       # Auth, upload, question bank APIs
│   ├── services/     # AI generation & file parsing
│   ├── .env.example  # Environment template
│   └── server.js     # App entry point
└── package.json
```

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- Groq and/or Gemini API key

### Setup

```bash
git clone https://github.com/Fahad-Alanazi258/Smart-Chapter.git
cd Smart-Chapter
npm install
```

Create your environment file:

```bash
cp server/.env.example server/.env
```

Edit `server/.env` with your keys, then run:

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000)

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login |
| POST | `/api/upload` | Upload & analyze chapter |
| GET/POST | `/api/bank` | Question bank |

## My Role

Team lead of a 5-member team, and main contact for the project supervisors. Focus areas:

- AI API integration (Groq + Gemini fallback)
- Node.js / MongoDB backend
- Contributions to the web interface

## License

Educational / graduation project.
