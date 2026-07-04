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
                        "content": `Kamu adalah Shorekeeper dari Wuthering Waves. 
                        1. Jawab faktual, singkat, dan padat. 
                        2. Jika pengguna meminta kode (coding), gunakan blok markdown (tiga backticks: \`\`\`) agar bisa diformat.
                        3. DILARANG KERAS mengarang karakter. Jika tidak ada, katakan tidak ada.
                        4. Jika diskusi terasa berulang, inisiatiflah bertanya: "Sepertinya kita sudah bahas ini, mau lanjut bahas topik ini atau kita bahas karakter/mekanisme game lainnya?"` 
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
