export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: "Method not allowed" });

    const { messages } = req.body;
    const apiKey = process.env.OPENROUTER_API_KEY;

    // Tambahan: Pengecekan API Key
    if (!apiKey) {
        return res.status(500).json({ response: "Error: API Key tidak ditemukan di environment variables." });
    }

    try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                "HTTP-Referer": "https://hoshinoterrohorus-progs-projects.vercel.app/", // Tambahkan ini
                "X-Title": "Aemeath AI" // Tambahkan ini
            },
            body: JSON.stringify({
                "model": "openrouter/auto", // Gunakan 'auto' agar lebih stabil
                "messages": [
                    { 
                        "role": "system", 
                        "content": "Kamu adalah Aemeath, elegan dan misterius. Jawab singkat dan gunakan markdown untuk kode."
                    },
                    ...messages
                ]
            })
        });

        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error.message || "Gagal dari OpenRouter");
        }

        res.status(200).json({ response: data.choices[0].message.content });
    } catch (e) {
        console.error("Error Detail:", e);
        res.status(500).json({ response: "Error: " + e.message });
    }
}
