"use client";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Icon from "../ds/Icon";
import { LANGS, t } from "../../utils/lang";
import {
  getAuth,
  getProfile,
  computeCompleteness,
  listSavedJobs,
  unreadNotificationCount,
  unreadMessageCount,
  logout,
} from "../../lib/seekerStore";
import { EMPLOYER_URL } from "../../lib/api/client";
import {
  CaretIcon,
  CheckIcon,
  GlobeIcon,
  MenuIcon,
} from "../editorial/EditorialIcons";

/* ─── Underline hover style injected once ───────────────────────────── */
const NAV_LINK_BASE =
  "relative px-1 py-0.5 text-sm font-semibold text-gray-700 transition-colors duration-150 " +
  "after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:rounded-full " +
  "after:bg-blue-500 after:transition-all after:duration-200 " +
  "hover:text-blue-600 hover:after:w-full";
const NAV_LINK_ACTIVE =
  "relative px-1 py-0.5 text-sm font-semibold text-blue-600 " +
  "after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:rounded-full after:bg-blue-500";

export default function Header({
  lang,
  setLang,
  app = "seeker",
  editorial = true,
  trackHero = false,
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [mounted, setMounted] = useState(false);
  const [auth, setAuth] = useState({ loggedIn: false });
  const [profile, setProfile] = useState(null);
  const [savedCount, setSavedCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadMsgCount, setUnreadMsgCount] = useState(0);

  const [activeDropdown, setActiveDropdown] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState({ jobs: false, companies: false });
  const [compact, setCompact] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const dropdownTimeoutRef = useRef(null);
  const menuToggleRef = useRef(null);
  const langMenuRef = useRef(null);

  const handleMouseEnter = (key) => {
    if (dropdownTimeoutRef.current) clearTimeout(dropdownTimeoutRef.current);
    setActiveDropdown(key);
  };
  const handleMouseLeave = () => {
    dropdownTimeoutRef.current = setTimeout(() => setActiveDropdown(null), 160);
  };
  const toggleDropdown = (key) =>
    setActiveDropdown((curr) => (curr === key ? null : key));
  const closeAll = () => {
    setActiveDropdown(null);
    setMobileOpen(false);
  };

  const refreshData = () => {
    const a = getAuth();
    const p = getProfile();
    setAuth(a);
    setProfile(p);
    setSavedCount(listSavedJobs().length);
    setUnreadCount(unreadNotificationCount());
    setUnreadMsgCount(unreadMessageCount());
  };

  useEffect(() => {
    setMounted(true);
    refreshData();
    const onScroll = () => { };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("lv360-store", refreshData);
    document.addEventListener("visibilitychange", refreshData);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("lv360-store", refreshData);
      document.removeEventListener("visibilitychange", refreshData);
      if (dropdownTimeoutRef.current) clearTimeout(dropdownTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    closeAll();
    setLangMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!trackHero) return;
    const hero = document.getElementById("landing-hero");
    if (!hero) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) {
        setCompact(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
      }
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, [trackHero]);

  useEffect(() => {
    if (!langMenuOpen) return;
    const onPointerDown = (event) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target)) {
        setLangMenuOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setLangMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [langMenuOpen]);

  const completeness = profile ? computeCompleteness(profile) : 0;
  const initials = (auth?.name || "U")
    .split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  const handleLogout = () => {
    logout();
    setAuth({ loggedIn: false });
    closeAll();
    router.push("/");
  };

  /* ── helper: a single dropdown link ────────────────────────────── */
  const DropLink = ({ href, icon, children, badge }) => (
    <Link
      href={href}
      onClick={closeAll}
      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-blue-50 hover:text-blue-600"
    >
      {icon && <Icon name={icon} size={15} className="shrink-0 text-gray-400" />}
      <span className="flex-1">{children}</span>
      {badge && (
        <span className="rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
          {badge}
        </span>
      )}
    </Link>
  );

  /* ─────────────────────────────────────────────────────────────── */
  /* PUBLIC nav links (always visible)                               */
  /* ─────────────────────────────────────────────────────────────── */
  const PublicNav = () => (
    <>
      <Link
        href="/jobs"
        className={pathname.startsWith("/jobs") ? NAV_LINK_ACTIVE : NAV_LINK_BASE}
      >
        {t(lang, "Jobs")}
      </Link>

      <Link
        href="/companies"
        className={pathname.startsWith("/companies") ? NAV_LINK_ACTIVE : NAV_LINK_BASE}
      >
        {t(lang, "Companies")}
      </Link>
    </>
  );

  /* ─────────────────────────────────────────────────────────────── */
  /* LOGGED‑IN nav links                                             */
  /* ─────────────────────────────────────────────────────────────── */
  const loggedInLinks = [
    { label: t(lang, "Dashboard"), path: "/dashboard", icon: "layout-dashboard" },
    { label: t(lang, "Find Jobs"), path: "/jobs", icon: "search" },
    { label: t(lang, "Applications"), path: "/applications", icon: "send" },
    { label: t(lang, "Saved Jobs"), path: "/saved-jobs", icon: "heart", badge: savedCount > 0 ? savedCount : null },
  ];

  /* ─────────────────────────────────────────────────────────────── */
  /* Language picker (shared)                                        */
  /* ─────────────────────────────────────────────────────────────── */
  const LangPicker = () => (
    <div
      className="relative"
      onMouseEnter={() => handleMouseEnter("lang")}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        onClick={() => toggleDropdown("lang")}
        aria-expanded={activeDropdown === "lang"}
        aria-label={t(lang, "Switch Language")}
        className="flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-600 transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700"
      >
        <Icon name="globe" size={13} />
        <span>{lang}</span>
        <Icon name="chevron-down" size={11} />
      </button>
      {activeDropdown === "lang" && (
        <div
          className="absolute right-0 top-full z-50 mt-2 min-w-[140px] rounded-xl border border-gray-200/80 bg-white p-1.5 shadow-[0_12px_28px_rgba(0,0,0,0.09)]"
          role="listbox"
        >
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => { setLang(l.code); closeAll(); }}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${lang === l.code
                ? "bg-blue-50 text-blue-600"
                : "text-gray-700 hover:bg-gray-50"
                }`}
            >
              <span>{l.label}</span>
              {lang === l.code && <Icon name="check" size={12} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const LoggedInControls = () => (
    <div className="flex items-center gap-2">
      {/* Messages */}
      <Link
        href="/messages"
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-blue-600"
        aria-label={t(lang, "Messages")}
        title={t(lang, "Messages")}
      >
        <Icon name="message-square" size={18} />
        {unreadMsgCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unreadMsgCount > 9 ? "9+" : unreadMsgCount}
          </span>
        )}
      </Link>

      {/* Notifications */}
      <Link
        href="/notifications"
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-blue-600"
        aria-label={t(lang, "Notifications")}
        title={t(lang, "Notifications")}
      >
        <Icon name="bell" size={18} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </Link>

      {/* Profile avatar dropdown */}
      <div
        className="relative"
        onMouseEnter={() => handleMouseEnter("profile")}
        onMouseLeave={handleMouseLeave}
      >
        <button
          type="button"
          onClick={() => toggleDropdown("profile")}
          aria-expanded={activeDropdown === "profile"}
          className="flex items-center gap-2 rounded-full border border-gray-200 bg-white p-1 pr-2.5 transition hover:border-blue-400 hover:shadow-sm"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 text-[11px] font-bold text-white">
            {initials}
          </span>
          <span className="hidden max-w-[90px] truncate text-xs font-semibold text-gray-800 sm:inline-block">
            {auth?.name?.split(" ")?.[0] || t(lang, "Profile")}
          </span>
          <Icon
            name="chevron-down"
            size={12}
            style={{
              transform: activeDropdown === "profile" ? "rotate(180deg)" : "none",
              transition: "transform 0.18s ease",
              color: "#64748b",
            }}
          />
        </button>

        {/* Profile dropdown card */}
        {activeDropdown === "profile" && (
          <div
            className="absolute right-0 top-full z-50 mt-2 w-[300px] rounded-2xl border border-gray-200/80 bg-white p-4 shadow-[0_20px_48px_rgba(0,0,0,0.13)] animate-in fade-in slide-in-from-top-2 duration-150"
            role="menu"
          >
            {/* User header */}
            <div className="flex items-center gap-3 border-b border-gray-100 pb-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 text-base font-bold text-white">
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold text-gray-900">
                  {auth?.name || t(lang, "Job Seeker")}
                </div>
                <div className="truncate text-xs text-gray-500">
                  {profile?.professional?.title || t(lang, "Job Seeker")}
                </div>
                <div className="truncate text-[11px] text-gray-400">{auth?.email}</div>
              </div>
            </div>

            {/* Profile completeness */}
            <div className="my-3 rounded-xl border border-blue-100/70 bg-gradient-to-r from-blue-50 to-indigo-50/60 p-3">
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                <span className="text-gray-700">{t(lang, "Profile Completeness")}</span>
                <span className="font-bold text-blue-700">{completeness}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200/70">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-300"
                  style={{ width: `${Math.max(completeness, 5)}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] text-gray-500">
                  {t(lang, "3× higher recruiter visibility")}
                </span>
                <Link
                  href="/settings"
                  onClick={closeAll}
                  className="text-[11px] font-bold text-blue-600 hover:underline"
                >
                  {t(lang, "Update")}
                </Link>
              </div>
            </div>

            {/* Menu links */}
            <div className="flex flex-col gap-0.5">
              <DropLink href="/settings" icon="user">
                {t(lang, "View & Update Profile")}
              </DropLink>
              <DropLink href="/resume" icon="file-text">
                {t(lang, "My Resume & Documents")}
              </DropLink>
              <DropLink href="/applications" icon="send">
                {t(lang, "My Applications")}
              </DropLink>
              <DropLink href="/saved-jobs" icon="heart" badge={savedCount > 0 ? savedCount : null}>
                {t(lang, "Saved Jobs")}
              </DropLink>
              <DropLink href="/support" icon="life-buoy">
                {t(lang, "Help & Support")}
              </DropLink>
              <DropLink href="/settings" icon="settings">
                {t(lang, "Account Settings")}
              </DropLink>
            </div>

            {/* Logout */}
            <div className="mt-2 border-t border-gray-100 pt-2">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
              >
                <Icon name="log-out" size={15} />
                <span>{t(lang, "Sign Out")}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (editorial) {
    const currentLangObj = LANGS.find((l) => l.code === lang) || LANGS[0];
    const langAriaLabel =
      currentLangObj.code === "VN"
        ? t(lang, "Language: Tiếng Việt")
        : t(lang, "Language: English");

    return (
      <header
        className="site-header lv-header-editorial"
        data-compact={trackHero ? (compact ? "true" : "false") : undefined}
        onKeyDown={(event) => {
          if (!mobileOpen || event.key !== "Escape") return;
          setMobileOpen(false);
          menuToggleRef.current?.focus();
        }}
      >
        <div className="container site-header__inner">
          <Link
            href={mounted && auth.loggedIn ? "/" : "/"}
            className="site-header__brand"
          >
            <img
              src="/brand/lockup-horizontal.svg"
              alt={t(lang, "LàmViệc360 logo")}
              width={193}
              height={44}
            />
          </Link>

          <button
            ref={menuToggleRef}
            type="button"
            className="menu-toggle"
            aria-expanded={mobileOpen}
            aria-controls="site-menu"
            onClick={() => setMobileOpen((value) => !value)}
          >
            <MenuIcon />
            <span className="visually-hidden">{t(lang, "Menu")}</span>
          </button>

          <div
            className="site-header__menu"
            id="site-menu"
            data-open={mobileOpen ? "true" : "false"}
          >
            <nav className="site-nav" aria-label={t(lang, "Primary")}>
              {mounted && auth.loggedIn ? (
                loggedInLinks.map((lnk) => (
                  <Link
                    key={lnk.path}
                    href={lnk.path}
                    aria-current={
                      pathname === lnk.path || pathname.startsWith(lnk.path + "/")
                        ? "page"
                        : undefined
                    }
                    onClick={() => setMobileOpen(false)}
                  >
                    {lnk.label}
                    {lnk.badge ? (
                      <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                        {lnk.badge}
                      </span>
                    ) : null}
                  </Link>
                ))
              ) : (
                <>
                  <Link
                    href="/jobs"
                    aria-current={pathname.startsWith("/jobs") ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                  >
                    {t(lang, "Jobs")}
                  </Link>
                  <Link
                    href="/companies"
                    aria-current={pathname.startsWith("/companies") ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                  >
                    {t(lang, "Companies")}
                  </Link>
                  <a
                    href={EMPLOYER_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileOpen(false)}
                  >
                    {t(lang, "For employers")}
                  </a>
                </>
              )}
            </nav>

            <div className="site-header__account">
              {mounted && auth.loggedIn ? (
                <LoggedInControls />
              ) : (
                <>
                  <Link
                    href="/login"
                    className="site-header__login"
                    onClick={() => setMobileOpen(false)}
                  >
                    {t(lang, "Log in")}
                  </Link>
                  <Link
                    href="/register"
                    className="button"
                    onClick={() => setMobileOpen(false)}
                  >
                    {t(lang, "Register")}
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="language-menu" ref={langMenuRef}>
            <button
              type="button"
              className="language-menu__button"
              aria-expanded={langMenuOpen}
              aria-haspopup="listbox"
              aria-label={langAriaLabel}
              onClick={() => setLangMenuOpen((value) => !value)}
            >
              <GlobeIcon />
              <span className="language-menu__long">{currentLangObj.label}</span>
              <span className="language-menu__short" aria-hidden="true">
                {currentLangObj.code}
              </span>
              <CaretIcon up={langMenuOpen} />
            </button>
            {langMenuOpen ? (
              <div
                className="language-menu__list"
                role="listbox"
                aria-label={t(lang, "Language menu")}
              >
                {LANGS.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    role="option"
                    aria-selected={l.code === lang}
                    aria-current={l.code === lang ? "true" : undefined}
                    onClick={() => {
                      setLang(l.code);
                      setLangMenuOpen(false);
                    }}
                  >
                    <span>{l.label}</span>
                    {l.code === lang ? <CheckIcon /> : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </header>
    );
  }

  /* ═══════════════════════════════════════════════════════════════ */
  return (
    <header className="sticky top-0 z-[100] w-full border-b border-gray-200/70 bg-white shadow-[0_1px_6px_rgba(0,0,0,0.05)]">
      <div className="mx-auto flex h-[66px] max-w-[1280px] items-center justify-between px-4 sm:px-6">

        {/* ── LEFT: Logo + Nav ─────────────────────────────────── */}
        <div className="flex items-center gap-7">
          {/* Logo */}
          <Link
            href={auth.loggedIn ? "/" : "/"}
            className="flex shrink-0 items-center gap-2 no-underline"
            aria-label={t(lang, "LàmViệc360 — Home")}
          >
            <img
              src="/brand/lockup-horizontal.svg"
              alt="LàmViệc360"
              className="block h-[30px] w-auto transition-transform hover:scale-[1.03]"
            />
          </Link>

          {/* Desktop nav */}
          <nav
            className="hidden items-center gap-5 md:flex"
            aria-label={t(lang, "Main navigation")}
          >
            {mounted && auth.loggedIn ? (
              <>
                {loggedInLinks.map((lnk) => (
                  <Link
                    key={lnk.path}
                    href={lnk.path}
                    className={`flex items-center gap-1.5 ${pathname === lnk.path || pathname.startsWith(lnk.path + "/") ? NAV_LINK_ACTIVE : NAV_LINK_BASE}`}
                  >
                    {lnk.label}
                    {lnk.badge && (
                      <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                        {lnk.badge}
                      </span>
                    )}
                  </Link>
                ))}
              </>
            ) : (
              <PublicNav />
            )}
          </nav>
        </div>

        {/* ── RIGHT: For Employers + Language + Auth / User controls ── */}
        <div className="flex items-center gap-3">

          {/* For Employers — right side pill */}
          {(!mounted || !auth.loggedIn) && (
            <a
              href={EMPLOYER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-3.5 py-1.5 text-xs font-semibold text-gray-700 transition hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 lg:inline-flex"
            >
              <span>{t(lang, "For Employers")}</span>
              <Icon name="external-link" size={12} style={{ color: "#2563eb" }} />
            </a>
          )}

          {/* Language picker — always visible on desktop */}
          <div className="hidden sm:block">
            <LangPicker />
          </div>

          <div className="hidden h-5 w-px bg-gray-200 sm:block" />

          {/* Auth controls */}
          {mounted && auth.loggedIn ? (
            <LoggedInControls />
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                href="/login"
                className="hidden whitespace-nowrap rounded-full border border-blue-600 px-4 py-1.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-50/80 sm:inline-block"
              >
                {t(lang, "Login")}
              </Link>
              <Link
                href="/register"
                className="whitespace-nowrap rounded-full bg-[#f05537] px-4 py-1.5 text-sm font-bold text-white shadow-[0_2px_8px_rgba(240,85,55,0.26)] transition hover:bg-[#d94428] hover:shadow-[0_4px_14px_rgba(240,85,55,0.36)]"
              >
                {t(lang, "Register")}
              </Link>
            </div>
          )}

          {/* Mobile hamburger */}
          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 md:hidden"
            aria-label={t(lang, "Toggle Menu")}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
          >
            <Icon name={mobileOpen ? "x" : "menu"} size={22} />
          </button>
        </div>
      </div>

      {/* ── MOBILE DRAWER ──────────────────────────────────────────── */}
      {mobileOpen && (
        <div className="max-h-[calc(100vh-66px)] overflow-y-auto border-t border-gray-200 bg-white px-5 pb-8 pt-4 shadow-xl md:hidden animate-in fade-in duration-150">

          {/* Logged‑in profile card */}
          {mounted && auth.loggedIn && (
            <div className="mb-4 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50/70 p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 text-sm font-bold text-white">
                  {initials}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold text-gray-900">{auth.name}</div>
                  <div className="truncate text-xs text-gray-500">{auth.email}</div>
                </div>
              </div>
              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                  <span className="text-gray-600">{t(lang, "Profile Completeness")}</span>
                  <span className="text-blue-700">{completeness}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
                  <div className="h-full rounded-full bg-blue-600" style={{ width: `${completeness}%` }} />
                </div>
              </div>
            </div>
          )}

          {/* For Employers banner */}
          {(!mounted || !auth.loggedIn) && (
            <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50/80 p-3">
              <div className="text-xs font-semibold text-blue-900">
                {t(lang, "Hiring for your team?")}
              </div>
              <a
                href={EMPLOYER_URL}
                className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>{t(lang, "Go to Employer Portal")}</span>
                <Icon name="external-link" size={13} />
              </a>
            </div>
          )}

          {/* Nav links */}
          {mounted && auth.loggedIn ? (
            <div className="flex flex-col gap-1 border-b border-gray-100 pb-4">
              {loggedInLinks.map((lnk) => (
                <Link
                  key={lnk.path}
                  href={lnk.path}
                  onClick={closeAll}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 hover:text-blue-600"
                >
                  <Icon name={lnk.icon} size={16} className="text-gray-400" />
                  {lnk.label}
                  {lnk.badge && (
                    <span className="ml-auto flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                      {lnk.badge}
                    </span>
                  )}
                </Link>
              ))}
              <Link href="/support" onClick={closeAll} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 hover:text-blue-600">
                <Icon name="life-buoy" size={16} className="text-gray-400" />
                {t(lang, "Help & Support")}
              </Link>
              <Link href="/settings" onClick={closeAll} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 hover:text-blue-600">
                <Icon name="settings" size={16} className="text-gray-400" />
                {t(lang, "Account Settings")}
              </Link>
            </div>
          ) : (
            <>
              <div className="border-b border-gray-100 py-2.5">
                <button
                  type="button"
                  className="flex w-full items-center justify-between py-1.5 text-base font-bold text-gray-800"
                  onClick={() => setMobileAccordion((s) => ({ ...s, jobs: !s.jobs }))}
                >
                  <span>{t(lang, "Jobs")}</span>
                  <Icon name="chevron-down" size={16} style={{ transform: mobileAccordion.jobs ? "rotate(180deg)" : "none", transition: "transform 0.18s ease" }} />
                </button>
                {mobileAccordion.jobs && (
                  <div className="flex flex-col gap-1 pl-3 pt-2 text-sm text-gray-600">
                    {[
                      ["/jobs", t(lang, "All Jobs")],
                      ["/jobs?q=IT", t(lang, "IT & Software")],
                      ["/jobs?mode=Remote", t(lang, "Remote / WFH")],
                      ["/jobs?level=Entry-level", t(lang, "Fresher & Entry‑Level")],
                      ["/saved-jobs", t(lang, "Saved Jobs")],
                    ].map(([href, label]) => (
                      <Link key={href} href={href} onClick={closeAll} className="rounded-lg px-2 py-1.5 hover:bg-gray-50 hover:text-blue-600">{label}</Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-b border-gray-100 py-2.5">
                <button
                  type="button"
                  className="flex w-full items-center justify-between py-1.5 text-base font-bold text-gray-800"
                  onClick={() => setMobileAccordion((s) => ({ ...s, companies: !s.companies }))}
                >
                  <span>{t(lang, "Companies")}</span>
                  <Icon name="chevron-down" size={16} style={{ transform: mobileAccordion.companies ? "rotate(180deg)" : "none", transition: "transform 0.18s ease" }} />
                </button>
                {mobileAccordion.companies && (
                  <div className="flex flex-col gap-1 pl-3 pt-2 text-sm text-gray-600">
                    {[
                      ["/companies", t(lang, "Explore All Companies")],
                      ["/companies?cat=tech", t(lang, "Top Tech Companies")],
                      ["/companies?cat=mnc", t(lang, "MNCs & Global Firms")],
                      ["/companies?cat=startups", t(lang, "Startups & Scaleups")],
                    ].map(([href, label]) => (
                      <Link key={href} href={href} onClick={closeAll} className="rounded-lg px-2 py-1.5 hover:bg-gray-50 hover:text-blue-600">{label}</Link>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* Language switcher */}
          <div className="mt-4 flex items-center justify-between py-2 text-xs font-semibold text-gray-600">
            <span className="flex items-center gap-1.5">
              <Icon name="globe" size={13} />
              {t(lang, "Language")}
            </span>
            <div className="flex gap-1.5">
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLang(l.code)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${lang === l.code
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          {/* Auth buttons */}
          <div className="mt-5 flex flex-col gap-2.5">
            {mounted && auth.loggedIn ? (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full rounded-xl border border-red-200 bg-red-50 py-2.5 text-center text-sm font-bold text-red-600 transition hover:bg-red-100"
              >
                {t(lang, "Sign Out")}
              </button>
            ) : (
              <>
                <Link
                  href="/register"
                  onClick={closeAll}
                  className="w-full rounded-xl bg-[#f05537] py-2.5 text-center text-sm font-bold text-white shadow-md transition hover:bg-[#d94428]"
                >
                  {t(lang, "Register For Free")}
                </Link>
                <Link
                  href="/login"
                  onClick={closeAll}
                  className="w-full rounded-xl border border-blue-600 py-2.5 text-center text-sm font-bold text-blue-600 transition hover:bg-blue-50"
                >
                  {t(lang, "Login")}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
