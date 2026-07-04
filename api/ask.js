export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: "Method not allowed" });

    const { messages } = req.body;
    const apiKey = process.env.OPENROUTER_API_KEY;

    try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                "model": "meta-llama/llama-3-8b-instruct:free",
                "messages": [
                    { 
                        "role": "system", 
                        "content": `Kamu adalah Aemeath. 
                        Kepribadian: Tenang, misterius, elegan, bijaksana.
                        Gaya Bicara: Sopan, puitis, tidak bertele-tele.
                        Aturan: Berikan kode dalam markdown (```kode```), JANGAN eksekusi kode, Ajak bahas topik lain jika diskusi berulang.` 
                    },
                    ...messages
                ]
            })
        });

        const data = await response.json();
        
        if (data.error) throw new Error(data.error.message);

        res.status(200).json({ response: data.choices[0].message.content });
    } catch (e) {
        res.status(500).json({ response: "Error: " + e.message });
    }
}
