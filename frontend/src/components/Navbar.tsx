import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
    isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:text-slate-900"
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  function handleLogout() {
    logout();
    setOpen(false);
    navigate("/login", { replace: true });
  }

  const links = (
    <>
      <NavLink to="/" end className={linkClass} onClick={() => setOpen(false)}>
        Events
      </NavLink>
      <NavLink to="/bookings" className={linkClass} onClick={() => setOpen(false)}>
        My Bookings
      </NavLink>
      {user?.role === "admin" && (
        <NavLink to="/admin" className={linkClass} onClick={() => setOpen(false)}>
          Admin
        </NavLink>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="text-lg font-bold tracking-tight text-indigo-800">
          Ticket Booking
        </Link>

        {user ? (
          <>
            {/* Desktop */}
            <nav className="hidden items-center gap-1 sm:flex">
              {links}
              <button onClick={handleLogout} className="btn-secondary ml-3">
                Log out
              </button>
            </nav>

            {/* Mobile toggle */}
            <button
              className="btn-secondary sm:hidden"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label="Toggle menu"
            >
              {open ? "Close" : "Menu"}
            </button>
          </>
        ) : (
          <nav className="flex items-center gap-1">
            <NavLink to="/login" className={linkClass}>
              Log in
            </NavLink>
            <Link to="/register" className="btn-primary ml-2">
              Sign up
            </Link>
          </nav>
        )}
      </div>

      {user && open && (
        <nav className="flex flex-col gap-1 border-t border-slate-200 px-4 py-3 sm:hidden">
          {links}
          <button onClick={handleLogout} className="btn-secondary mt-2">
            Log out
          </button>
        </nav>
      )}
    </header>
  );
}