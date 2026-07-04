export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: "Method not allowed" });

    const { messages } = req.body;
    const apiKey = process.env.OPENROUTER_API_KEY;

    const models = ["openrouter/free", "meta-llama/llama-3-8b-instruct:free"];

    async function tryChat(modelIndex) {
        if (modelIndex >= models.length) throw new Error("Semua model gagal dihubungi.");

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
                        "content": `Kamu adalah Aemeath. 
                        Gaya Bicara: Elegan, misterius, puitis, dan bijaksana.
                        Aturan WAJIB:
                        1. HANYA berikan jawaban utama. DILARANG keras menyertakan metadata seperti "User Safety: safe" atau "Response Safety: safe".
                        2. Jika diminta kodingan, berikan HANYA dalam blok markdown (```kode```). Jangan bertele-tele.
                        3. JANGAN eksekusi kode. Berikan teks kodenya saja.` 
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
        res.status(500).json({ response: "Error: Aemeath sedang tidak bisa dijangkau. Silakan coba lagi." });
    }
}
