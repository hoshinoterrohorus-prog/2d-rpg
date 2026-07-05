export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).end();
    const { messages, systemPrompt } = req.body;

    // Model gratis OpenRouter (per Jul 2026). Slug free berubah-ubah seiring waktu,
    // jadi baris pertama pakai router otomatis "openrouter/free" yang selalu
    // mengarah ke model gratis yang sedang aktif — ini andalan utama.
    // Sisanya cadangan manual kalau router otomatis pun sedang penuh.
    const models = [
        "openrouter/free",
        "meta-llama/llama-3.3-70b-instruct:free",
        "google/gemma-3-27b-it:free",
        "qwen/qwen3-235b-a22b:free",
        "deepseek/deepseek-r1-distill-llama-70b:free",
        "nvidia/nemotron-nano-9b-v2:free"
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

            if (data.error) {
                lastError = `Model ${model}: ${data.error.message || JSON.stringify(data.error)}`;
                continue;
            }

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
