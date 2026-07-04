export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: "Method not allowed" });

    const { messages, systemPrompt } = req.body;
    
    try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: { 
                "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                "Content-Type": "application/json" 
            },
            body: JSON.stringify({
                "model": "openrouter/free",
                "messages": [
                    { "role": "system", "content": systemPrompt + " (Penting: Jawab langsung, jangan ada metadata)" },
                    ...messages
                ]
            })
        });

        const data = await response.json();
        
        if (!response.ok) {
            return res.status(500).json({ response: "API Error: " + JSON.stringify(data) });
        }

        const reply = data.choices[0].message.content.replace(/User Safety: safe/gi, "").trim();
        return res.status(200).json({ response: reply });

    } catch (e) {
        return res.status(500).json({ response: "System Error: " + e.message });
    }
}
