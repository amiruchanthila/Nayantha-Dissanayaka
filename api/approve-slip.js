import { sql } from './_db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const adminKey = req.headers['x-admin-key'];
  if (!process.env.ADMIN_SECRET_KEY || adminKey !== process.env.ADMIN_SECRET_KEY) {
    return res.status(401).json({ error: 'Unauthorized admin key' });
  }

  const { studentId, email, status = 'approved' } = req.body || {};
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  if (!studentId && !email) {
    return res.status(400).json({ error: 'Provide studentId or email' });
  }

  try {
    const rows = studentId
      ? await sql`
          UPDATE students
          SET payment_status = ${status}
          WHERE id = ${Number(studentId)}
          RETURNING id, full_name, email, batch, payment_status, slip_reference
        `
      : await sql`
          UPDATE students
          SET payment_status = ${status}
          WHERE email = ${String(email).trim().toLowerCase()}
          RETURNING id, full_name, email, batch, payment_status, slip_reference
        `;

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }

    return res.status(200).json({ ok: true, student: rows[0] });
  } catch (err) {
    return res.status(500).json({ error: 'Approval failed' });
  }
}
