# Shotify Backend

This is a lightweight Express backend scaffold for the Shotify project.

Quick start

1. Copy `.env.example` to `.env` and fill in `MONGO_URI` and `JWT_SECRET`.
2. Install dependencies:

   npm install

3. Start dev server:

   npm run dev

APIs

- POST /api/auth/signup  - Signup (name, email, password)
- POST /api/auth/login   - Login (email, password)
-- POST /api/shot/predict - Upload video (field name: video). NOTE: prediction service is not implemented by default. Set `DEMO_MODE=true` in `.env` to receive mocked predictions for local testing (protected).
- GET  /api/user/history - Get user's shot history (protected)
