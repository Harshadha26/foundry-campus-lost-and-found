const { z } = require('zod');
const { CATEGORIES, ITEM_STATUSES, UUID_REGEX } = require('./constants');

const passwordSchema = z
  .string({ required_error: 'Password is required.' })
  .min(8, 'Password must be at least 8 characters long.')
  .max(72, 'Password must not exceed 72 characters.')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter.')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
  .regex(/[0-9]/, 'Password must include at least one number.');

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120, 'Full name is too long.'),
    email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(255),
    studentId: z
      .string()
      .trim()
      .min(2, 'Student ID must be at least 2 characters.')
      .max(60, 'Student ID is too long.')
      .regex(/^[A-Za-z0-9\-_/.]+$/, 'Student ID may only contain letters, numbers, and - _ / .'),
    password: passwordSchema,
    confirmPassword: z.string({ required_error: 'Please confirm your password.' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

const loginSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.').max(120),
  studentId: z.string().trim().min(1, 'Student ID is required.').max(60),
  password: z.string().min(1, 'Password is required.').max(72),
});

function parseRewardAmount(value) {
  if (value === undefined || value === null || value === '' || value === 'none' || value === 'null') {
    return null;
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0 || num > 1000000) {
    return 'INVALID';
  }
  if (num === 0) return null;
  return Math.round(num * 100) / 100;
}

const createItemSchema = z.object({
  itemName: z.string().trim().min(2, 'Item name must be at least 2 characters.').max(160, 'Item name is too long.'),
  category: z.enum(CATEGORIES, {
    errorMap: () => ({ message: 'Please select a valid category.' }),
  }),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters.')
    .max(2000, 'Description must not exceed 2000 characters.'),
  lostLocation: z
    .string()
    .trim()
    .min(2, 'Lost location must be at least 2 characters.')
    .max(160, 'Lost location is too long.'),
  dateLost: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Please provide a valid date (YYYY-MM-DD).')
    .refine((val) => {
      const parsed = new Date(`${val}T00:00:00Z`);
      if (Number.isNaN(parsed.getTime())) return false;
      const today = new Date();
      today.setUTCHours(23, 59, 59, 999);
      return parsed <= today;
    }, 'Date lost cannot be in the future.'),
  rewardAmount: z.any().optional().transform((val, ctx) => {
    const parsed = parseRewardAmount(val);
    if (parsed === 'INVALID') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Reward amount must be a valid positive number (up to 1,000,000).',
      });
      return z.NEVER;
    }
    return parsed;
  }),
});

const updateItemSchema = createItemSchema.partial();

const statusSchema = z.object({
  status: z.enum(ITEM_STATUSES, {
    errorMap: () => ({ message: 'Status must be either Active or Recovered.' }),
  }),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120).optional(),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(255).optional(),
}).refine((data) => data.name !== undefined || data.email !== undefined, {
  message: 'Provide at least a name or email to update.',
});

function isValidUuid(id) {
  return typeof id === 'string' && UUID_REGEX.test(id);
}

/**
 * Verifies magic bytes of uploaded image buffers so disguised files are rejected.
 */
function detectImageTypeFromBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: '.png' };
  }
  // WEBP: RIFF....WEBP
  const riff = buffer.slice(0, 4).toString('ascii');
  const webp = buffer.slice(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return { mime: 'image/webp', ext: '.webp' };
  }
  return null;
}

function normalizeRegisterInput(body = {}) {
  return {
    fullName: body.fullName ?? body.full_name ?? body.name,
    email: body.email,
    studentId: body.studentId ?? body.student_id,
    password: body.password,
    confirmPassword: body.confirmPassword ?? body.confirm_password,
  };
}

function normalizeLoginInput(body = {}) {
  return {
    name: body.name ?? body.fullName ?? body.full_name,
    studentId: body.studentId ?? body.student_id,
    password: body.password,
  };
}

function normalizeItemInput(body = {}) {
  const out = {};
  if (body.itemName !== undefined || body.item_name !== undefined) {
    out.itemName = body.itemName ?? body.item_name;
  }
  if (body.category !== undefined) {
    out.category = body.category;
  }
  if (body.description !== undefined) {
    out.description = body.description;
  }
  if (body.lostLocation !== undefined || body.lost_location !== undefined) {
    out.lostLocation = body.lostLocation ?? body.lost_location;
  }
  if (body.dateLost !== undefined || body.date_lost !== undefined) {
    out.dateLost = body.dateLost ?? body.date_lost;
  }
  if (body.rewardAmount !== undefined || body.reward_amount !== undefined) {
    out.rewardAmount = body.rewardAmount ?? body.reward_amount;
  }
  return out;
}

module.exports = {
  registerSchema,
  loginSchema,
  createItemSchema,
  updateItemSchema,
  statusSchema,
  updateProfileSchema,
  isValidUuid,
  detectImageTypeFromBuffer,
  normalizeRegisterInput,
  normalizeLoginInput,
  normalizeItemInput,
};
