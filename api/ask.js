export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).end();
    const { messages, systemPrompt } = req.body;

    try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                "Content-Type": "application/json",
                "HTTP-Referer": "https://spectre1.vercel.app/", 
                "X-Title": "Waifu Chat"
            },
            body: JSON.stringify({
                "model": "meta-llama/llama-3-8b-instruct:free",
                "messages": [{ "role": "system", "content": systemPrompt }, ...messages]
            })
        });

        if (!response.ok) throw new Error("API Error");
        const data = await response.json();
        return res.status(200).json({ response: data.choices[0].message.content });
    } catch (e) {
        return res.status(500).json({ response: "Error: " + e.message });
    }
}
