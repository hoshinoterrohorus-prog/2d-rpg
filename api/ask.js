export default async function handler(req, res) {
    const apiKey = process.env.OPENROUTER_API_KEY;
    
    // Debug: Cek apakah key terdeteksi (tampilkan 4 karakter pertama)
    if (!apiKey) {
        return res.status(500).json({ response: "Error: Variabel OPENROUTER_API_KEY kosong di server Vercel." });
    }

    try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                "model": "google/gemini-2.0-flash-exp:free",
                "messages": [{ "role": "user", "content": req.body.prompt }]
            })
        });

        const data = await response.json();
        
        // Cek error spesifik dari OpenRouter
        if (data.error) {
            return res.status(500).json({ response: "Error OpenRouter: " + data.error.message });
        }

        res.status(200).json({ response: data.choices[0].message.content });
    } catch (e) {
        res.status(500).json({ response: "Error sistem: " + e.message });
    }
}
