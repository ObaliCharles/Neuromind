# 🧠 NeuroMind — AI Learning Companion
> Powered by **Groq** — 100% FREE. No credit card. No billing. Ever.

---

## ✅ Why Groq is the Best Free Option

| Provider | Free? | Credit Card? | Quality |
|----------|-------|-------------|---------|
| **Groq** ✅ | Forever free | ❌ None needed | Llama 3.3 70B (excellent) |
| Google Gemini | Free tier | ❌ None needed | Good — but blocked on some networks |
| OpenAI | No free tier | ✅ Required | GPT models |
| Anthropic | No free tier | ✅ Required ($5 min) | Claude models |

---

## 🚀 Setup in 3 Minutes

### Step 1 — Get your FREE Groq API Key

1. Go to → **https://console.groq.com**
2. Click **"Sign Up"** — use Google account or email
3. Go to **"API Keys"** in the left menu
4. Click **"Create API Key"**
5. Copy it (starts with `gsk_...`)

> ✅ Completely free. No credit card ever asked.

---

### Step 2 — Add your key to the project

Open the file `.env.local` in the neuromind folder and replace the placeholder:

```
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

### Step 3 — Install and run

```bash
npm install
npm run dev
```

---

### Step 4 — Open in browser

Go to → **http://localhost:3000** 🎉

---

## 📁 Project Structure

```
neuromind/
├── app/
│   ├── page.tsx              ← Full learning UI
│   ├── layout.tsx            ← App shell  
│   ├── globals.css           ← Design system
│   └── api/learn/route.ts    ← Groq API call
├── .env.local                ← YOUR KEY GOES HERE
└── README.md
```

---

## 🎛 Features

- **Smart Explain** — Adapted to Beginner / Intermediate / Advanced
- **Analogy Generator** — Real-world comparisons your brain remembers
- **Brain Fact** — Neuroscience insight per topic
- **Adaptive Quiz** — 3 questions testing real understanding
- **Reteach Mode** — Completely different analogy if you're stuck
- **Go Deeper** — More nuance and complexity on demand
- **5 Learner Styles** — Visual / Auditory / Read-Write / Kinesthetic / Balanced

---

## 🚢 Deploy Free on Vercel

```bash
npx vercel
```
Add `GROQ_API_KEY` in Vercel → Settings → Environment Variables → Add New.

---

Built with Next.js 15 + TypeScript + Tailwind CSS + Groq (Llama 3.3 70B)
