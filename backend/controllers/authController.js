const bcrypt = require('bcryptjs');
const userModel = require('../models/userModel');
const { AppError } = require('../utils/constants');
const {
  registerSchema,
  loginSchema,
  normalizeRegisterInput,
  normalizeLoginInput,
} = require('../utils/validators');
const { signAuthToken, setAuthCookie, clearAuthCookie } = require('../utils/token');

const BCRYPT_ROUNDS = 12;

function toSafeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    studentId: user.student_id,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}

async function register(req, res, next) {
  try {
    const parsed = registerSchema.parse(normalizeRegisterInput(req.body));

    // Check email & student ID uniqueness up front for clear field-level messages
    const existingEmail = await userModel.findByEmail(parsed.email);
    if (existingEmail) {
      return next(
        new AppError('An account with this email address already exists.', 409, {
          email: 'Email address is already registered.',
        })
      );
    }

    const existingStudent = await userModel.findByStudentId(parsed.studentId);
    if (existingStudent) {
      return next(
        new AppError('An account with this Student ID already exists.', 409, {
          studentId: 'Student ID is already registered.',
        })
      );
    }

    const passwordHash = await bcrypt.hash(parsed.password, BCRYPT_ROUNDS);
    const createdUser = await userModel.createUser({
      name: parsed.fullName,
      email: parsed.email,
      studentId: parsed.studentId,
      passwordHash,
    });

    return res.status(201).json({
      success: true,
      message: 'Account created successfully! Please log in with your Name, Student ID, and Password.',
      user: toSafeUser(createdUser),
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const parsed = loginSchema.parse(normalizeLoginInput(req.body));

    // Strictly verify Name + Student ID + Password against the exact registered account
    const user = await userModel.findForLogin(parsed.name, parsed.studentId);
    if (!user) {
      return next(
        new AppError('Invalid credentials. Please verify your Name, Student ID, and Password.', 401)
      );
    }

    const passwordValid = await bcrypt.compare(parsed.password, user.password_hash);
    if (!passwordValid) {
      return next(
        new AppError('Invalid credentials. Please verify your Name, Student ID, and Password.', 401)
      );
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      user: toSafeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res) {
  return res.status(200).json({
    success: true,
    user: toSafeUser(req.user),
  });
}

async function logout(_req, res) {
  clearAuthCookie(res);
  return res.status(200).json({
    success: true,
    message: 'You have been logged out successfully.',
  });
}

module.exports = {
  register,
  login,
  me,
  logout,
  toSafeUser,
};
