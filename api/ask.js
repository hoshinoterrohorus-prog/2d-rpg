export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: "Method not allowed" });

    const { messages } = req.body;
    const apiKey = process.env.OPENROUTER_API_KEY;

    try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                "model": "openrouter/free",
                "messages": [
                    { 
                        "role": "system", 
                        "content": "Kamu adalah Aemeath. Tenang, misterius, dan elegan. Jika diminta kodingan, berikan dalam markdown. JANGAN jalankan kode. Teks saja." 
                    },
                    ...messages
                ]
            })
        });

        const data = await response.json();
        res.status(200).json({ response: data.choices[0].message.content });
    } catch (e) {
        res.status(500).json({ response: "Error: Sistem gagal terhubung." });
    }
}
