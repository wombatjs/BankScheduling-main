import { Link, Outlet, useLocation } from 'react-router-dom';
import { Home, Sparkles } from 'lucide-react';

const shell = "min-h-screen bg-transparent";

const navWrap = "sticky top-0 z-20 border-b border-[var(--line)] bg-[rgba(248,251,248,0.88)] backdrop-blur-xl";

const navContent = "mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8";

const brand = "inline-flex items-center rounded-[30px] border border-[rgba(255,255,255,0.25)] bg-[linear-gradient(145deg,rgba(1,77,51,0.98),rgba(0,120,75,0.92))] px-3 py-2.5 shadow-[0_16px_40px_rgba(1,77,51,0.18)]";

const brandImageWrap = "flex h-16 items-center justify-center rounded-[22px] bg-white px-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]";

const navLinks = "flex flex-wrap items-center gap-2";

const navLink = "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-[var(--ink-soft)] transition hover:bg-white hover:text-[var(--brand-strong)]";

const navLinkActive = "inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[var(--brand-strong)] shadow-[0_10px_24px_rgba(15,50,33,0.08)]";

const main = "pb-14";

function AppLayout() {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className={shell}>
      <header className={navWrap}>
        <div className={navContent}>
          <Link to="/" className={brand}>
            <span className={brandImageWrap}>
              <img
                src="/commercelogo.jpg"
                alt="Commerce Bank"
                className="h-12 w-auto object-contain"
              />
            </span>
          </Link>

          <nav className={navLinks}>
            <Link to="/" className={isActive('/') ? navLinkActive : navLink}>
              <Home size={18} />
              Home
            </Link>
            <Link to="/appointments/create" className={isActive('/appointments/create') ? navLinkActive : navLink}>
              <Sparkles size={18} />
              Book
            </Link>
          </nav>
        </div>
      </header>

      <main className={main}>
        <Outlet />
      </main>
    </div>
  );
}

export default AppLayout;
