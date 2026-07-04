export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).end();

    const { prompt } = req.body;
    const apiKey = process.env.OPENROUTER_API_KEY;

    try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                "model": "google/gemini-2.0-flash-exp:free",
                "messages": [{ "role": "user", "content": prompt }]
            })
        });

        const data = await response.json();

        // Cek apakah data dan choices ada
        if (data && data.choices && data.choices.length > 0) {
            res.status(200).json({ response: data.choices[0].message.content });
        } else {
            // Jika API memberikan error spesifik
            console.error("OpenRouter Response:", JSON.stringify(data));
            res.status(500).json({ response: "Error: AI tidak memberikan respon (Cek API Key)" });
        }
    } catch (e) {
        res.status(500).json({ response: "Error: " + e.message });
    }
}
