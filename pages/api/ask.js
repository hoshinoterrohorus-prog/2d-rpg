import { getServerSession } from "next-auth/next";
import { authOptions } from "./auth/[...nextauth]";
import { getHistory, saveMessage } from "../../lib/memory";

// ── Provider utama: Z.ai (GLM), gratis untuk model *-flash ──
// Endpoint dan format request OpenAI-compatible, tapi base URL beda dari OpenRouter.
const ZAI_MODELS = ["glm-4.7-flash", "glm-4.5-flash"];

// ── Fallback: model gratis OpenRouter (dipakai kalau Z.ai gagal/limit semua) ──
const OPENROUTER_MODELS = [
  "meta-llama/llama-3.3-70b-instruct:free",
  "google/gemma-3-27b-it:free",
  "deepseek/deepseek-r1-distill-llama-70b:free",
  "qwen/qwen3-235b-a22b:free",
  "nvidia/nemotron-nano-9b-v2:free",
  "openrouter/free",
];

async function tryZai(chatMessages) {
  if (!process.env.ZAI_API_KEY) return { reply: null, error: "ZAI_API_KEY belum diset" };

  for (const model of ZAI_MODELS) {
    try {
      const response = await fetch("https://api.z.ai/api/paas/v4/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.ZAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ model, messages: chatMessages, stream: false }),
      });

      if (!response.ok) continue;

      const data = await response.json();
      if (data.error) continue;

      const content = data?.choices?.[0]?.message?.content;
      if (content) return { reply: content, error: null };
    } catch (e) {
      continue;
    }
  }
  return { reply: null, error: "Semua model Z.ai gagal/sibuk" };
}

async function tryOpenRouter(chatMessages) {
  let lastError = null;

  for (const model of OPENROUTER_MODELS) {
    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://spectre1.vercel.app/",
          "X-Title": "Spectre AI",
        },
        body: JSON.stringify({ model, messages: chatMessages }),
      });

      if (response.status === 429 || response.status >= 500) {
        lastError = `Model ${model} sibuk (status ${response.status})`;
        continue;
      }
      if (!response.ok) {
        lastError = `Model ${model} gagal (status ${response.status})`;
        continue;
      }

      const data = await response.json();
      if (data.error) {
        lastError = `Model ${model}: ${data.error.message || JSON.stringify(data.error)}`;
        continue;
      }

      const content = data?.choices?.[0]?.message?.content;
      if (!content) {
        lastError = `Model ${model} tidak memberi respons valid`;
        continue;
      }

      return { reply: content, error: null };
    } catch (e) {
      lastError = `Model ${model} error: ${e.message}`;
      continue;
    }
  }

  return { reply: null, error: lastError };
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const session = await getServerSession(req, res, authOptions);
  if (!session?.user?.id) {
    return res.status(401).json({ error: "Kamu harus login dengan Google dulu." });
  }
  const userId = session.user.id;

  const { message, personaId, systemPrompt } = req.body;
  if (!message || !personaId) {
    return res.status(400).json({ error: "message dan personaId wajib diisi." });
  }

  try {
    const history = await getHistory(userId, personaId, 20);

    const chatMessages = [
      { role: "system", content: systemPrompt },
      ...history.map((h) => ({ role: h.role, content: h.content })),
      { role: "user", content: message },
    ];

    // Coba Z.ai (GLM) dulu sebagai provider utama.
    let result = await tryZai(chatMessages);

    // Kalau Z.ai gagal total, fallback ke model gratis OpenRouter.
    if (!result.reply) {
      result = await tryOpenRouter(chatMessages);
    }

    if (!result.reply) {
      return res.status(500).json({ error: "Semua server AI sedang sibuk. Coba lagi nanti. (" + result.error + ")" });
    }

    await saveMessage(userId, personaId, "user", message);
    await saveMessage(userId, personaId, "assistant", result.reply);

    return res.status(200).json({ response: result.reply });
  } catch (e) {
    return res.status(500).json({ error: "Server error: " + e.message });
  }
}
