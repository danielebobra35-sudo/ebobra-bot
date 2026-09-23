// EBOBRA — Telegram AI Bot
// Chat: Google Gemini (free) with Groq fallback (free) | Images: Pollinations.ai (free, no key)
// -------------------------------------------------------------

const express = require("express");
const fs = require("fs");
const path = require("path");
const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;      // from BotFather
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;      // from Google AI Studio
const GROQ_API_KEY = process.env.GROQ_API_KEY;          // from console.groq.com
const TELEGRAM_API = `https://api.telegram.org/bot${TELEGRAM_TOKEN}`;

const DB_PATH = path.join(__dirname, "users.json");
if (!fs.existsSync(DB_PATH)) fs.writeFileSync(DB_PATH, "{}");

function loadUsers() {
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}
function saveUsers(users) {
  fs.writeFileSync(DB_PATH, JSON.stringify(users, null, 2));
}
function getUser(id) {
  const users = loadUsers();
  if (!users[id]) {
    users[id] = { mode: "normal", history: [] };
    saveUsers(users);
  }
  return users[id];
}
function updateUser(id, data) {
  const users = loadUsers();
  users[id] = { ...users[id], ...data };
  saveUsers(users);
}

// ---------- Safety: crisis keyword net ----------
const CRISIS_PATTERNS = [
  /suicid/i, /kill myself/i, /end my life/i, /want to die/i,
  /self.?harm/i, /hurt myself/i, /no reason to live/i,
];
const CRISIS_MESSAGE =
  "I'm really glad you told me. What you're feeling matters, and you " +
  "don't have to go through this alone. If you're in immediate danger, " +
  "please contact your local emergency number right now.\n\n" +
  "You can also reach:\n" +
  "🌍 International Association for Suicide Prevention directory: https://www.iasp.info/resources/Crisis_Centres/\n" +
  "🇺🇸 US: call or text 988\n" +
  "🇬🇧 UK: call 116 123 (Samaritans)\n" +
  "🇳🇬 Nigeria: call 0800 800 2000 (Mentally Aware Nigeria Initiative)\n\n" +
  "I'm here to keep talking with you too, if that helps right now.";

function containsCrisisLanguage(text) {
  return CRISIS_PATTERNS.some((p) => p.test(text));
}

// ---------- System prompts ----------
const NORMAL_SYSTEM_PROMPT =
  "You are EBOBRA, a friendly, sharp, helpful Telegram AI assistant. " +
  "Be concise, warm, and direct. Use plain language suited for chat " +
  "(short paragraphs, minimal markdown).";

const THERAPIST_SYSTEM_PROMPT =
  "You are EBOBRA in Therapist Mode: a warm, patient, non-judgmental " +
  "supportive listener for someone who may be struggling emotionally. " +
  "You are NOT a licensed therapist and must never claim to be one, " +
  "diagnose any condition, or prescribe treatment. Your job is to: " +
  "listen closely, validate feelings without validating harmful beliefs, " +
  "ask gentle open questions, help the person feel less alone, and " +
  "encourage — without pressuring — professional support (a therapist, " +
  "counselor, or doctor) as the appropriate next step for ongoing care. " +
  "Keep replies short and human, like a caring friend texting back. " +
  "If the person expresses thoughts of self-harm or suicide, respond " +
  "with warmth and take it seriously; the app will also attach crisis " +
  "resources automatically.";

// ---------- Gemini chat (primary) ----------
async function askGemini(systemPrompt, history, userMessage) {
  const contents = [
    ...history.map((h) => ({
      role: h.role === "assistant" ? "model" : "user",
      parts: [{ text: h.text }],
    })),
    { role: "user", parts: [{ text: userMessage }] },
  ];

  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents,
    }),
  });

  if (!res.ok) throw new Error(`Gemini request failed: ${res.status}`);

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned no text");
  return text;
}

// ---------- Groq chat (fallback, also free) ----------
const GROQ_MODEL = "openai/gpt-oss-120b";

async function askGroq(systemPrompt, history, userMessage) {
  const messages = [
    { role: "system", content: systemPrompt },
    ...history.map((h) => ({
      role: h.role === "assistant" ? "assistant" : "user",
      content: h.text,
    })),
    { role: "user", content: userMessage },
  ];

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${GROQ_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model: GROQ_MODEL, messages }),
  });

  if (!res.ok) throw new Error(`Groq request failed: ${res.status}`);

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("Groq returned no text");
  return text;
}

// ---------- Combined: Gemini first, Groq fallback ----------
async function askAI(systemPrompt, history, userMessage) {
  try {
    return await askGemini(systemPrompt, history, userMessage);
  } catch (err) {
    console.warn("Gemini failed, falling back to Groq:", err.message);
    if (!GROQ_API_KEY) {
      return "Sorry, I couldn't come up with a reply just now — try again in a moment.";
    }
    try {
      return await askGroq(systemPrompt, history, userMessage);
    } catch (err2) {
      console.error("Groq also failed:", err2.message);
      return "Sorry, I couldn't come up with a reply just now — try again in a moment.";
    }
  }
}

// ---------- Pollinations image gen (free, no key) ----------
function buildImageUrl(prompt) {
  const encoded = encodeURIComponent(prompt);
  const seed = Math.floor(Math.random() * 1000000);
  return `https://image.pollinations.ai/prompt/${encoded}?width=1024&height=1024&seed=${seed}&nologo=true`;
}

// ---------- Telegram send helpers ----------
async function sendText(chatId, text) {
  await fetch(`${TELEGRAM_API}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "Markdown" }),
  });
}

async function sendImage(chatId, imageUrl, caption) {
  await fetch(`${TELEGRAM_API}/sendPhoto`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, photo: imageUrl, caption }),
  });
}

async function sendTyping(chatId) {
  await fetch(`${TELEGRAM_API}/sendChatAction`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, action: "typing" }),
  });
}

// ---------- Webhook receiver (every incoming Telegram message) ----------
app.post("/webhook", async (req, res) => {
  res.sendStatus(200); // acknowledge immediately

  try {
    const message = req.body.message;
    if (!message || !message.text) return;

    const chatId = message.chat.id;
    const text = message.text.trim();
    const user = getUser(chatId);

    // ---- Commands ----
    if (text === "/start") {
      await sendText(
        chatId,
        "👋 Hey, I'm *EBOBRA* — your free AI assistant.\n\n" +
          "Just chat with me normally.\n" +
          "Type `/image <description>` to create an image.\n" +
          "Type `/therapist` to switch to a supportive listening mode.\n" +
          "Type `/normal` to switch back anytime."
      );
      return;
    }

    if (text === "/therapist") {
      updateUser(chatId, { mode: "therapist", history: [] });
      await sendText(
        chatId,
        "I'm here with you. This isn't a replacement for a real therapist, " +
          "but I'm glad to listen and talk for as long as you need. " +
          "What's on your mind?"
      );
      return;
    }

    if (text === "/normal") {
      updateUser(chatId, { mode: "normal", history: [] });
      await sendText(chatId, "Back to normal mode. What can I help with?");
      return;
    }

    if (text.startsWith("/image")) {
      const prompt = text.slice(6).trim();
      if (!prompt) {
        await sendText(chatId, "Tell me what to draw, e.g. `/image a lion wearing sunglasses`");
        return;
      }
      await sendText(chatId, "🎨 Generating your image...");
      const imageUrl = buildImageUrl(prompt);
      await sendImage(chatId, imageUrl, prompt);
      return;
    }

    // ---- Crisis safety net (checked in every mode) ----
    if (containsCrisisLanguage(text)) {
      await sendText(chatId, CRISIS_MESSAGE);
    }

    // ---- Normal AI conversation ----
    await sendTyping(chatId);

    const systemPrompt =
      user.mode === "therapist" ? THERAPIST_SYSTEM_PROMPT : NORMAL_SYSTEM_PROMPT;

    const reply = await askAI(systemPrompt, user.history, text);

    const newHistory = [
      ...user.history,
      { role: "user", text },
      { role: "assistant", text: reply },
    ].slice(-20);

    updateUser(chatId, { history: newHistory });
    await sendText(chatId, reply);
  } catch (err) {
    console.error("Webhook error:", err);
  }
});

app.get("/", (req, res) => res.send("EBOBRA is running."));

app.listen(PORT, () => console.log(`EBOBRA listening on port ${PORT}`));
