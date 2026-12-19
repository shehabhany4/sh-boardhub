<div align="center">

<img src="client/public/favicon.svg" width="84" alt="SH-BoardHub logo" />

# SH-BoardHub

**Plan, track and ship together.**
A full-stack Kanban project management platform with real-time collaboration, role-based workspaces and an AI assistant.

[![CI](https://github.com/shehabhany4/sh-boardhub/actions/workflows/ci.yml/badge.svg)](https://github.com/shehabhany4/sh-boardhub/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-4-010101?logo=socketdotio&logoColor=white)

[🚀 Live Demo](https://sh-boardhub.vercel.app) · [🎬 Video Walkthrough](#) · [🐛 Report a bug](https://github.com/shehabhany4/sh-boardhub/issues)

</div>

> ⏱️ **Note:** the live demo runs on free tiers. The first request may take a few seconds to wake up.
> ⚡ Online, real-time sync uses **polling (every 3s)** because serverless has no WebSockets. Locally it runs on **Socket.io**.

---

## 📸 Screenshots

| Sign in | Dashboard |
|---|---|
| ![Login](docs/login.png) | ![Dashboard](docs/dashboard.png) |

| Kanban board | Analytics |
|---|---|
| ![Board](docs/board.png) | ![Analytics](docs/analytics.png) |

| AI Assistant | Dark / Light & Arabic (RTL) |
|---|---|
| ![Assistant](docs/assistant.png) | ![Arabic](docs/arabic.png) |

> 🎞️ Add a GIF of drag & drop and the AI assistant here: `![Demo](docs/demo.gif)`

---

## ✨ Features

### 📋 Project management
- 🗂️ **Workspaces & Boards** with lists and cards
- 🖱️ **Drag & drop** with **optimistic updates** (instant UI, rollback on failure)
- 🔢 **Fractional positioning** (like Trello): moving a card updates one document, not the whole list
- 📝 Card details: description, priority, due date (overdue highlighting), assignees
- 🔍 **Search & filters** (debounced search, priority, assignee, overdue), **stored in the URL** so views are shareable

### 👥 Teams & security
- 🔐 **JWT authentication** with bcrypt password hashing
- 🛡️ **Role-based permissions** (Owner / Member) enforced on the server
- ✅ Input validation with **Zod** on every endpoint
- 🧱 Helmet, CORS allow-list and centralized error handling

### 📊 Insights
- 📈 **Analytics dashboard** (Recharts) powered by a single MongoDB **aggregation pipeline** (`$facet`, `$lookup`)
- 📜 **Activity log** with cursor-based pagination

### 🤖 AI Assistant
- 💬 Describe what you want in plain language (Arabic or English)
- 🧾 The model proposes a **plan**, you review it, then click **Apply**
- 🔒 Execution is done by our own validated code with the user's real permissions (the model never touches the database)
- 📧 Adds members by email, and reports the ones who aren't registered

### 🎨 Experience
- 🌗 Dark / Light themes with no flash on load
- 🌍 **English / العربية** with full **RTL** support
- ⚡ Real-time collaboration via Socket.io (locally), polling fallback online
- 📱 Responsive design

---

## 🧰 Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Zustand, React Hook Form + Zod, i18next, Recharts, @hello-pangea/dnd |
| **Backend** | Node.js, Express 5, MongoDB + Mongoose, Socket.io, JWT, Zod |
| **AI** | OpenAI-compatible LLM API (Groq), structured JSON output, plan-then-apply |
| **Testing** | Vitest, Supertest, mongodb-memory-server, Testing Library |
| **DevOps** | GitHub Actions (lint, test, build), Vercel (client + serverless API), MongoDB Atlas |

---

## 🏗️ Architecture & design decisions

```
client/  React SPA ──HTTP──▶ server/  Express API ──▶ MongoDB Atlas
   │                              │
   └────── Socket.io / polling ───┘
```

- **REST is the single source of truth.** Sockets only say "something changed", and the client refetches via TanStack Query.
- **Optimistic updates:** `onMutate` updates the cache instantly, `onError` rolls back, `onSettled` refetches.
- **Fractional indexing:** a moved card gets the average position of its neighbours, so no reordering of siblings.
- **Filters vs. drag & drop:** the library's index is based on *visible* cards, so it's translated to real neighbours from the full list.
- **Race-condition safe sockets:** `join`/`leave` events per board are serialized with a promise chain.
- **AI safety:** plan-then-apply, Zod validation of every step, ownership checks, and user text treated as data.
- **Serverless-ready:** cached MongoDB connection, Express wrapped as a Vercel function.

---

## 🚀 Getting started

### Prerequisites
- Node.js 22+
- A MongoDB database (Atlas free tier works)

### 1. Clone
```bash
git clone https://github.com/shehabhany4/sh-boardhub.git
cd sh-boardhub
```

### 2. Backend
```bash
cd server
npm install
cp .env.example .env     # then fill in the values
npm run dev
```

`server/.env`:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# Optional: AI assistant (any OpenAI-compatible provider)
LLM_BASE_URL=https://api.groq.com/openai/v1
LLM_API_KEY=your_key
LLM_MODEL=your_model_name
```

### 3. Frontend
```bash
cd client
npm install
cp .env.example .env
npm run dev
```

`client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

Open **http://localhost:5173** 🎉

---

## 🧪 Testing

```bash
# Backend: integration tests on an in-memory MongoDB
cd server && npm test

# Frontend: unit tests, lint and type-checked build
cd client && npm test && npm run lint && npm run build
```

CI runs all of the above on every push.

---

## 📁 Project structure

```
sh-boardhub/
├── .github/workflows/ci.yml
├── client/
│   └── src/
│       ├── api/          # axios client + endpoints
│       ├── components/   # UI, layout, modals, assistant chat
│       ├── hooks/        # useDebounce, useCardFilters
│       ├── i18n/         # en / ar translations
│       ├── pages/        # Dashboard, Workspace, Board, Analytics
│       └── store/        # Zustand (auth, ui)
└── server/
    ├── api/              # Vercel serverless entry
    ├── src/
    │   ├── assistant/    # LLM planning + safe plan execution
    │   ├── controllers/  # request handlers
    │   ├── middleware/   # auth, permissions, validation
    │   ├── models/       # Mongoose schemas
    │   └── routes/
    └── tests/
```

---

## 🗺️ Roadmap
- [ ] Docker & docker-compose
- [ ] Code splitting for a smaller bundle
- [ ] Card comments and attachments
- [ ] Email invitations for unregistered users

---

## 👤 Author

**Shehab Hany Helmy**
[GitHub](https://github.com/shehabhany4) · [LinkedIn](#)

---

<div align="center">
⭐ If you like this project, give it a star!
</div>