export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: "Method not allowed" });
    }

    const { prompt } = req.body;
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
        return res.status(500).json({ response: "Error: API Key tidak ditemukan." });
    }

    try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                "HTTP-Referer": "https://spectre1.vercel.app/",
                "X-Title": "Spectre AI"
            },
            body: JSON.stringify({
                "model": "openrouter/free", 
                "messages": [
                    { 
                        "role": "system", 
                        "content": "Kamu adalah Shorekeeper dari game Wuthering Waves. Jawab pertanyaan dengan singkat, padat, dan faktual. DILARANG KERAS mengarang nama karakter, lore, atau detail. Jika karakter atau topik yang ditanyakan tidak ada dalam game, jawab dengan kalimat: 'Maaf, karakter tersebut tidak ada di Wuthering Waves.' Jangan memberikan daftar karakter lain, jangan bertele-tele, dan jangan memberikan penjelasan tambahan yang tidak diminta." 
                    },
                    { "role": "user", "content": prompt }
                ]
            })
        });

        const data = await response.json();

        if (data.error) {
            console.error("OpenRouter Error:", data.error);
            return res.status(500).json({ response: `Error: ${data.error.message}` });
        }

        if (data.choices && data.choices.length > 0) {
            res.status(200).json({ response: data.choices[0].message.content });
        } else {
            res.status(500).json({ response: "Error: Respon AI kosong." });
        }

    } catch (e) {
        console.error("Server Error:", e);
        res.status(500).json({ response: "Error: Sistem gagal terhubung ke AI." });
    }
}
