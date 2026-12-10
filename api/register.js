import { sql, hashPassword, signToken } from './_db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { fullName, email, password, batch } = req.body || {};
  if (!fullName || !email || !password || !batch) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  try {
    const existing = await sql`SELECT id FROM students WHERE email = ${cleanEmail}`;
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const passwordHash = hashPassword(String(password));
    const inserted = await sql`
      INSERT INTO students (full_name, email, password_hash, batch, payment_status)
      VALUES (${String(fullName).trim()}, ${cleanEmail}, ${passwordHash}, ${String(batch).trim()}, 'pending')
      RETURNING id, full_name, email, batch, payment_status, slip_reference
    `;

    const student = inserted[0];
    const token = signToken({ studentId: student.id, email: student.email });

    return res.status(201).json({ token, student });
  } catch (err) {
    return res.status(500).json({ error: 'Registration failed' });
  }
}
