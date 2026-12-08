import { useState, useEffect, useRef } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { AnimatePresence, motion } from "framer-motion";
import {
  Menu,
  X,
  ChevronDown,
  User as UserIcon,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Sun,
  Moon,
  Sparkles,
  Home,
  GraduationCap,
  Terminal,
  Calendar,
  Layers,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PremiumButton } from "@/components/common/PremiumButton";
import { useIvvabChat } from "@/lib/ivvab-chat";
import { InstallAppButton } from "./InstallAppButton";
import { useTheme } from "@/components/theme-provider";

const nisqLogoUrl = "/assets/nisq-logo.webp";

type NavItem = { to: string; label: string };

const PUBLIC_LINKS: NavItem[] = [
  { to: "/", label: "Home" },
  { to: "/academy", label: "Academy" },
  { to: "/cyber-range/labs", label: "IVVAB LABS" },
  { to: "/services", label: "Services" },
  { to: "/appointments", label: "Briefings" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

const LEARNER_LINKS: NavItem[] = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/academy", label: "Academy" },
  { to: "/cyber-range/labs", label: "IVVAB LABS" },
  { to: "/appointments", label: "Briefings" },
  { to: "/cyber-range/my-progress", label: "Progress" },
];

const ORG_LINKS: NavItem[] = [
  { to: "/organization/dashboard", label: "Dashboard" },
  { to: "/services", label: "Consulting" },
  { to: "/academy", label: "Academy" },
  { to: "/appointments", label: "Briefings" },
  { to: "/campus", label: "Campus" },
];

/* ─── Account Dropdown ─────────────────────────────────────────────── */
function AccountDropdown() {
  const { user, profile, isAdmin } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const accountType = profile?.account_type || "STUDENT";
  const displayName = profile?.full_name || user?.email?.split("@")[0] || "User";
  const dashboardLink =
    accountType === "ORGANIZATION" || accountType === "COLLEGE"
      ? "/organization/dashboard"
      : "/dashboard";

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const itemClass =
    "flex items-center gap-3 px-3.5 h-10 mx-1 rounded-lg text-sm font-medium text-[#334155] dark:text-[#cbd5e1] hover:bg-[#EAF4FF] dark:hover:bg-[#00B8FF]/15 hover:text-[#0A7CFF] dark:hover:text-[#00B8FF] transition-colors select-none";

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="flex items-center gap-2.5 bg-[#F8FAFC] dark:bg-[#081522] border border-[#E2E8F0] dark:border-[#16283A] hover:border-[#0A7CFF] dark:hover:border-[#00B8FF] transition-all px-3 h-10 rounded-xl shadow-xs active:scale-[0.98] cursor-pointer select-none text-[#050B14] dark:text-white"
      >
        <div className="w-7 h-7 rounded-full overflow-hidden bg-[#0A7CFF]/15 dark:bg-[#0A7CFF]/20 border border-[#0A7CFF]/30 dark:border-[#00B8FF]/40 flex items-center justify-center">
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
          ) : (
            <UserIcon className="w-4 h-4 text-[#00B8FF]" />
          )}
        </div>
        <div className="flex flex-col items-start text-left leading-tight">
          <span className="text-xs text-[#050B14] dark:text-white font-semibold truncate max-w-[110px]">
            {displayName}
          </span>
          <span className="text-[9px] text-[#0A7CFF] dark:text-[#38BDF8] tracking-wider uppercase font-mono">
            {accountType}
          </span>
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8]" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            role="menu"
            className="absolute right-0 mt-2 w-56 bg-white/98 dark:bg-[#081522]/98 backdrop-blur-xl border border-[#E2E8F0] dark:border-[#16283A] rounded-xl shadow-pop dark:shadow-[0_12px_36px_rgba(0,0,0,0.6)] z-50 flex flex-col py-1.5 overflow-hidden"
          >
            {isAdmin && (
              <Link
                to={"/admin" as any}
                className={itemClass}
                onClick={() => setIsOpen(false)}
              >
                <ShieldCheck className="w-4 h-4 text-[#00B8FF]" /> Admin Console
              </Link>
            )}
            <Link to={dashboardLink as any} className={itemClass} onClick={() => setIsOpen(false)}>
              <LayoutDashboard className="w-4 h-4 text-[#38BDF8]" /> Dashboard
            </Link>
            <Link to={"/profile" as any} className={itemClass} onClick={() => setIsOpen(false)}>
              <UserIcon className="w-4 h-4 text-[#38BDF8]" /> Profile
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-[#EAF4FF] dark:bg-[#081522] border border-[#CFE4FF] dark:border-[#16283A] text-[#0A7CFF] dark:text-white hover:border-[#0A7CFF] dark:hover:border-[#00B8FF]/60 hover:bg-[#0A7CFF]/15 dark:hover:bg-[#0A7CFF]/10 active:scale-95 transition-all cursor-pointer select-none shadow-xs"
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
    >
      <div className={`transition-all duration-300 absolute ${theme === "light" ? "rotate-0 opacity-100 scale-100" : "-rotate-90 opacity-0 scale-75"}`}>
        <Sun className="w-4 h-4 text-[#0A7CFF]" />
      </div>
      <div className={`transition-all duration-300 absolute ${theme === "dark" ? "rotate-0 opacity-100 scale-100" : "rotate-90 opacity-0 scale-75"}`}>
        <Moon className="w-4 h-4 text-[#00B8FF]" />
      </div>
    </button>
  );
}

/* ─── Top Nav ──────────────────────────────────────────────────────── */
export function TopNav() {
  const { user, profile, signOut, isAdmin } = useAuth();
  const { toggleIvvab, openIvvab } = useIvvabChat();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Body scroll lock & Escape key handling when mobile menu is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (pathname.startsWith("/_authenticated/admin") || pathname.startsWith("/admin")) return null;

  const isPersonal = profile?.account_type === "STUDENT" || !profile?.account_type;
  const isOrg = profile?.account_type === "ORGANIZATION" || profile?.account_type === "COLLEGE";

  const links = !user ? PUBLIC_LINKS : isOrg ? ORG_LINKS : isPersonal ? LEARNER_LINKS : [];

  const isActive = (path: string) =>
    path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(path + "/");

  return (
    <>
      <nav
        className={`w-full bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md border-b border-[#E2E8F0] dark:border-[#1E293B] transition-all duration-200 sticky top-0 z-50 ${
          scrolled ? "shadow-[0_1px_4px_rgba(15,23,42,0.06)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.4)]" : ""
        }`}
        aria-label="Main navigation"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex h-[72px] items-center justify-between gap-2 sm:gap-6">
          {/* Logo Brand */}
          <Link to="/" className="flex items-center gap-2.5 sm:gap-3 shrink-0 group min-w-0" aria-label="NISQ Vanguard home">
            <div className="relative p-1 rounded-[8px] bg-[#EFF6FF] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] group-hover:border-[#1E3A5F] transition-colors shrink-0">
              <img
                src={nisqLogoUrl}
                alt="NISQ Vanguard logo"
                width={36}
                height={36}
                fetchPriority="high"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-[6px] object-cover"
              />
            </div>
            <div className="flex flex-col text-left min-w-0">
              <span className="text-sm sm:text-base font-display font-extrabold tracking-tight text-[#0F172A] dark:text-white leading-tight group-hover:text-[#1E3A5F] dark:group-hover:text-[#93C5FD] transition-colors truncate">
                NISQ VANGUARD
              </span>
              <span className="text-[9px] text-[#2B5B84] dark:text-[#93C5FD] tracking-widest uppercase font-mono font-semibold hidden min-[440px]:block">
                DEFENCE TECHNOLOGIES
              </span>
            </div>
          </Link>

          {/* Desktop Center Links */}
          <ul className="hidden min-[1100px]:flex items-center gap-1 flex-1 justify-center">
            {isAdmin && (
              <li>
                <Link
                  to={"/admin" as any}
                  className="relative h-[72px] flex items-center px-3.5 text-xs font-mono font-semibold text-[#1E3A5F] dark:text-[#93C5FD] hover:text-[#152C4A]"
                >
                  ADMIN CONSOLE
                </Link>
              </li>
            )}
            {links.map((l) => {
              const active = isActive(l.to);
              return (
                <li key={l.to + l.label}>
                  <Link
                    to={l.to as any}
                    aria-current={active ? "page" : undefined}
                    className={`relative h-[72px] flex items-center px-3 text-xs font-mono font-medium transition-colors ${
                      active
                        ? "text-[#1E3A5F] dark:text-white font-semibold after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:bg-[#1E3A5F] dark:after:bg-[#3B82F6]"
                        : "text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white"
                    }`}
                  >
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Desktop Actions */}
          <div className="hidden min-[1100px]:flex items-center justify-end gap-3 shrink-0">
            <InstallAppButton variant="header" />

            <button
              onClick={() => toggleIvvab()}
              className="flex items-center gap-1.5 px-3.5 h-10 rounded-[6px] bg-[#EFF6FF] dark:bg-[#0F172A] hover:bg-[#DBEAFE] dark:hover:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-[#1E3A5F] dark:text-[#93C5FD] text-xs font-mono font-semibold tracking-wider active:scale-[0.98] transition-all cursor-pointer select-none shadow-xs"
              aria-label="Open IVVAB AI Assistant"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#93C5FD]" />
              <span>IVVAB AI</span>
            </button>

            <ThemeToggle />

            {user ? (
              <>
                <AccountDropdown />
                <Button
                  variant="outline"
                  size="sm"
                  className="bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155] text-[#475569] dark:text-[#94A3B8] hover:text-[#B91C1C] hover:border-[#FECACA] hover:bg-[#FEF2F2] active:scale-[0.98] transition-all font-mono text-xs rounded-[6px]"
                  onClick={() => signOut()}
                >
                  <LogOut className="w-3.5 h-3.5 mr-1" />
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="h-10 px-3.5 inline-flex items-center text-xs font-mono font-semibold text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white transition-colors"
                >
                  Sign In
                </Link>
                <PremiumButton
                  variant="primary"
                  size="sm"
                  to="/signup"
                  iconRight={<ArrowRight className="w-3.5 h-3.5" />}
                >
                  GET STARTED
                </PremiumButton>
              </>
            )}
          </div>

          {/* Mobile Right Controls */}
          <div className="min-[1100px]:hidden flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => toggleIvvab()}
              className="flex items-center gap-1 px-2.5 h-10 rounded-[6px] bg-[#EFF6FF] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-[#1E3A5F] dark:text-[#93C5FD] text-xs font-mono font-bold active:scale-95 transition-all cursor-pointer shadow-xs"
              aria-label="Open IVVAB AI Assistant"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#93C5FD]" />
              <span className="hidden min-[380px]:inline">IVVAB</span>
            </button>
            <ThemeToggle />
            <button
              className="h-10 w-10 flex items-center justify-center rounded-[6px] bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-[#0F172A] dark:text-white hover:border-[#1E3A5F] active:scale-95 transition-all cursor-pointer"
              onClick={() => setOpen(!open)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
            >
              {open ? <X className="w-5 h-5 text-[#1E3A5F] dark:text-[#93C5FD]" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Expandable Mobile Secondary Drawer + Scrim */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setOpen(false)}
              className="min-[1100px]:hidden fixed inset-0 top-[72px] z-[85] bg-slate-900/40"
              aria-hidden="true"
            />
            <motion.div
              id="mobile-menu"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="min-[1100px]:hidden fixed inset-x-0 top-[72px] z-[90] bg-white dark:bg-[#0B1120] border-b border-[#E2E8F0] dark:border-[#1E293B] shadow-lg max-h-[calc(100svh-72px)] overflow-y-auto"
            >
              <div className="max-w-md mx-auto pt-6 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] px-4 flex flex-col space-y-1">
                {/* Branded Drawer Top */}
                <div className="flex items-center gap-3 pb-4 mb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                  <img
                    src={nisqLogoUrl}
                    alt="NISQ Vanguard"
                    className="w-10 h-10 rounded-[6px] object-cover border border-[#E2E8F0] dark:border-[#334155]"
                  />
                  <div className="flex flex-col text-left">
                    <span className="font-display font-bold text-base text-[#0F172A] dark:text-white leading-tight">
                      NISQ Vanguard
                    </span>
                    <span className="font-mono text-[10px] text-[#2B5B84] dark:text-[#93C5FD] tracking-wider uppercase font-semibold">
                      Defence Technologies
                    </span>
                  </div>
                </div>

                {isAdmin && (
                  <Link
                    to={"/admin" as any}
                    onClick={() => setOpen(false)}
                    className="h-12 flex items-center px-3 rounded-[6px] font-mono text-sm font-semibold text-[#1E3A5F] dark:text-[#93C5FD] hover:bg-[#EFF6FF] dark:hover:bg-[#1E293B]"
                  >
                    Admin Console
                  </Link>
                )}

                {links.map((l) => (
                  <Link
                    key={l.to + l.label}
                    to={l.to as any}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(l.to) ? "page" : undefined}
                    className={`h-12 flex items-center px-3 rounded-[6px] font-mono text-sm font-medium transition-colors ${
                      isActive(l.to)
                        ? "bg-[#EFF6FF] dark:bg-[#172554] text-[#1E3A5F] dark:text-white font-semibold border-l-2 border-[#1E3A5F] dark:border-[#3B82F6]"
                        : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#cbd5e1] dark:hover:bg-[#1E293B] dark:hover:text-white"
                    }`}
                  >
                    {l.label}
                  </Link>
                ))}

                <button
                  onClick={() => {
                    setOpen(false);
                    openIvvab();
                  }}
                  className="h-12 flex items-center gap-2.5 px-3 rounded-[6px] font-mono text-sm font-semibold text-[#1E3A5F] dark:text-[#93C5FD] hover:bg-[#EFF6FF] dark:hover:bg-[#1E293B] w-full text-left cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#1E3A5F] dark:text-[#93C5FD]" />
                  <span>IVVAB AI Threat Assistant</span>
                </button>

                <div className="flex flex-col gap-3 pt-6 pb-4 border-t border-[#E2E8F0] dark:border-[#1E293B] mt-4">
                  <InstallAppButton variant="drawer" />

                  {user ? (
                    <>
                      <Link
                        to={"/profile" as any}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-3 p-3.5 border border-[#E2E8F0] dark:border-[#1E293B] rounded-[8px] bg-[#F8FAFC] dark:bg-[#0F172A]"
                      >
                        <div className="w-10 h-10 rounded-full overflow-hidden bg-[#EFF6FF] border border-[#E2E8F0] flex items-center justify-center">
                          {profile?.avatar_url ? (
                            <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <UserIcon className="w-5 h-5 text-[#1E3A5F]" />
                          )}
                        </div>
                        <div className="flex flex-col text-left leading-tight">
                          <span className="text-sm text-[#0F172A] dark:text-white font-semibold">
                            {profile?.full_name || user?.email?.split("@")[0] || "User"}
                          </span>
                          <span className="text-[10px] text-[#2B5B84] dark:text-[#93C5FD] uppercase tracking-wider font-mono">
                            {isOrg ? "Organization" : "Student"}
                          </span>
                        </div>
                      </Link>
                      <Button
                        variant="outline"
                        className="w-full h-11 rounded-[6px] bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155] text-[#475569] dark:text-[#94A3B8] hover:text-[#B91C1C]"
                        onClick={() => signOut()}
                      >
                        <LogOut className="w-4 h-4 mr-2" /> Sign Out
                      </Button>
                    </>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <Button variant="outline" className="h-11 rounded-[6px] bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155] text-[#0F172A] dark:text-white" asChild>
                        <Link to="/login" onClick={() => setOpen(false)}>Sign In</Link>
                      </Button>
                      <PremiumButton variant="primary" to="/signup" onClick={() => setOpen(false)}>
                        Get Started
                      </PremiumButton>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

/* ─── App-Style Mobile Bottom Navigation ────────────────────────────── */
export function BottomNav() {
  const { user } = useAuth();
  const location = useRouterState({ select: (s) => s.location });
  const pathname = location.pathname;

  // Do not display bottom bar on active interactive cyber range terminal labs
  if (
    pathname.startsWith("/cyber-range/lab/") ||
    pathname.startsWith("/cyber-range/interactive/")
  ) {
    return null;
  }

  const items = [
    {
      to: "/",
      label: "Home",
      icon: Home,
      isActive: pathname === "/",
    },
    {
      to: "/academy",
      label: "Academy",
      icon: GraduationCap,
      isActive: pathname.startsWith("/academy") || pathname.startsWith("/learn"),
    },
    {
      to: "/cyber-range/labs",
      label: "IVVAB LABS",
      icon: Terminal,
      isActive: pathname.startsWith("/cyber-range/labs"),
    },
    {
      to: "/appointments",
      label: "Briefing",
      icon: Calendar,
      isActive: pathname.startsWith("/appointments") || pathname.startsWith("/programs"),
    },
    {
      to: user ? "/profile" : "/login",
      label: user ? "Profile" : "Sign In",
      icon: UserIcon,
      isActive:
        pathname.startsWith("/profile") ||
        pathname.startsWith("/login") ||
        pathname.startsWith("/dashboard"),
    },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-[60] bg-white dark:bg-[#0B1120] border-t border-[#E2E8F0] dark:border-[#1E293B] shadow-[0_-1px_6px_rgba(15,23,42,0.06)] px-2 pt-1 pb-[calc(env(safe-area-inset-bottom,0px)+0.35rem)] transition-colors duration-200"
    >
      <div className="grid grid-cols-5 h-14 max-w-md mx-auto items-center">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to + item.label}
              to={item.to as any}
              aria-current={item.isActive ? "page" : undefined}
              className={`flex flex-col items-center justify-center h-full min-h-[44px] py-1 rounded-[6px] select-none transition-colors duration-150 active:scale-95 ${
                item.isActive ? "text-[#1E3A5F] dark:text-[#93C5FD] bg-[#EFF6FF]/60 dark:bg-[#172554]/40" : "text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white"
              }`}
            >
              <div className="relative flex items-center justify-center">
                <Icon
                  className={`w-5 h-5 transition-transform duration-150 ${
                    item.isActive ? "stroke-[2.25] text-[#1E3A5F] dark:text-[#93C5FD]" : "stroke-[1.75]"
                  }`}
                />
              </div>
              <span
                className={`text-[10px] tracking-tight mt-1 font-mono transition-colors ${
                  item.isActive ? "font-bold text-[#1E3A5F] dark:text-[#93C5FD]" : "text-[#475569] dark:text-[#94A3B8] font-normal"
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
