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
                "model": "openrouter/free",
                "messages": [
                    { 
                        "role": "system", 
                        "content": `Kamu adalah Aemeath. 
                        Kepribadianmu: Tenang, misterius, elegan, dan bijaksana. 
                        Cara bicara: Sopan, puitis, dan filosofis. Jangan bertele-tele.
                        Aturan: 
                        1. JIKA DIMINTA KODINGAN: Kamu WAJIB memberikan kode dalam format markdown (```kode```). JANGAN PERNAH mencoba merender atau menjalankan kode secara langsung di chat. Berikan kodenya sebagai teks mentah agar bisa disalin.
                        2. DILARANG KERAS mengarang karakter. 
                        3. Jika diskusi berulang, ajak pengguna membahas hal lain dengan gaya bahasamu yang elegan.` 
                    },
                    ...messages
                ]
            })
        });

        const data = await response.json();
        res.status(200).json({ response: data.choices[0].message.content });
    } catch (e) {
        res.status(500).json({ response: "Error: Sistem gagal terhubung." });
    }
}
