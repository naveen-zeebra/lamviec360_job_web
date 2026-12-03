"use client";

import Link from "next/link";
import { Container, PageContainer } from "../container";

/**
 * Two-column editorial auth wrapper shared by Login, Register, Forgot Password,
 * Reset Password, and Verify Email.
 */
export default function EditorialAuthShell({
  lang,
  setLang,
  app = "seeker",
  asideTitle,
  asideText,
  bullets = [],
  asideLinkHref,
  asideLinkLabel,
  asideExternal = false,
  secondaryLinkHref,
  secondaryLinkLabel,
  children,
}) {
  return (
    <PageContainer lang={lang} setLang={setLang} app={app} editorial trackHero={false}>
      <Container className="public-chapter public-auth">
        <div className="public-auth__panel">{children}</div>
        <aside className="public-auth__aside" aria-label={asideTitle || "Account guidance"}>
          {asideTitle && <h3>{asideTitle}</h3>}
          {asideText && <p className="mt-2">{asideText}</p>}
          {bullets.length > 0 && (
            <ul className="public-auth__bullets">
              {bullets.map((b, idx) => (
                <li key={idx}>{b}</li>
              ))}
            </ul>
          )}
          {(asideLinkHref || secondaryLinkHref) && (
            <div className="public-auth__aside-actions">
              {asideLinkHref &&
                asideLinkLabel &&
                (asideExternal ? (
                  <a
                    href={asideLinkHref}
                    className="button button--secondary button--sm"
                  >
                    {asideLinkLabel}
                  </a>
                ) : (
                  <Link
                    href={asideLinkHref}
                    className="button button--secondary button--sm"
                  >
                    {asideLinkLabel}
                  </Link>
                ))}
              {secondaryLinkHref && secondaryLinkLabel && (
                <Link href={secondaryLinkHref} className="text-link">
                  {secondaryLinkLabel}
                </Link>
              )}
            </div>
          )}
        </aside>
      </Container>
    </PageContainer>
  );
}
