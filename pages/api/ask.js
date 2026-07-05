import { getServerSession } from "next-auth/next";
import { authOptions } from "./auth/[...nextauth]";
import { getHistory, saveMessage } from "../../lib/memory";

// Model gratis OpenRouter (per Jul 2026). Diurutkan dari yang paling besar/stabil
// dulu supaya kualitas jawaban lebih konsisten; router otomatis "openrouter/free"
// dipakai paling akhir sebagai jaring pengaman kalau semua model besar sedang down
// (karena router itu bisa milih model kecil yang kualitasnya kurang stabil).
const MODELS = [
  "meta-llama/llama-3.3-70b-instruct:free",
  "google/gemma-3-27b-it:free",
  "deepseek/deepseek-r1-distill-llama-70b:free",
  "qwen/qwen3-235b-a22b:free",
  "nvidia/nemotron-nano-9b-v2:free",
  "openrouter/free",
];

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  // Wajib login supaya memori bisa dikaitkan ke akun Google user.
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
    // Ambil histori khusus persona ini saja — tiap persona server/ingatannya sendiri,
    // enggak akan campur dengan persona lain walau user-nya sama.
    const history = await getHistory(userId, personaId, 20);

    const chatMessages = [
      { role: "system", content: systemPrompt },
      ...history.map((h) => ({ role: h.role, content: h.content })),
      { role: "user", content: message },
    ];

    let aiReply = null;
    let lastError = null;

    for (const model of MODELS) {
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

        aiReply = content;
        break;
      } catch (e) {
        lastError = `Model ${model} error: ${e.message}`;
        continue;
      }
    }

    if (!aiReply) {
      return res.status(500).json({ error: "Semua server AI sedang sibuk. Coba lagi nanti. (" + lastError + ")" });
    }

    // Simpan giliran user + giliran AI ke memori permanen (per user, per persona).
    await saveMessage(userId, personaId, "user", message);
    await saveMessage(userId, personaId, "assistant", aiReply);

    return res.status(200).json({ response: aiReply });
  } catch (e) {
    return res.status(500).json({ error: "Server error: " + e.message });
  }
}
