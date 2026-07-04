export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: "Method not allowed" });

    const { messages, systemPrompt } = req.body;
    
    // Gunakan timeout agar fetch tidak menggantung terlalu lama
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000); // 10 detik

    try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: { 
                "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                "Content-Type": "application/json" 
            },
            body: JSON.stringify({
                "model": "openrouter/free",
                "messages": [{ "role": "system", "content": systemPrompt }, ...messages]
            }),
            signal: controller.signal
        });

        clearTimeout(timeout);

        const data = await response.json();
        
        if (!response.ok) {
            console.error("OpenRouter Error:", data);
            return res.status(500).json({ response: "API menolak request. Cek log Vercel untuk detail." });
        }

        const reply = data.choices[0].message.content.replace(/User Safety: safe|Response Safety: safe/gi, "").trim();
        return res.status(200).json({ response: reply });

    } catch (e) {
        clearTimeout(timeout);
        return res.status(500).json({ response: "Error: " + (e.name === 'AbortError' ? "Timeout" : e.message) });
    }
}
