export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: "Method not allowed" });

    const { messages, systemPrompt } = req.body;
    const models = ["openrouter/free", "meta-llama/llama-3-8b-instruct:free", "google/gemini-2.0-flash-exp:free"];

    for (const model of models) {
        try {
            const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                method: "POST",
                headers: { 
                    "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                    "Content-Type": "application/json" 
                },
                body: JSON.stringify({
                    "model": model,
                    "messages": [{ "role": "system", "content": systemPrompt }, ...messages]
                })
            });

            if (response.ok) {
                const data = await response.json();
                let reply = data.choices[0].message.content.replace(/User Safety: safe|Response Safety: safe/gi, "").trim();
                return res.status(200).json({ response: reply });
            }
        } catch (e) { continue; }
    }
    return res.status(500).json({ response: "Sedang sibuk, coba kirim ulang pesanmu." });
}
