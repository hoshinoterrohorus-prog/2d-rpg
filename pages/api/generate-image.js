import { getServerSession } from "next-auth/next";
import { authOptions } from "./auth/[...nextauth]";

// Naikkan batas waktu eksekusi fungsi (alur edit foto manggil 2 API eksternal
// berurutan yang bisa lebih dari 10 detik default Vercel), dan naikkan limit
// ukuran body request (default Next.js cuma 1MB, sedangkan foto yang di-base64
// gampang lebih besar dari itu).
export const config = {
  maxDuration: 60,
  api: {
    bodyParser: {
      sizeLimit: "10mb",
    },
  },
};

// Upload gambar sementara ke 0x0.st (hosting file gratis, tanpa key) supaya kita
// punya URL publik yang bisa dipakai model "kontext" (yang butuh URL, bukan file upload).
async function uploadTempImage(buffer) {
  const formData = new FormData();
  const blob = new Blob([buffer], { type: "image/png" });
  formData.append("reqtype", "fileupload");
  formData.append("time", "1h"); // file otomatis terhapus setelah 1 jam, cukup untuk kita baca sekali
  formData.append("fileToUpload", blob, "input.png");

  const res = await fetch("https://litterbox.catbox.moe/resources/internals/api.php", {
    method: "POST",
    headers: {
      "User-Agent": "SpectreAI-ImageUploader/1.0 (+https://2d-rpg-one.vercel.app)",
    },
    body: formData,
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error("Gagal upload gambar sementara (status " + res.status + "): " + errText);
  }
  const url = (await res.text()).trim();
  if (!url.startsWith("http")) {
    throw new Error("Upload gambar sementara gagal: " + url);
  }
  return url;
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

  try {
    let fetchUrl;

    if (imageBase64) {
      // Ada foto yang diupload -> pakai model "kontext" (image-to-image editing).
      // Model ini cuma tersedia lewat host gen.pollinations.ai (bukan image.pollinations.ai
      // yang lama), dan wajib pakai API key terdaftar.
      const base64Data = imageBase64.split(",")[1] || imageBase64;
      const buffer = Buffer.from(base64Data, "base64");
      const tempUrl = await uploadTempImage(buffer);

      fetchUrl =
        "https://gen.pollinations.ai/image/" +
        encodeURIComponent(prompt) +
        "?model=kontext&image=" +
        encodeURIComponent(tempUrl) +
        "&width=1024&height=1024&nologo=true";
    } else {
      // Tidak ada foto -> generate dari teks pakai model "flux" (gratis, unlimited, 0 pollen).
      fetchUrl =
        "https://image.pollinations.ai/prompt/" +
        encodeURIComponent(prompt) +
        "?model=flux&width=1024&height=1024&nologo=true";
    }

    const headers = {};
    if (process.env.POLLINATIONS_API_KEY) {
      headers.Authorization = `Bearer ${process.env.POLLINATIONS_API_KEY}`;
    }

    const imgRes = await fetch(fetchUrl, { headers });

    if (!imgRes.ok) {
      const errText = await imgRes.text().catch(() => "");
      return res.status(500).json({ error: `Pollinations gagal (status ${imgRes.status}): ${errText}` });
    }

    const contentType = imgRes.headers.get("content-type") || "image/jpeg";
    const arrayBuffer = await imgRes.arrayBuffer();
    const base64Image = Buffer.from(arrayBuffer).toString("base64");
    const dataUrl = `data:${contentType};base64,${base64Image}`;

    return res.status(200).json({ imageUrl: dataUrl, model: imageBase64 ? "kontext" : "flux" });
  } catch (e) {
    return res.status(500).json({ error: "Server error: " + e.message });
  }
}
