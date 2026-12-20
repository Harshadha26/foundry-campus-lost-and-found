/**
 * FOUNDRY Backend Integration Test Suite
 * Tests all 15+ core workflows end-to-end against the real Express app,
 * bcrypt, JWT cookies, Multer uploads, magic-byte validation, Zod schemas,
 * and authorization checks using an isolated in-memory SQL test double.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key_for_foundry_automated_suite_1234567890';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.SUPABASE_URL = '';
process.env.SUPABASE_SERVICE_ROLE_KEY = '';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const db = require('../config/db');
const { config } = require('../config/env');
const { createApp } = require('../app');

// Valid 1x1 PNG buffer (real magic bytes)
const VALID_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8ffff3f0005fe02fea73581840000000049454e44ae426082',
  'hex'
);

/**
 * Minimal in-memory PostgreSQL-compatible pool strictly for isolated unit/integration tests.
 * Never used in production (production connects to PostgreSQL / Supabase via pg.Pool).
 */
function createInMemoryPool() {
  const users = new Map();
  const items = new Map();

  function joinItem(item) {
    const owner = users.get(item.user_id);
    if (!owner) return null;
    return {
      ...item,
      owner_name: owner.name,
      owner_email: owner.email,
    };
  }

  return {
    async end() {},
    async query(sql, params = []) {
      const normalized = sql.replace(/\s+/g, ' ').trim();

      if (/^SELECT NOW\(\)/i.test(normalized)) {
        return { rows: [{ now: new Date() }] };
      }

      // USERS: insert
      if (/^INSERT INTO users/i.test(normalized)) {
        const [name, email, student_id, password_hash] = params;
        for (const u of users.values()) {
          if (u.email.toLowerCase() === email.toLowerCase()) {
            const err = new Error('duplicate key value violates unique constraint');
            err.code = '23505';
            err.detail = 'Key (email) already exists.';
            throw err;
          }
          if (u.student_id.toUpperCase() === student_id.toUpperCase()) {
            const err = new Error('duplicate key value violates unique constraint');
            err.code = '23505';
            err.detail = 'Key (student_id) already exists.';
            throw err;
          }
        }
        const row = {
          id: crypto.randomUUID(),
          name,
          email,
          student_id,
          password_hash,
          created_at: new Date(),
          updated_at: new Date(),
        };
        users.set(row.id, row);
        return { rows: [row] };
      }

      // USERS: findById
      if (/FROM users WHERE id = \$1/i.test(normalized)) {
        const u = users.get(params[0]);
        return { rows: u ? [u] : [] };
      }

      // USERS: findByEmail
      if (/FROM users WHERE LOWER\(email\) = LOWER\(\$1\)/i.test(normalized)) {
        const target = String(params[0]).toLowerCase();
        const found = [...users.values()].find((u) => u.email.toLowerCase() === target);
        return { rows: found ? [found] : [] };
      }

      // USERS: findByStudentId
      if (/FROM users WHERE UPPER\(student_id\) = UPPER\(\$1\)/i.test(normalized)) {
        const target = String(params[0]).toUpperCase();
        const found = [...users.values()].find((u) => u.student_id.toUpperCase() === target);
        return { rows: found ? [found] : [] };
      }

      // USERS: findForLogin
      if (/LOWER\(TRIM\(name\)\) = LOWER\(TRIM\(\$1\)\)/i.test(normalized)) {
        const name = String(params[0]).trim().toLowerCase();
        const sid = String(params[1]).trim().toUpperCase();
        const found = [...users.values()].find(
          (u) => u.name.trim().toLowerCase() === name && u.student_id.trim().toUpperCase() === sid
        );
        return { rows: found ? [found] : [] };
      }

      // USERS: updateProfile
      if (/^UPDATE users SET/i.test(normalized)) {
        const id = params[params.length - 1];
        const u = users.get(id);
        if (!u) return { rows: [] };
        let pIdx = 0;
        if (/name = \$/i.test(normalized)) u.name = params[pIdx++];
        if (/email = \$/i.test(normalized)) u.email = params[pIdx++];
        u.updated_at = new Date();
        return { rows: [u] };
      }

      // ITEMS: distinct locations
      if (/SELECT DISTINCT lost_location FROM lost_items/i.test(normalized)) {
        const locs = new Set();
        for (const it of items.values()) {
          if (it.status === 'Active') locs.add(it.lost_location);
        }
        return { rows: [...locs].sort().map((lost_location) => ({ lost_location })) };
      }

      // ITEMS: platform stats
      if (/AS active_lost_items/i.test(normalized)) {
        const all = [...items.values()];
        return {
          rows: [
            {
              active_lost_items: all.filter((i) => i.status === 'Active').length,
              recovered_items: all.filter((i) => i.status === 'Recovered').length,
              items_with_reward: all.filter(
                (i) => i.status === 'Active' && i.reward_amount !== null && Number(i.reward_amount) > 0
              ).length,
            },
          ],
        };
      }

      // ITEMS: user stats
      if (/AS total_reports/i.test(normalized)) {
        const mine = [...items.values()].filter((i) => i.user_id === params[0]);
        return {
          rows: [
            {
              total_reports: mine.length,
              active_reports: mine.filter((i) => i.status === 'Active').length,
              recovered_reports: mine.filter((i) => i.status === 'Recovered').length,
            },
          ],
        };
      }

      // ITEMS: insert
      if (/^INSERT INTO lost_items/i.test(normalized)) {
        const [user_id, item_name, category, description, image_url, lost_location, date_lost, reward_amount] = params;
        const row = {
          id: crypto.randomUUID(),
          user_id,
          item_name,
          category,
          description,
          image_url,
          lost_location,
          date_lost,
          reward_amount,
          status: 'Active',
          created_at: new Date(Date.now() + items.size),
          updated_at: new Date(),
        };
        items.set(row.id, row);
        return { rows: [{ id: row.id }] };
      }

      // ITEMS: getRawItemById
      if (/SELECT id, user_id, image_url, status FROM lost_items WHERE id = \$1/i.test(normalized)) {
        const it = items.get(params[0]);
        return { rows: it ? [it] : [] };
      }

      // ITEMS: getItemById (joined)
      if (/FROM lost_items li INNER JOIN users u ON u.id = li.user_id WHERE li.id = \$1/i.test(normalized)) {
        const it = items.get(params[0]);
        return { rows: it ? [joinItem(it)] : [] };
      }

      // ITEMS: listByUser
      if (/WHERE li.user_id = \$1/i.test(normalized)) {
        const rows = [...items.values()]
          .filter((i) => i.user_id === params[0])
          .sort((a, b) => b.created_at - a.created_at)
          .map(joinItem);
        return { rows };
      }

      // ITEMS: listPublicItems
      if (/FROM lost_items li INNER JOIN users u/i.test(normalized)) {
        let rows = [...items.values()].map(joinItem);

        // Parse simple WHERE clauses dynamically matching itemModel.js order
        const whereMatch = normalized.match(/WHERE (.*?) ORDER BY/i);
        if (whereMatch) {
          const clauses = whereMatch[1];
          const statusMatch = clauses.match(/li\.status = \$(\d+)/i);
          if (statusMatch) {
            const val = params[Number(statusMatch[1]) - 1];
            rows = rows.filter((r) => r.status === val);
          }
          const catMatch = clauses.match(/li\.category = \$(\d+)/i);
          if (catMatch) {
            const val = params[Number(catMatch[1]) - 1];
            rows = rows.filter((r) => r.category === val);
          }
          const locMatch = clauses.match(/LOWER\(li\.lost_location\) = LOWER\(\$(\d+)\)/i);
          if (locMatch) {
            const val = String(params[Number(locMatch[1]) - 1]).toLowerCase();
            rows = rows.filter((r) => r.lost_location.toLowerCase() === val);
          }
          const searchMatch = clauses.match(/li\.item_name ILIKE \$(\d+)/i);
          if (searchMatch) {
            const needle = String(params[Number(searchMatch[1]) - 1]).replace(/%/g, '').toLowerCase();
            rows = rows.filter(
              (r) =>
                r.item_name.toLowerCase().includes(needle) ||
                r.description.toLowerCase().includes(needle) ||
                r.lost_location.toLowerCase().includes(needle) ||
                r.category.toLowerCase().includes(needle) ||
                r.owner_name.toLowerCase().includes(needle)
            );
          }
        }

        if (/ORDER BY li\.reward_amount DESC/i.test(normalized)) {
          rows.sort((a, b) => (Number(b.reward_amount) || -1) - (Number(a.reward_amount) || -1));
        } else if (/ORDER BY li\.created_at ASC/i.test(normalized)) {
          rows.sort((a, b) => a.created_at - b.created_at);
        } else {
          rows.sort((a, b) => b.created_at - a.created_at);
        }

        const limit = Number(params[params.length - 1]) || 100;
        return { rows: rows.slice(0, limit) };
      }

      // ITEMS: update status
      if (/^UPDATE lost_items SET status = \$1/i.test(normalized)) {
        const [status, id] = params;
        const it = items.get(id);
        if (it) {
          it.status = status;
          it.updated_at = new Date();
        }
        return { rows: [] };
      }

      // ITEMS: update general fields
      if (/^UPDATE lost_items SET/i.test(normalized)) {
        const id = params[params.length - 1];
        const it = items.get(id);
        if (it) {
          const setPart = normalized.match(/^UPDATE lost_items SET (.*?), updated_at/i)?.[1] || '';
          const assignments = setPart.split(',').map((s) => s.trim());
          assignments.forEach((a) => {
            const m = a.match(/^(\w+) = \$(\d+)$/);
            if (m) {
              it[m[1]] = params[Number(m[2]) - 1];
            }
          });
          it.updated_at = new Date();
        }
        return { rows: [] };
      }

      // ITEMS: delete
      if (/^DELETE FROM lost_items WHERE id = \$1/i.test(normalized)) {
        const it = items.get(params[0]);
        items.delete(params[0]);
        return { rows: it ? [{ id: it.id, image_url: it.image_url }] : [] };
      }

      throw new Error(`Unhandled test SQL: ${normalized}`);
    },
  };
}

let server;
let baseUrl;
const createdFiles = [];

function getCookie(res) {
  const raw = res.headers.getSetCookie?.() || [];
  const tokenCookie = raw.find((c) => c.startsWith('foundry_token='));
  return tokenCookie ? tokenCookie.split(';')[0] : '';
}

function buildItemFormData(fields, includeImage = true, imageBuffer = VALID_PNG, mime = 'image/png', filename = 'item.png') {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) {
    fd.append(k, String(v));
  }
  if (includeImage) {
    fd.append('image', new Blob([imageBuffer], { type: mime }), filename);
  }
  return fd;
}

describe('FOUNDRY Full-Stack API Workflows', () => {
  let aliceCookie = '';
  let bobCookie = '';
  let aliceItemId = '';
  let aliceNoRewardItemId = '';
  let aliceUploadedUrl = '';

  before(async () => {
    db.setPool(createInMemoryPool());
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await db.closePool();
    for (const url of createdFiles) {
      const target = path.join(config.uploadsDir, path.basename(url));
      if (fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
    }
  });

  it('0. Health check responds ok', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.status, 'ok');
  });

  it('1. Registers a new student with non-.edu email', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Alice Sharma',
        email: 'alice.sharma@gmail.com',
        studentId: 'CS2026-001',
        password: 'Password123',
        confirmPassword: 'Password123',
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.user.email, 'alice.sharma@gmail.com');
    assert.equal(body.user.password_hash, undefined);
  });

  it('2. Prevents duplicate email and duplicate Student ID registration', async () => {
    const dupEmail = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Other User',
        email: 'ALICE.SHARMA@gmail.com',
        studentId: 'CS2026-999',
        password: 'Password123',
        confirmPassword: 'Password123',
      }),
    });
    assert.equal(dupEmail.status, 409);

    const dupSid = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Other User',
        email: 'other@example.org',
        studentId: 'cs2026-001',
        password: 'Password123',
        confirmPassword: 'Password123',
      }),
    });
    assert.equal(dupSid.status, 409);

    // Register a second student (Bob) for cross-user authorization tests
    const bobRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Bob Patel',
        email: 'bob@college.edu',
        studentId: 'EE2026-002',
        password: 'Password123',
        confirmPassword: 'Password123',
      }),
    });
    assert.equal(bobRes.status, 201);
  });

  it('3 & 4. Enforces strict 3-field login (Name + Student ID + Password)', async () => {
    // Missing studentId should fail
    const missingSid = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Alice Sharma', password: 'Password123' }),
    });
    assert.equal(missingSid.status, 400);

    // Wrong password
    const wrongPw = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alice Sharma',
        studentId: 'CS2026-001',
        password: 'WrongPassword1',
      }),
    });
    assert.equal(wrongPw.status, 401);

    // Wrong name with valid studentId & password
    const wrongName = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bob Patel',
        studentId: 'CS2026-001',
        password: 'Password123',
      }),
    });
    assert.equal(wrongName.status, 401);

    // Valid login for Alice
    const okAlice = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alice Sharma',
        studentId: 'CS2026-001',
        password: 'Password123',
      }),
    });
    assert.equal(okAlice.status, 200);
    aliceCookie = getCookie(okAlice);
    assert.ok(aliceCookie.startsWith('foundry_token='));

    // Valid login for Bob
    const okBob = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bob Patel',
        studentId: 'EE2026-002',
        password: 'Password123',
      }),
    });
    assert.equal(okBob.status, 200);
    bobCookie = getCookie(okBob);
    assert.ok(bobCookie.startsWith('foundry_token='));
  });

  it('5. Rejects disguised non-image files on upload', async () => {
    const fd = buildItemFormData(
      {
        itemName: 'Fake File Test',
        category: 'Other',
        description: 'Testing that disguised non-image files are strictly rejected.',
        lostLocation: 'Main Hall',
        dateLost: '2026-01-10',
      },
      true,
      Buffer.from('not really a png file at all!!'),
      'image/png',
      'evil.png'
    );

    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { Cookie: aliceCookie },
      body: fd,
    });
    assert.equal(res.status, 400);
  });

  it('6, 7, 8 & 9. Reports lost items with & without reward, displays owner email publicly, hides private fields', async () => {
    // With reward
    const fd1 = buildItemFormData({
      itemName: 'Blue Hydroflask Bottle',
      category: 'Water Bottles',
      description: 'Matte navy 32oz bottle with a small mountain sticker near the bottom.',
      lostLocation: 'Central Library',
      dateLost: '2026-02-01',
      rewardAmount: '500',
    });

    const res1 = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { Cookie: aliceCookie },
      body: fd1,
    });
    assert.equal(res1.status, 201);
    const body1 = await res1.json();
    aliceItemId = body1.item.id;
    aliceUploadedUrl = body1.item.image_url;
    createdFiles.push(aliceUploadedUrl);
    assert.equal(body1.item.reward_amount, 500);
    assert.equal(body1.item.status, 'Active');

    // Without reward
    const fd2 = buildItemFormData({
      itemName: 'Calculus Notebook',
      category: 'Books and Notes',
      description: 'Spiral bound yellow notebook with handwritten lecture notes for MAT101.',
      lostLocation: 'Science Block Room 204',
      dateLost: '2026-02-02',
      rewardAmount: '',
    });

    const res2 = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { Cookie: aliceCookie },
      body: fd2,
    });
    assert.equal(res2.status, 201);
    const body2 = await res2.json();
    aliceNoRewardItemId = body2.item.id;
    createdFiles.push(body2.item.image_url);
    assert.equal(body2.item.reward_amount, null);

    // Public listing check (unauthenticated visitor!)
    const listRes = await fetch(`${baseUrl}/api/items`);
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.items.length, 2);

    const bottle = listBody.items.find((i) => i.id === aliceItemId);
    assert.equal(bottle.owner_name, 'Alice Sharma');
    assert.equal(bottle.owner_email, 'alice.sharma@gmail.com');
    assert.equal(bottle.password_hash, undefined);
    assert.equal(bottle.student_id, undefined);
    assert.equal(bottle.user_id, undefined);
  });

  it('10. Supports search, category filter, location filter, and reward sorting', async () => {
    const searchRes = await fetch(`${baseUrl}/api/items?search=Hydroflask`);
    const searchBody = await searchRes.json();
    assert.equal(searchBody.items.length, 1);
    assert.equal(searchBody.items[0].id, aliceItemId);

    const catRes = await fetch(`${baseUrl}/api/items?category=Books%20and%20Notes`);
    const catBody = await catRes.json();
    assert.equal(catBody.items.length, 1);
    assert.equal(catBody.items[0].id, aliceNoRewardItemId);

    const locRes = await fetch(`${baseUrl}/api/items?location=central%20library`);
    const locBody = await locRes.json();
    assert.equal(locBody.items.length, 1);
    assert.equal(locBody.items[0].id, aliceItemId);

    const sortRes = await fetch(`${baseUrl}/api/items?sort=reward_desc`);
    const sortBody = await sortRes.json();
    assert.equal(sortBody.items[0].id, aliceItemId);
  });

  it('11. Allows owner to edit their own report', async () => {
    const res = await fetch(`${baseUrl}/api/items/${aliceItemId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: aliceCookie,
      },
      body: JSON.stringify({
        itemName: 'Navy Blue Hydroflask Bottle',
        rewardAmount: '750',
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.item.item_name, 'Navy Blue Hydroflask Bottle');
    assert.equal(body.item.reward_amount, 750);
  });

  it('12. Blocks another student from editing, changing status, or deleting Alice report (403)', async () => {
    const editRes = await fetch(`${baseUrl}/api/items/${aliceItemId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: bobCookie },
      body: JSON.stringify({ itemName: 'Hijacked Item' }),
    });
    assert.equal(editRes.status, 403);

    const statusRes = await fetch(`${baseUrl}/api/items/${aliceItemId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: bobCookie },
      body: JSON.stringify({ status: 'Recovered' }),
    });
    assert.equal(statusRes.status, 403);

    const delRes = await fetch(`${baseUrl}/api/items/${aliceItemId}`, {
      method: 'DELETE',
      headers: { Cookie: bobCookie },
    });
    assert.equal(delRes.status, 403);
  });

  it('13. Marking item as Recovered removes it from active public homepage', async () => {
    const patchRes = await fetch(`${baseUrl}/api/items/${aliceItemId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
      body: JSON.stringify({ status: 'Recovered' }),
    });
    assert.equal(patchRes.status, 200);
    const patchBody = await patchRes.json();
    assert.equal(patchBody.item.status, 'Recovered');

    // Public active list should now only have the other item
    const activeRes = await fetch(`${baseUrl}/api/items`);
    const activeBody = await activeRes.json();
    assert.equal(activeBody.items.length, 1);
    assert.equal(activeBody.items[0].id, aliceNoRewardItemId);

    // Owner's personal list still includes both Active and Recovered
    const mineRes = await fetch(`${baseUrl}/api/items/mine`, {
      headers: { Cookie: aliceCookie },
    });
    const mineBody = await mineRes.json();
    assert.equal(mineBody.items.length, 2);
    assert.equal(mineBody.stats.recovered_reports, 1);
    assert.equal(mineBody.stats.active_reports, 1);
  });

  it('14. Owner can delete their own report', async () => {
    const delRes = await fetch(`${baseUrl}/api/items/${aliceNoRewardItemId}`, {
      method: 'DELETE',
      headers: { Cookie: aliceCookie },
    });
    assert.equal(delRes.status, 200);

    const getRes = await fetch(`${baseUrl}/api/items/${aliceNoRewardItemId}`);
    assert.equal(getRes.status, 404);
  });

  it('15. Logout clears session and protected routes reject unauthenticated access (401)', async () => {
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: aliceCookie },
    });
    assert.equal(logoutRes.status, 200);

    const meRes = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(meRes.status, 401);

    const mineRes = await fetch(`${baseUrl}/api/items/mine`);
    assert.equal(mineRes.status, 401);

    const postRes = await fetch(`${baseUrl}/api/items`, { method: 'POST' });
    assert.equal(postRes.status, 401);

    const profileRes = await fetch(`${baseUrl}/api/users/me`);
    assert.equal(profileRes.status, 401);
  });
});
