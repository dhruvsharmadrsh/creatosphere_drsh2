# ��� Creato-Sphere

AI-powered retail media creative generation platform.

## Quick Start

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

## Features
- ✅ AI Background Removal
- ✅ AI Background Generation
- ✅ Smart Layout Templates
- ✅ Compliance Checking
- ✅ Multi-Format Export
- ✅ Dark/Light Theme

## Tech Stack
- Frontend: React + Vite + Tailwind + Fabric.js
- Backend: FastAPI + Celery + Redis
- AI: Remove.bg, Google Gemini, Stable Diffusion
- Storage: AWS S3
