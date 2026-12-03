"use client";
import Link from "next/link";
import Icon from "../ds/Icon";
import { EMPLOYER_URL } from "../../lib/api/client";
import { LANGS, t } from "../../utils/lang";

export default function Footer({ lang, setLang, app = "seeker", editorial = true }) {
  const emp = app === "employer";
  const cols = emp
    ? [
        {
          titleKey: "Solutions",
          links: [
            ["Job Posting", "/solutions#posting"],
            ["Candidate Search", "/solutions#search"],
            ["Applicant Tracking", "/solutions#tracking"],
            ["Interview Management", "/solutions#interviews"],
            ["Hiring Analytics", "/solutions#analytics"],
          ],
        },
        {
          titleKey: "Company",
          links: [
            ["Pricing", "/pricing"],
            ["Resources", "/employer-resources"],
            ["Employer Login", "/employer-login"],
            ["Company Registration", "/company-register"],
          ],
        },
        {
          titleKey: "Job Seekers",
          links: [
            ["Job Seeker Home", "/"],
            ["Find Jobs", "/jobs"],
            ["Companies", "/companies"],
            ["Career Resources", "/resources"],
          ],
        },
        {
          titleKey: "Legal",
          links: [
            ["Privacy Policy", "/employers#privacy"],
            ["Terms of Service", "/employers#terms"],
            ["Data Protection", "/employers#data"],
            ["AI Transparency", "/employers#ai"],
          ],
        },
      ]
    : [
        {
          titleKey: "Job Seekers",
          links: [
            ["Find Jobs", "/jobs"],
            ["Companies", "/companies"],
            ["Career Resources", "/resources"],
            ["My Profile", "/settings"],
            ["My Applications", "/applications"],
          ],
        },
        {
          titleKey: "Account",
          links: [
            ["Login", "/login"],
            ["Create Account", "/register"],
            ["Saved Jobs", "/saved-jobs"],
            ["Interview Preparation", "/ai-interview-prep"],
          ],
        },
        {
          titleKey: "Employers",
          links: [
            ["Employer Home", EMPLOYER_URL],
            ["Post a Job", EMPLOYER_URL],
            ["Search Candidates", EMPLOYER_URL],
            ["Employer Login", `${EMPLOYER_URL}/login`],
          ],
        },
        {
          titleKey: "Support & Legal",
          links: [
            ["Help & Support", "/support"],
            ["Privacy Policy", "/#privacy"],
            ["Terms of Service", "/#terms"],
            ["Cookie Policy", "/#cookies"],
          ],
        },
      ];

  if (editorial) {
    return (
      <footer className="site-footer lv-footer-editorial">
        <div className="container">
          <div className="site-footer__inner">
            <Link className="site-footer__brand" href="/">
              <img
                src="/brand/lockup-horizontal-white.svg"
                alt="LàmViệc360"
                width={193}
                height={44}
              />
            </Link>

            {cols.map((c, groupIndex) => (
              <nav key={c.titleKey} aria-labelledby={`footer-group-${groupIndex}`}>
                <h2 id={`footer-group-${groupIndex}`}>{t(lang, c.titleKey)}</h2>
                <ul className="site-footer__list">
                  {c.links.map(([labelKey, href]) => (
                    <li key={labelKey}>
                      {href.startsWith("http") ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {t(lang, labelKey)}
                        </a>
                      ) : (
                        <Link href={href}>{t(lang, labelKey)}</Link>
                      )}
                    </li>
                  ))}
                  {groupIndex === 0 ? (
                    <li>
                      <Link href="/offer-guide">
                        {t(lang, "How to read a job offer in Vietnam")}
                      </Link>
                    </li>
                  ) : null}
                </ul>
              </nav>
            ))}
          </div>

          <div className="site-footer__bottom">
            <ul
              className="site-footer__languages"
              aria-label={t(lang, "Language menu")}
            >
              {LANGS.map((l) => (
                <li key={l.code}>
                  <a
                    href="#"
                    lang={l.code === "VN" ? "vi" : "en"}
                    aria-current={lang === l.code ? "true" : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      setLang && setLang(l.code);
                    }}
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>

            <ul className="site-footer__legal">
              <li>
                <Link href="/support">{t(lang, "Support")}</Link>
              </li>
              <li>
                <Link href="/#privacy">{t(lang, "Privacy")}</Link>
              </li>
              <li>
                <Link href="/#terms">{t(lang, "Terms")}</Link>
              </li>
            </ul>

            <p className="site-footer__notice">
              {t(lang, "© LàmViệc360. Connecting talent with opportunities across Vietnam.")}
            </p>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-gray-900 px-6 pb-8 pt-16 text-white/65">
      <div className="mx-auto grid max-w-[1200px] grid-cols-[1.4fr_1fr_1fr_1fr_1fr] gap-8 max-lg:grid-cols-3 max-md:grid-cols-1">
        <div>
          <img
            src="/logo-cropped.png"
            alt="LàmViệc360"
            className="block h-[26px] w-auto rounded-sm bg-card px-2 py-1"
          />
          <p className="mt-3 text-sm text-white/50">
            {t(lang, "Connecting Talent with Opportunity.")}
          </p>
          <a
            href={emp ? "/" : EMPLOYER_URL}
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-300 no-underline hover:no-underline hover:text-blue-200"
          >
            {emp ? t(lang, "Looking for a job?") : t(lang, "Are you hiring?")}{" "}
            <Icon name="arrow-right" size={14} />
          </a>
        </div>
        {cols.map((c) => (
          <div key={c.titleKey}>
            <h4 className="mb-4 text-sm font-semibold text-white">
              {t(lang, c.titleKey)}
            </h4>
            {c.links.map(([labelKey, href]) =>
              href.startsWith("http") ? (
                <a
                  key={labelKey}
                  href={href}
                  className="mb-2.5 block text-sm text-white/60 no-underline hover:text-white hover:no-underline"
                >
                  {t(lang, labelKey)}
                </a>
              ) : (
                <Link
                  key={labelKey}
                  href={href}
                  className="mb-2.5 block text-sm text-white/60 no-underline hover:text-white hover:no-underline"
                >
                  {t(lang, labelKey)}
                </Link>
              )
            )}
          </div>
        ))}
      </div>
      <div className="mx-auto mt-10 flex max-w-[1200px] flex-wrap gap-5 border-t border-white/10 pt-6 text-sm">
        {LANGS.map((l) => (
          <a
            key={l.code}
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setLang && setLang(l.code);
            }}
            className={`no-underline hover:text-white ${
              lang === l.code
                ? "font-bold text-white"
                : "font-normal text-white/60"
            }`}
          >
            {l.label}
          </a>
        ))}
      </div>
      <div className="mx-auto mt-6 max-w-[1200px] text-xs text-white/40">
        {t(lang, "© LàmViệc360. All rights reserved.")}
      </div>
    </footer>
  );
}
