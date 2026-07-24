import { getServerSession } from "next-auth/next";
import { authOptions } from "./auth/[...nextauth]";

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

  if (!process.env.POLLINATIONS_API_KEY) {
    return res.status(500).json({ error: "POLLINATIONS_API_KEY belum diset di server." });
  }

  try {
    let response;

    if (imageBase64) {
      // Ada gambar yang diupload -> pakai model "kontext" (image-to-image editing).
      const base64Data = imageBase64.split(",")[1] || imageBase64;
      const buffer = Buffer.from(base64Data, "base64");
      const blob = new Blob([buffer], { type: "image/png" });

      const formData = new FormData();
      formData.append("prompt", prompt);
      formData.append("model", "kontext");
      formData.append("image[]", blob, "input.png");

      response = await fetch("https://gen.pollinations.ai/v1/images/edits", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.POLLINATIONS_API_KEY}` },
        body: formData,
      });
    } else {
      // Tidak ada gambar -> generate dari teks saja pakai model "flux" (gratis, unlimited).
      response = await fetch("https://gen.pollinations.ai/v1/images/generations", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.POLLINATIONS_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt,
          model: "flux",
          size: "1024x1024",
          response_format: "url",
        }),
      });
    }

    if (!response.ok) {
      const errText = await response.text();
      return res.status(500).json({ error: `Pollinations gagal (status ${response.status}): ${errText}` });
    }

    const data = await response.json();
    const imageUrl = data?.data?.[0]?.url;

    if (!imageUrl) {
      return res.status(500).json({ error: "Respons tidak berisi URL gambar." });
    }

    return res.status(200).json({ imageUrl, model: imageBase64 ? "kontext" : "flux" });
  } catch (e) {
    return res.status(500).json({ error: "Server error: " + e.message });
  }
}

