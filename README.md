# IELTS AI Platform

An AI-powered IELTS practice platform with automated feedback for Writing and Speaking tests.

## Features

- 📝 **Writing Practice**: Get AI-powered feedback on Task 1 and Task 2 essays
- 🎤 **Speaking Practice**: Practice speaking with AI evaluation
- 📊 **Performance Dashboard**: Track your progress over time
- 🔐 **User Authentication**: Secure login and registration

## Tech Stack

### Frontend
- Next.js 15 with App Router
- TypeScript
- Tailwind CSS
- Zustand (state management)
- Recharts (data visualization)
- Lucide React (icons)

### Backend
- FastAPI (Python)
- Groq AI (LLM for evaluation)
- Supabase (database)
- JWT Authentication

## Getting Started

### Prerequisites
- Node.js 18+
- Python 3.10+
- Groq API key (get one at https://console.groq.com)

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at http://localhost:3000

### Backend Setup

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
```

Create a `.env` file in the backend folder:

```env
SECRET_KEY=your-secret-key-here
GROQ_API_KEY=your-groq-api-key-here
SUPABASE_URL=your-supabase-url
SUPABASE_KEY=your-supabase-anon-key
```

Run the backend:

```bash
uvicorn app.main:app --reload
```

The API will be available at http://localhost:8000

## Project Structure

```
ielts-ai-platform/
├── frontend/           # Next.js app
│   ├── app/           # App router pages
│   ├── components/    # React components
│   ├── lib/           # Utilities and API
│   └── package.json
├── backend/           # FastAPI
│   ├── app/
│   │   ├── main.py    # Application entry
│   │   ├── models.py  # Pydantic models
│   │   ├── routes/    # API routes
│   │   └── services/  # Business logic
│   └── requirements.txt
└── README.md
```

## API Endpoints

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user
- `GET /auth/me` - Get current user

### Writing
- `GET /writing/prompts/{task_type}` - Get writing prompt
- `POST /writing/evaluate` - Evaluate writing submission

### Speaking
- `GET /speaking/questions/{part}` - Get speaking questions
- `POST /speaking/evaluate` - Evaluate speaking submission
- `POST /speaking/transcribe` - Transcribe audio

## License

MIT
