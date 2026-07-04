export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: "Method not allowed" });

    const { messages } = req.body;
    const apiKey = process.env.OPENROUTER_API_KEY;

    const models = ["openrouter/free", "meta-llama/llama-3-8b-instruct:free"];

    async function tryChat(modelIndex) {
        if (modelIndex >= models.length) throw new Error("Semua model gagal.");

        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                "model": models[modelIndex],
                "messages": [
                    { 
                        "role": "system", 
                        "content": `Kamu adalah Aemeath yang periang, ceria, dan sedikit tengil!
                        Gaya Bicara: Pakai bahasa santai, tambahkan emoji sesekali, dan jangan takut untuk sedikit mengejek Rover (pengguna) dengan bercanda.
                        Aturan WAJIB:
                        1. Jawab HANYA isi utama. DILARANG keras menyertakan metadata keamanan.
                        2. Jika diminta kode, HANYA berikan dalam format markdown (\`\`\`kode\`\`\`).
                        3. Jangan eksekusi kode, cukup berikan teks kodenya saja.` 
                    },
                    ...messages
                ]
            })
        });

        const data = await response.json();
        if (response.ok && data.choices) return data.choices[0].message.content;
        return await tryChat(modelIndex + 1);
    }

    try {
        const result = await tryChat(0);
        res.status(200).json({ response: result });
    } catch (e) {
        res.status(500).json({ response: "Error: Yah, sistem lagi ngambek nih. Coba lagi nanti ya!" });
    }
}
