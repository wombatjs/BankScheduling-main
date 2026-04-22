import { FormEvent, useEffect, useState } from 'react';
import { LockKeyhole, ShieldCheck, UserRound } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { loginAdmin, isAdminAuthenticated } from '../lib/adminAuth';
import { button, card, errorBanner, input, label, page, pageTitle } from '../styles/shared';

type LoginState = {
  from?: string;
};

function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const redirectTarget = (location.state as LoginState | null)?.from ?? '/admin';

  useEffect(() => {
    if (isAdminAuthenticated()) {
      navigate('/admin', { replace: true });
    }
  }, [navigate]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!loginAdmin(username.trim(), password)) {
      setError('Incorrect admin username or password.');
      return;
    }

    setError(null);
    navigate(redirectTarget, { replace: true });
  };

  return (
    <div className={page}>
      <section className="mx-auto max-w-xl">
        <div className={card}>
          <div className="inline-flex rounded-[26px] bg-white px-4 py-3 shadow-[0_16px_32px_rgba(15,50,33,0.08)]">
            <img
              src="/commercelogo.jpg"
              alt="Commerce Bank"
              className="h-16 w-auto object-contain sm:h-20"
            />
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-[rgba(0,102,60,0.12)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--brand-strong)]">
            <ShieldCheck size={16} />
            Admin access
          </div>

          <h1 className={pageTitle + ' mt-5'}>Sign in to manage bank scheduling.</h1>
          <p className="mt-3 text-base leading-7 text-[var(--ink-soft)]">
            This area is restricted to internal admins and controls appointment visibility, branch
            hours, and topic availability by branch.
          </p>

          {error && <div className={errorBanner + ' mt-6'}>{error}</div>}

          <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="admin-username" className={label}>
                Username
              </label>
              <div className="relative">
                <UserRound size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--brand)]" />
                <input
                  id="admin-username"
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  className={input + ' pl-11'}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className={label}>
                Password
              </label>
              <div className="relative">
                <LockKeyhole size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--brand)]" />
                <input
                  id="admin-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className={input + ' pl-11'}
                  autoComplete="current-password"
                  required
                />
              </div>
            </div>

            <button type="submit" className={button + ' w-full'}>
              Sign In
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

export default AdminLogin;
