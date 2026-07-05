import { getServerSession } from "next-auth/next";
import { authOptions } from "./auth/[...nextauth]";
import { getHistory, clearHistory } from "../../lib/memory";

export default async function handler(req, res) {
  const session = await getServerSession(req, res, authOptions);
  if (!session?.user?.id) {
    return res.status(401).json({ error: "Belum login." });
  }
  const userId = session.user.id;

  if (req.method === "GET") {
    const { personaId } = req.query;
    if (!personaId) return res.status(400).json({ error: "personaId wajib diisi." });
    const history = await getHistory(userId, personaId, 50);
    return res.status(200).json({ history });
  }

  if (req.method === "DELETE") {
    const { personaId } = req.body;
    if (!personaId) return res.status(400).json({ error: "personaId wajib diisi." });
    await clearHistory(userId, personaId);
    return res.status(200).json({ ok: true });
  }

  return res.status(405).end();
}
