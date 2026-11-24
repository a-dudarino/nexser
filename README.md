# NEXSER — Stage 0: Health Check

Minimal frontend + backend to verify deployment pipeline.

## Local Development

### Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
# Runs on http://localhost:3000
```

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
# Runs on http://localhost:5173 (proxies /api to backend)
```

## Deployment

### Backend → Render (Free Web Service)
1. Push `nexser/` to a GitHub repository
2. Render Dashboard → **New** → **Web Service**
3. Connect your GitHub repository
4. **Root Directory**: `backend`
5. **Build Command**: `npm install`
6. **Start Command**: `npm start`
7. **Environment Variables** (add in Render dashboard):
   - `FRONTEND_URL` = *your Vercel URL* (copy after step 8)
8. Deploy → Render provides a URL like `https://nexser-api.onrender.com`
   - Copy this URL

### Frontend → Vercel (Free)
1. Vercel Dashboard → **Add New** → **Project**
2. Import the **same GitHub repository**
3. **Root Directory**: `frontend`
4. **Framework Preset**: Vite
5. **Environment Variables** (add in Vercel dashboard):
   - `VITE_API_URL` = *your Render URL* (from step 8 above)
6. Deploy → Vercel provides a URL like `https://nexser.vercel.app`
   - Copy this URL

### Connect the Two
1. Go back to **Render** → your service → **Environment**
2. Update `FRONTEND_URL` = *your actual Vercel URL* (from step 6)
3. Render will auto-redeploy

### Verify
- Open your Vercel URL → shows "Connected" with backend data
- Open your Render URL `/api/health` → returns JSON
- Test from a phone on **mobile data** (not your WiFi)

## Notes
- No authentication, no database, no AI — Stage 0 only
- CORS locked to `FRONTEND_URL` only
- No secrets in frontend (`VITE_API_URL` is public by design)
- Existing `mood-mirror-llm/` untouched
- `PORT` is provided by Render automatically — do not set it manually
## API (Stage 1)

- `GET /api/health` -> `{ status, service, timestamp }`
- `POST /api/tutor` -> `{ reply, mode, timestamp }` (placeholder response)
- `POST /api/syllabus/upload` (multipart `file`) -> `{ syllabusId, title, topics }`
- `GET /api/profile` -> `{ profile }`
- `PUT /api/profile` -> `{ profile }`
- `GET /api/context` -> `{ profile, syllabus, materials }`

All errors return JSON: `{ "error": "...", "details": [...] }`.
