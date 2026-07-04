export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: "Method not allowed" });

    const { messages, systemPrompt } = req.body;
    const apiKey = process.env.OPENROUTER_API_KEY;
    const models = ["openrouter/free", "meta-llama/llama-3-8b-instruct:free"];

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
                        { "role": "system", "content": systemPrompt },
                        ...messages
                    ]
                })
            });

            if (response.ok) {
                const data = await response.json();
                return res.status(200).json({ response: data.choices[0].message.content });
            }
        } catch (e) { continue; }
    }
    res.status(500).json({ response: "Error: Sistem sedang tidak bisa dihubungi." });
}
