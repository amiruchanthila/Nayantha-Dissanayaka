import { sql, verifyToken, getBearerToken } from './_db.js';

const PAID_LESSONS = [
  {
    id: 'chem-paid-01',
    title: 'Atomic Structure — Advanced Problems (Recording)',
    type: 'Recording',
    url: 'https://www.youtube.com/watch?v=YOUR_UNLISTED_VIDEO_ID'
  },
  {
    id: 'chem-tute-01',
    title: 'Chemical Bonding — Special Revision Tute',
    type: 'PDF / Notes',
    url: 'https://drive.google.com/file/d/YOUR_PROTECTED_FILE_ID/view'
  }
];

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const payload = verifyToken(getBearerToken(req));
  if (!payload?.studentId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const rows = await sql`
      SELECT id, full_name, batch, payment_status, slip_reference
      FROM students
      WHERE id = ${payload.studentId}
    `;

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const student = rows[0];
    if (student.payment_status !== 'approved') {
      return res.status(403).json({
        error: 'Slip not approved yet',
        student
      });
    }

    return res.status(200).json({
      student,
      lessons: PAID_LESSONS
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load paid lessons' });
  }
}
