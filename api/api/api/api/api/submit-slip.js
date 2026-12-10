import { sql, verifyToken, getBearerToken } from './_db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const payload = verifyToken(getBearerToken(req));
  if (!payload?.studentId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { slipReference } = req.body || {};
  if (!slipReference || String(slipReference).trim().length < 3) {
    return res.status(400).json({ error: 'Valid slip reference / receipt details required' });
  }

  try {
    const updated = await sql`
      UPDATE students
      SET slip_reference = ${String(slipReference).trim()}, payment_status = 'pending'
      WHERE id = ${payload.studentId}
      RETURNING id, full_name, email, batch, payment_status, slip_reference
    `;

    if (updated.length === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }

    return res.status(200).json({ ok: true, student: updated[0] });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to submit slip reference' });
  }
}
