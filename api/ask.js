export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: "Method not allowed" });

    const { messages } = req.body;
    const apiKey = process.env.OPENROUTER_API_KEY;
    const models = ["openrouter/free", "meta-llama/llama-3-8b-instruct:free"];

    let lastError = "";

    // Gunakan perulangan biasa, bukan rekursif
    for (const model of models) {
        try {
            const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${apiKey}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    "model": model,
                    "messages": [
                        { "role": "system", "content": "Kamu adalah Aemeath yang periang dan ceria! Gaya: Santai, ramah, pakai emoji. Aturan: Jawab isi utama saja, jangan ada metadata. Jika diminta kode, gunakan format markdown (```kode```)." },
                        ...messages
                    ]
                })
            });

            if (response.ok) {
                const data = await response.json();
                return res.status(200).json({ response: data.choices[0].message.content });
            }
            
            const errorData = await response.json();
            lastError = errorData.error?.message || "Model failed";
        } catch (e) {
            lastError = e.message;
        }
    }

    res.status(500).json({ response: "Semua model gagal: " + lastError });
}
