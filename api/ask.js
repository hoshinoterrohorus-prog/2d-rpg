export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).end();
    const { messages, systemPrompt } = req.body;

    // Daftar model dicoba berurutan. Kalau satu gagal/sibuk (rate limit, 429, error server),
    // otomatis lanjut ke model berikutnya.
    const models = [
        "meta-llama/llama-3-8b-instruct:free",
        "mistralai/mistral-7b-instruct:free",
        "google/gemma-2-9b-it:free",
        "qwen/qwen-2-7b-instruct:free"
    ];

    let lastError = null;

    for (const model of models) {
        try {
            const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                    "Content-Type": "application/json",
                    "HTTP-Referer": "https://spectre1.vercel.app/",
                    "X-Title": "Spectre AI"
                },
                body: JSON.stringify({
                    "model": model,
                    "messages": [{ "role": "system", "content": systemPrompt }, ...messages]
                })
            });

            if (response.status === 429 || response.status >= 500) {
                lastError = `Model ${model} sibuk (status ${response.status})`;
                continue;
            }

            if (!response.ok) {
                lastError = `Model ${model} gagal (status ${response.status})`;
                continue;
            }

            const data = await response.json();
            const content = data?.choices?.[0]?.message?.content;

            if (!content) {
                lastError = `Model ${model} tidak memberi respons valid`;
                continue;
            }

            return res.status(200).json({ response: content, modelUsed: model });
        } catch (e) {
            lastError = `Model ${model} error: ${e.message}`;
            continue;
        }
    }

    return res.status(500).json({ error: "Semua server AI sedang sibuk. Coba lagi nanti. (" + lastError + ")" });
}
