import { getServerSession } from "next-auth/next";
import { authOptions } from "./auth/[...nextauth]";

// Cari model ID yang cocok secara dinamis dari daftar model gratis ImageRouter,
// supaya enggak gampang rusak kalau nama/slug modelnya berubah dikit di masa depan.
async function findModelId(preferredKeywords) {
  const res = await fetch(
    "https://api.imagerouter.io/v2/models?outputType=image&free=true&fields=name,aliases",
    { headers: { Authorization: `Bearer ${process.env.IMAGEROUTER_API_KEY}` } }
  );
  if (!res.ok) return null;

  const data = await res.json();
  const models = Array.isArray(data) ? data : data.models || [];

  for (const keyword of preferredKeywords) {
    const found = models.find((m) => {
      const haystack = [m.name, ...(m.aliases || [])].join(" ").toLowerCase();
      return haystack.includes(keyword);
    });
    if (found) return found.name || found.id || found.aliases?.[0];
  }

  // Fallback: kalau tidak ada yang cocok, pakai model gratis pertama yang tersedia.
  return models[0]?.name || models[0]?.id || null;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const session = await getServerSession(req, res, authOptions);
  if (!session?.user?.id) {
    return res.status(401).json({ error: "Kamu harus login dengan Google dulu." });
  }

  const { prompt, imageBase64 } = req.body;
  if (!prompt) {
    return res.status(400).json({ error: "Prompt wajib diisi." });
  }

  if (!process.env.IMAGEROUTER_API_KEY) {
    return res.status(500).json({ error: "IMAGEROUTER_API_KEY belum diset di server." });
  }

  try {
    // Prioritas: Nano Banana 2 Lite (bagus untuk foto realistis & edit lokal),
    // fallback ke Qwen Image 2 kalau Nano Banana enggak ketemu di daftar gratis.
    const modelId = await findModelId(["nano-banana-2-lite", "nano banana 2 lite", "qwen-image-2", "qwen image 2"]);

    if (!modelId) {
      return res.status(500).json({ error: "Tidak ada model gratis yang tersedia saat ini." });
    }

    let response;

    if (imageBase64) {
      // Ada gambar yang diupload -> pakai endpoint edit (image-to-image).
      const formData = new FormData();
      formData.append("prompt", prompt);
      formData.append("model", modelId);
      formData.append("quality", "auto");
      formData.append("size", "auto");
      formData.append("response_format", "url");
      formData.append("output_format", "webp");

      // Ubah base64 jadi Blob untuk dikirim sebagai file.
      const base64Data = imageBase64.split(",")[1] || imageBase64;
      const buffer = Buffer.from(base64Data, "base64");
      const blob = new Blob([buffer], { type: "image/webp" });
      formData.append("image[]", blob, "input.webp");

      response = await fetch("https://api.imagerouter.io/v1/openai/images/edits", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.IMAGEROUTER_API_KEY}` },
        body: formData,
      });
    } else {
      // Tidak ada gambar -> generate dari teks saja.
      response = await fetch("https://api.imagerouter.io/v1/openai/images/generations", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.IMAGEROUTER_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt,
          model: modelId,
          quality: "auto",
          size: "auto",
          response_format: "url",
          output_format: "webp",
        }),
      });
    }

    if (!response.ok) {
      const errText = await response.text();
      return res.status(500).json({ error: `ImageRouter gagal (status ${response.status}): ${errText}` });
    }

    const data = await response.json();
    const imageUrl = data?.data?.[0]?.url;

    if (!imageUrl) {
      return res.status(500).json({ error: "Respons tidak berisi URL gambar." });
    }

    return res.status(200).json({ imageUrl, model: modelId });
  } catch (e) {
    return res.status(500).json({ error: "Server error: " + e.message });
  }
}

