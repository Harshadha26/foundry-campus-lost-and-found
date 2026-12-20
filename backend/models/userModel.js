const db = require('../config/db');

async function createUser({ name, email, studentId, passwordHash }) {
  const result = await db.query(
    `INSERT INTO users (name, email, student_id, password_hash)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, student_id, created_at, updated_at`,
    [name.trim(), email.trim().toLowerCase(), studentId.trim(), passwordHash]
  );
  return result.rows[0];
}

async function findById(id) {
  const result = await db.query(
    `SELECT id, name, email, student_id, created_at, updated_at
     FROM users
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function findByEmail(email) {
  const result = await db.query(
    `SELECT id, name, email, student_id, created_at, updated_at
     FROM users
     WHERE LOWER(email) = LOWER($1)`,
    [email.trim()]
  );
  return result.rows[0] || null;
}

async function findByStudentId(studentId) {
  const result = await db.query(
    `SELECT id, name, email, student_id, created_at, updated_at
     FROM users
     WHERE UPPER(student_id) = UPPER($1)`,
    [studentId.trim()]
  );
  return result.rows[0] || null;
}

/**
 * Login verification: strictly matches BOTH Name and Student ID.
 * Returns password_hash for bcrypt verification inside the controller.
 */
async function findForLogin(name, studentId) {
  const result = await db.query(
    `SELECT id, name, email, student_id, password_hash, created_at, updated_at
     FROM users
     WHERE LOWER(TRIM(name)) = LOWER(TRIM($1))
       AND UPPER(TRIM(student_id)) = UPPER(TRIM($2))`,
    [name, studentId]
  );
  return result.rows[0] || null;
}

async function updateProfile(id, { name, email }) {
  const fields = [];
  const values = [];
  let idx = 1;

  if (name !== undefined) {
    fields.push(`name = $${idx++}`);
    values.push(name.trim());
  }
  if (email !== undefined) {
    fields.push(`email = $${idx++}`);
    values.push(email.trim().toLowerCase());
  }

  values.push(id);

  const result = await db.query(
    `UPDATE users
     SET ${fields.join(', ')}, updated_at = NOW()
     WHERE id = $${idx}
     RETURNING id, name, email, student_id, created_at, updated_at`,
    values
  );
  return result.rows[0] || null;
}

module.exports = {
  createUser,
  findById,
  findByEmail,
  findByStudentId,
  findForLogin,
  updateProfile,
};
