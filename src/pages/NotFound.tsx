import { Home } from 'lucide-react';
import { Link } from 'react-router-dom';
import { button, card, page } from '../styles/shared';

function NotFound() {
  return (
    <div className={page}>
      <div className={card + " mx-auto mt-10 max-w-2xl text-center"}>
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[rgba(0,102,60,0.1)] text-[var(--brand)]">
          <Home size={32} />
        </div>
        <p className="mt-6 text-sm font-semibold uppercase tracking-[0.18em] text-[var(--brand-strong)]">404</p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-[var(--ink-strong)]">Page not found</h1>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-[var(--ink-soft)]">
          The page you requested is not part of the booking flow. Head back to the homepage to
          reserve a branch appointment.
        </p>
        <Link to="/" className={button + " mt-8"}>
          <Home size={18} />
          Return Home
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
