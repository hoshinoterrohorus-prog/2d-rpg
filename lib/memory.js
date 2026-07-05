import { sql } from "@vercel/postgres";

// Ambil N pesan terakhir milik user tertentu untuk persona tertentu,
// diurutkan dari lama ke baru supaya siap dikirim ke API AI sebagai riwayat.
export async function getHistory(userId, personaId, limit = 20) {
  const { rows } = await sql`
    SELECT role, content
    FROM chat_messages
    WHERE user_id = ${userId} AND persona_id = ${personaId}
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;
  return rows.reverse();
}

// Simpan satu pesan baru (dari user atau dari AI) ke histori.
export async function saveMessage(userId, personaId, role, content) {
  await sql`
    INSERT INTO chat_messages (user_id, persona_id, role, content)
    VALUES (${userId}, ${personaId}, ${role}, ${content})
  `;
}

// Hapus seluruh histori user untuk satu persona (fitur "reset ingatan").
export async function clearHistory(userId, personaId) {
  await sql`
    DELETE FROM chat_messages
    WHERE user_id = ${userId} AND persona_id = ${personaId}
  `;
}
