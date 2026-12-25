<div align="center">
 
# 🌉 VibeBridge AI
 
### Multilingual Messaging Assistant with AI-Powered Tanglish Translation
 
[![Live Demo](https://img.shields.io/badge/demo-live-brightgreen?style=for-the-badge)](https://vibebridge-ai.vercel.app)
[![React](https://img.shields.io/badge/React-Vite-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://react.dev)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%7C%20Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com)
[![Gemini API](https://img.shields.io/badge/Google-Gemini%20API-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev)
 
</div>
 
---
 
VibeBridge AI translates incoming messages into natural **Tanglish**, detects mood and context, generates reply suggestions, and tracks API usage in real time — powered by **React (Vite)**, **Firebase**, and a **Cloudflare Worker** proxy in front of the **Google Gemini API**.
 
**🔗 Live Demo:** [vibebridge-ai.vercel.app](https://vibebridge-ai.vercel.app)
 
## 📑 Table of Contents
 
- [Features](#-features)
- [Architecture & Workflow](#️-architecture--workflow)
- [Request Flow](#-request-flow-step-by-step)
- [Security Guide](#-where-every-key-goes-security-guide)
- [Project Structure](#-project-structure)
- [Setup & Installation](#-setup--installation)
- [Deployment Checklist](#-deployment-checklist)
- [Tech Stack](#️-tech-stack)
- [Author](#-author)
 
## ✨ Features
 
| | |
|---|---|
| 🌍 **Real-time Translation & Replies** | Converts messages across languages into natural Tanglish with context-aware reply suggestions |
| 🎭 **Mood & Tone Control** | Adapts suggestions based on relationship context (e.g., Friend, natural tone) |
| 🤖 **FloatingBot & Bot History** | Interactive assistant drawer with persistent chat history stored in Cloud Firestore |
| 📊 **Usage Monitoring** | Tracks request count, chat count, and token usage inside the UI |
| 🔒 **Zero-Exposure Backend** | Keeps the Gemini API key safely stored inside Cloudflare Worker secrets |
 
## 🏗️ Architecture & Workflow
 
GitHub renders the diagram below automatically as visual boxes + arrows, showing how the frontend, backend proxy, database, and AI model communicate securely:
 
```mermaid
flowchart LR
    User["👤 User Browser"] --> Frontend["⚛️ Frontend (Vercel)\nvibebridge-ai.vercel.app"]
    Frontend -->|"1. Auth & Chat History"| Firebase["🔥 Firebase\n(Auth + Cloud Firestore)"]
    Frontend -->|"2. POST /api/assist\n(No API Key in Browser)"| Worker["☁️ Cloudflare Worker\nvibebridge-api.karthees.workers.dev"]
    Worker -->|"3. Secured Secret\n(GEMINI_API_KEY)"| Gemini["✨ Google Gemini API"]
    Gemini -->|"4. Tanglish Translation\n& Suggested Replies"| Worker
    Worker -->|"5. JSON Response\n(CORS Protected)"| Frontend
```
 
### 🔄 Request Flow Step-by-Step
 
1. **Login & History** — The user signs in via Firebase Auth, and previous conversations load from Cloud Firestore.
2. **Send Message** — The user enters a message in the React app (`client/`).
3. **Proxy Request** — Instead of calling Gemini directly from the browser, the frontend sends the request to `VITE_API_BASE` (Cloudflare Worker).
4. **Secure AI Call** — The Worker validates `ALLOWED_ORIGIN` (CORS), attaches the hidden `GEMINI_API_KEY` secret, and calls the Google Gemini API.
5. **Display & Save** — The Worker returns the translated Tanglish text, detected mood/tone, and suggested replies; the frontend displays them and updates usage stats + Firestore history.
 
## 🔐 Where Every Key Goes (Security Guide)
 
> ⚠️ **Never** put `GEMINI_API_KEY` inside `client/.env` or Vercel environment variables with a `VITE_` prefix — anything starting with `VITE_` is exposed in the browser.
 
| Key / Variable | Where to Put It | Purpose |
|---|---|---|
| `VITE_API_BASE` | Vercel & `client/.env` | Points frontend to the Cloudflare Worker (`https://vibebridge-api.karthees.workers.dev`) |
| `VITE_FIREBASE_*` (all 7 keys) | Vercel & `client/.env` | Public Firebase Web SDK config for Auth & Firestore |
| `GEMINI_API_KEY` | Cloudflare Worker Secret | Private Gemini API key (hidden from browser) |
| `ALLOWED_ORIGIN` | `worker/wrangler.toml` | Restricts Worker CORS access to `https://vibebridge-ai.vercel.app` |
 
## 📁 Project Structure
 
```
vibebridge-ai/
├── client/                  # React + Vite frontend (Deployed on Vercel)
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/      # BotHistoryModal, ChatFeed, Composer, ErrorBoundary, FloatingBot, Sidebar
│   │   ├── hooks/           # Custom hooks (useHotkeys.js)
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── LoginPage.jsx
│   │   ├── firebase.js
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── worker/                  # Cloudflare Worker backend (Production API Proxy)
│   ├── src/
│   │   └── index.js
│   ├── package.json
│   └── wrangler.toml
├── firebase.json
├── firestore.indexes.json
└── firestore.rules
```
 
## 🚀 Setup & Installation
 
### 1. Frontend Setup (`client/`)
 
```bash
cd client
npm install
npm run dev
```
 
Create a `.env` file inside `client/`:
 
```env
VITE_API_BASE=https://vibebridge-api.karthees.workers.dev
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id
```
 
### 2. Backend Setup (`worker/` — Cloudflare Worker)
 
```bash
cd worker
npm install
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```
 
Make sure `worker/wrangler.toml` matches your deployed frontend URL:
 
```toml
[vars]
ALLOWED_ORIGIN = "https://vibebridge-ai.vercel.app"
```
 
## 🌐 Deployment Checklist
 
- [ ] **Cloudflare Worker** (`worker/`): Run `npx wrangler deploy` and verify `GEMINI_API_KEY` is saved via `wrangler secret put`.
- [ ] **Vercel** (`client/`):
  - [ ] Import the GitHub repository on Vercel.
  - [ ] Set **Root Directory** to `client` and **Framework Preset** to `Vite`.
  - [ ] Add `VITE_API_BASE` and all `VITE_FIREBASE_*` variables under Environment Variables.
  - [ ] Click **Deploy**.
- [ ] **Firebase Console**:
  - [ ] Go to **Authentication → Settings → Authorized domains**.
  - [ ] Add your live Vercel domain (e.g., `vibebridge-ai.vercel.app`).
  - [ ] Deploy Firestore rules with `firebase deploy --only firestore:rules`.
 
## 🛠️ Tech Stack
 
| Layer | Technology |
|---|---|
| **Frontend** | React, Vite, Vanilla CSS |
| **Database & Auth** | Firebase Authentication, Cloud Firestore |
| **Backend / API Proxy** | Cloudflare Workers (Wrangler) |
| **AI Model** | Google Gemini API |
| **Hosting** | Vercel (Frontend) + Cloudflare Workers (Backend) |
 
## 👨‍💻 Author
 
**Kartheeswaran M**
 
[![GitHub](https://img.shields.io/badge/GitHub-karthees--m-181717?style=flat&logo=github&logoColor=white)](https://github.com/karthees-m)
[![Portfolio](https://img.shields.io/badge/Portfolio-karthees--portfolio.netlify.app-00C7B7?style=flat&logo=netlify&logoColor=white)](https://karthees-portfolio.netlify.app)
 
 
