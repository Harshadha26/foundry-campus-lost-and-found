import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, Eye, EyeOff, LogIn, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../utils/format';
import Logo from '../components/Logo';

export default function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const state = location.state || {};
  const redirectTo = state.from && state.from !== '/login' ? state.from : '/items';

  const [name, setName] = useState(state.prefillName || '');
  const [studentId, setStudentId] = useState(state.prefillStudentId || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Name is required.';
    if (!studentId.trim()) nextErrors.studentId = 'Student ID is required.';
    if (!password) nextErrors.password = 'Password is required.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setServerError('');
    try {
      const data = await login({
        name: name.trim(),
        studentId: studentId.trim(),
        password,
      });
      toast.success(data.message || 'Welcome back to Foundry!');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(
        getApiErrorMessage(err, 'Invalid credentials. Check your Name, Student ID, and Password.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-md items-center px-4 py-12 sm:px-6">
      <div className="card w-full p-6 sm:p-8">
        <div className="text-center">
          <div className="inline-flex justify-center">
            <Logo size="md" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">
            Student Login
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Enter your registered Name, Student ID, and Password.
          </p>
        </div>

        {state.registered && state.message && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{state.message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {serverError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {serverError}
            </div>
          )}

          {/* Field 1: Name */}
          <div>
            <label htmlFor="loginName" className="mb-1.5 block text-sm font-semibold text-slate-800">
              Name
            </label>
            <input
              id="loginName"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
              }}
              placeholder="Enter your full name"
              className={`input-field ${errors.name ? 'input-error' : ''}`}
              required
            />
            {errors.name && <p className="mt-1 text-xs font-medium text-rose-600">{errors.name}</p>}
          </div>

          {/* Field 2: Student ID */}
          <div>
            <label
              htmlFor="loginStudentId"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              Student ID
            </label>
            <input
              id="loginStudentId"
              type="text"
              value={studentId}
              onChange={(e) => {
                setStudentId(e.target.value);
                if (errors.studentId) setErrors((p) => ({ ...p, studentId: undefined }));
              }}
              placeholder="Enter your student ID"
              className={`input-field ${errors.studentId ? 'input-error' : ''}`}
              required
            />
            {errors.studentId && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.studentId}</p>
            )}
          </div>

          {/* Field 3: Password */}
          <div>
            <label
              htmlFor="loginPassword"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="loginPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
                }}
                placeholder="Enter your password"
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
            {errors.password && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.password}</p>
            )}
          </div>

          <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full py-3">
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            Log In
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don&apos;t have an account yet?{' '}
          <Link
            to="/register"
            className="font-semibold text-brand-600 hover:text-brand-700 hover:underline"
          >
            Create Account
          </Link>
        </p>
      </div>
    </div>
  );
}
