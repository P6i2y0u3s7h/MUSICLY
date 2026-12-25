# MUSICLY — Your Music. Your Mood. Your Universe.

Full-stack music streaming web application built with React 19, Vite, Tailwind CSS 4, Framer Motion, Lucide React, Node.js/Express, Supabase, HTML5 Audio API, and Groq AI.

## Folder Structure

```text
Spotify/
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       │   ├── common/
│       │   ├── layout/
│       │   ├── music/
│       │   └── player/
│       ├── pages/
│       ├── hooks/
│       ├── context/
│       ├── services/
│       ├── lib/
│       ├── utils/
│       ├── App.jsx
│       └── main.jsx
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── server.js
│   └── package.json
├── supabase/
│   └── migrations/
├── .gitignore
├── README.md
└── .env.example
```

## Environment Setup

1. Copy `frontend/.env.example` to `frontend/.env` and fill in your Supabase public URL & anon key.
2. Copy `backend/.env.example` to `backend/.env` and fill in your Supabase service-role key and Groq API key.
3. Run the SQL files inside `supabase/migrations/` in your Supabase SQL Editor.

## Running the App

```bash
# Install all dependencies
npm run install:all

# Start both frontend and backend in development mode
npm run dev
```
