import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, Eye, EyeOff, CheckCircle2, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage, getApiFieldErrors } from '../utils/format';
import Logo from '../components/Logo';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function RegisterPage() {
  const { register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    studentId: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (serverError) setServerError('');
  };

  const passwordChecks = [
    { label: 'At least 8 characters', ok: form.password.length >= 8 },
    { label: 'One uppercase letter', ok: /[A-Z]/.test(form.password) },
    { label: 'One lowercase letter', ok: /[a-z]/.test(form.password) },
    { label: 'One number', ok: /[0-9]/.test(form.password) },
  ];

  const validate = () => {
    const next = {};
    if (form.fullName.trim().length < 2) {
      next.fullName = 'Full name must be at least 2 characters.';
    }
    if (!form.email.trim()) {
      next.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(form.email.trim())) {
      next.email = 'Please enter a valid email address (e.g., name@gmail.com or name@college.edu).';
    }
    if (form.studentId.trim().length < 2) {
      next.studentId = 'Student ID is required.';
    } else if (!/^[A-Za-z0-9\-_/.]+$/.test(form.studentId.trim())) {
      next.studentId = 'Student ID may only contain letters, numbers, and - _ / .';
    }
    if (!passwordChecks.every((c) => c.ok)) {
      next.password = 'Password must meet all security requirements below.';
    }
    if (form.password !== form.confirmPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setServerError('');
    try {
      const res = await register({
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        studentId: form.studentId.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });

      toast.success(res.message || 'Account created successfully! Please log in.');
      navigate('/login', {
        replace: true,
        state: {
          registered: true,
          message:
            'Registration successful! Log in below using your Name, Student ID, and Password.',
          prefillName: form.fullName.trim(),
          prefillStudentId: form.studentId.trim(),
        },
      });
    } catch (err) {
      const fieldErrors = getApiFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      }
      setServerError(getApiErrorMessage(err, 'Registration failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-lg items-center px-4 py-12 sm:px-6">
      <div className="card w-full p-6 sm:p-8">
        <div className="text-center">
          <div className="inline-flex justify-center">
            <Logo size="md" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">
            Create Student Account
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Join Foundry to report lost items and let finders reach you directly.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
          {serverError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {serverError}
            </div>
          )}

          {/* 1. Full Name */}
          <div>
            <label htmlFor="fullName" className="mb-1.5 block text-sm font-semibold text-slate-800">
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              autoComplete="name"
              value={form.fullName}
              onChange={(e) => updateField('fullName', e.target.value)}
              placeholder="e.g., Priya Nair"
              className={`input-field ${errors.fullName ? 'input-error' : ''}`}
              required
            />
            {errors.fullName && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.fullName}</p>
            )}
          </div>

          {/* 2. Email ID */}
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-slate-800">
              Email ID
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              placeholder="you@example.com"
              className={`input-field ${errors.email ? 'input-error' : ''}`}
              required
            />
            <p className="mt-1 text-xs text-slate-500">
              Any valid email (.com, .org, .edu, etc.) — displayed on your lost-item reports so
              finders can contact you.
            </p>
            {errors.email && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.email}</p>
            )}
          </div>

          {/* 3. Student ID */}
          <div>
            <label htmlFor="studentId" className="mb-1.5 block text-sm font-semibold text-slate-800">
              Student ID
            </label>
            <input
              id="studentId"
              type="text"
              value={form.studentId}
              onChange={(e) => updateField('studentId', e.target.value)}
              placeholder="e.g., CS2025-042"
              className={`input-field ${errors.studentId ? 'input-error' : ''}`}
              required
            />
            {errors.studentId && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.studentId}</p>
            )}
          </div>

          {/* 4. Password */}
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-slate-800">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                placeholder="Create a strong password"
                className={`input-field pr-10 ${errors.password ? 'input-error' : ''}`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <ul className="mt-2 grid grid-cols-2 gap-1.5">
              {passwordChecks.map((check) => (
                <li
                  key={check.label}
                  className={`flex items-center gap-1.5 text-xs ${
                    check.ok ? 'font-medium text-emerald-600' : 'text-slate-400'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  {check.label}
                </li>
              ))}
            </ul>
            {errors.password && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.password}</p>
            )}
          </div>

          {/* 5. Confirm Password */}
          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(e) => updateField('confirmPassword', e.target.value)}
                placeholder="Re-enter your password"
                className={`input-field pr-10 ${errors.confirmPassword ? 'input-error' : ''}`}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirm((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.confirmPassword}</p>
            )}
          </div>

          <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full py-3">
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            Create Account
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700 hover:underline">
            Log in here
          </Link>
        </p>
      </div>
    </div>
  );
}
