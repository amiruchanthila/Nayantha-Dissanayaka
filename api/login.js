import { sql, verifyPassword, signToken } from './_db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const cleanEmail = String(email).trim().toLowerCase();

  try {
    const rows = await sql`
      SELECT id, full_name, email, password_hash, batch, payment_status, slip_reference
      FROM students
      WHERE email = ${cleanEmail}
    `;

    if (rows.length === 0 || !verifyPassword(String(password), rows[0].password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const row = rows[0];
    const student = {
      id: row.id,
      full_name: row.full_name,
      email: row.email,
      batch: row.batch,
      payment_status: row.payment_status,
      slip_reference: row.slip_reference
    };

    const token = signToken({ studentId: student.id, email: student.email });
    return res.status(200).json({ token, student });
  } catch (err) {
    return res.status(500).json({ error: 'Login failed' });
  }
}
