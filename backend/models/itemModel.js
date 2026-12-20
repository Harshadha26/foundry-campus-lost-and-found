const db = require('../config/db');

const SORT_MAP = {
  recent: 'li.created_at DESC',
  oldest: 'li.created_at ASC',
  date_lost: 'li.date_lost DESC, li.created_at DESC',
  reward_desc: 'li.reward_amount DESC NULLS LAST, li.created_at DESC',
};

function formatPublicItem(row, viewerUserId = null) {
  const formatted = {
    id: row.id,
    item_name: row.item_name,
    category: row.category,
    description: row.description,
    image_url: row.image_url,
    lost_location: row.lost_location,
    date_lost:
      row.date_lost instanceof Date
        ? row.date_lost.toISOString().slice(0, 10)
        : String(row.date_lost).slice(0, 10),
    reward_amount:
      row.reward_amount !== null && row.reward_amount !== undefined
        ? Number(row.reward_amount)
        : null,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    owner_name: row.owner_name,
    owner_email: row.owner_email,
  };

  if (viewerUserId) {
    formatted.is_owner = row.user_id === viewerUserId;
  }

  return formatted;
}

async function listPublicItems({
  search = '',
  category = '',
  location = '',
  sort = 'recent',
  status = 'Active',
  limit = 100,
  viewerUserId = null,
}) {
  const conditions = [];
  const params = [];
  let idx = 1;

  if (status === 'Active' || status === 'Recovered') {
    conditions.push(`li.status = $${idx++}`);
    params.push(status);
  }

  if (category && category !== 'All') {
    conditions.push(`li.category = $${idx++}`);
    params.push(category);
  }

  if (location && location !== 'All') {
    conditions.push(`LOWER(li.lost_location) = LOWER($${idx++})`);
    params.push(location.trim());
  }

  if (search && search.trim()) {
    const pattern = `%${search.trim()}%`;
    conditions.push(
      `(li.item_name ILIKE $${idx} OR li.description ILIKE $${idx} OR li.lost_location ILIKE $${idx} OR li.category ILIKE $${idx} OR u.name ILIKE $${idx})`
    );
    params.push(pattern);
    idx += 1;
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderBy = SORT_MAP[sort] || SORT_MAP.recent;
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 200);
  params.push(safeLimit);

  const sql = `
    SELECT
      li.id,
      li.user_id,
      li.item_name,
      li.category,
      li.description,
      li.image_url,
      li.lost_location,
      li.date_lost,
      li.reward_amount,
      li.status,
      li.created_at,
      li.updated_at,
      u.name AS owner_name,
      u.email AS owner_email
    FROM lost_items li
    INNER JOIN users u ON u.id = li.user_id
    ${whereClause}
    ORDER BY ${orderBy}
    LIMIT $${idx}
  `;

  const result = await db.query(sql, params);
  return result.rows.map((row) => formatPublicItem(row, viewerUserId));
}

async function listLocations() {
  const result = await db.query(
    `SELECT DISTINCT lost_location
     FROM lost_items
     WHERE status = 'Active'
     ORDER BY lost_location ASC`
  );
  return result.rows.map((r) => r.lost_location);
}

async function getItemById(id, viewerUserId = null) {
  const result = await db.query(
    `SELECT
      li.id,
      li.user_id,
      li.item_name,
      li.category,
      li.description,
      li.image_url,
      li.lost_location,
      li.date_lost,
      li.reward_amount,
      li.status,
      li.created_at,
      li.updated_at,
      u.name AS owner_name,
      u.email AS owner_email
     FROM lost_items li
     INNER JOIN users u ON u.id = li.user_id
     WHERE li.id = $1`,
    [id]
  );
  const row = result.rows[0];
  return row ? formatPublicItem(row, viewerUserId) : null;
}

/**
 * Internal helper that includes user_id for ownership authorization checks.
 */
async function getRawItemById(id) {
  const result = await db.query(
    `SELECT id, user_id, image_url, status
     FROM lost_items
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function listByUser(userId) {
  const result = await db.query(
    `SELECT
      li.id,
      li.user_id,
      li.item_name,
      li.category,
      li.description,
      li.image_url,
      li.lost_location,
      li.date_lost,
      li.reward_amount,
      li.status,
      li.created_at,
      li.updated_at,
      u.name AS owner_name,
      u.email AS owner_email
     FROM lost_items li
     INNER JOIN users u ON u.id = li.user_id
     WHERE li.user_id = $1
     ORDER BY li.created_at DESC`,
    [userId]
  );
  return result.rows.map((row) => formatPublicItem(row, userId));
}

async function getStatsForUser(userId) {
  const result = await db.query(
    `SELECT
      COUNT(*)::int AS total_reports,
      COUNT(*) FILTER (WHERE status = 'Active')::int AS active_reports,
      COUNT(*) FILTER (WHERE status = 'Recovered')::int AS recovered_reports
     FROM lost_items
     WHERE user_id = $1`,
    [userId]
  );
  return result.rows[0] || {
    total_reports: 0,
    active_reports: 0,
    recovered_reports: 0,
  };
}

async function getPlatformStats() {
  const result = await db.query(
    `SELECT
      COUNT(*) FILTER (WHERE status = 'Active')::int AS active_lost_items,
      COUNT(*) FILTER (WHERE status = 'Recovered')::int AS recovered_items,
      COUNT(*) FILTER (WHERE status = 'Active' AND reward_amount IS NOT NULL AND reward_amount > 0)::int AS items_with_reward
     FROM lost_items`
  );
  return result.rows[0] || {
    active_lost_items: 0,
    recovered_items: 0,
    items_with_reward: 0,
  };
}

async function createItem({
  userId,
  itemName,
  category,
  description,
  imageUrl,
  lostLocation,
  dateLost,
  rewardAmount,
}) {
  const result = await db.query(
    `INSERT INTO lost_items
       (user_id, item_name, category, description, image_url, lost_location, date_lost, reward_amount, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Active')
     RETURNING id`,
    [
      userId,
      itemName.trim(),
      category,
      description.trim(),
      imageUrl,
      lostLocation.trim(),
      dateLost,
      rewardAmount,
    ]
  );
  return getItemById(result.rows[0].id, userId);
}

async function updateItem(id, userId, updates) {
  const fields = [];
  const params = [];
  let idx = 1;

  if (updates.itemName !== undefined) {
    fields.push(`item_name = $${idx++}`);
    params.push(updates.itemName.trim());
  }
  if (updates.category !== undefined) {
    fields.push(`category = $${idx++}`);
    params.push(updates.category);
  }
  if (updates.description !== undefined) {
    fields.push(`description = $${idx++}`);
    params.push(updates.description.trim());
  }
  if (updates.lostLocation !== undefined) {
    fields.push(`lost_location = $${idx++}`);
    params.push(updates.lostLocation.trim());
  }
  if (updates.dateLost !== undefined) {
    fields.push(`date_lost = $${idx++}`);
    params.push(updates.dateLost);
  }
  if (Object.prototype.hasOwnProperty.call(updates, 'rewardAmount')) {
    fields.push(`reward_amount = $${idx++}`);
    params.push(updates.rewardAmount);
  }
  if (updates.imageUrl !== undefined) {
    fields.push(`image_url = $${idx++}`);
    params.push(updates.imageUrl);
  }

  if (fields.length === 0) {
    return getItemById(id, userId);
  }

  params.push(id);
  await db.query(
    `UPDATE lost_items
     SET ${fields.join(', ')}, updated_at = NOW()
     WHERE id = $${idx}`,
    params
  );

  return getItemById(id, userId);
}

async function updateItemStatus(id, userId, status) {
  await db.query(
    `UPDATE lost_items
     SET status = $1, updated_at = NOW()
     WHERE id = $2`,
    [status, id]
  );
  return getItemById(id, userId);
}

async function deleteItem(id) {
  const result = await db.query(
    `DELETE FROM lost_items
     WHERE id = $1
     RETURNING id, image_url`,
    [id]
  );
  return result.rows[0] || null;
}

module.exports = {
  listPublicItems,
  listLocations,
  getItemById,
  getRawItemById,
  listByUser,
  getStatsForUser,
  getPlatformStats,
  createItem,
  updateItem,
  updateItemStatus,
  deleteItem,
};
