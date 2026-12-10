"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useLang } from "../../utils/lang";
import { Header, Footer } from "../container";
import { isVietnamese } from "../editorial/copy";
import "../../app/landing-editorial.css";
import "./policy.css";

const TITLES = {
  terms: { vi: "Điều khoản và điều kiện", en: "Terms & Conditions" },
  privacy: { vi: "Chính sách bảo mật", en: "Privacy Policy" },
};

/** Legal pages shown as tabs above every policy (like the legal hub on VietnamWorks). */
const LEGAL_TABS = [
  { slug: "terms", href: "/terms" },
  { slug: "privacy", href: "/privacy-policy" },
];

function formatDate(ymd, isVi) {
  if (!ymd) return "";
  const [y, m, d] = ymd.split("-").map(Number);
  return new Intl.DateTimeFormat(isVi ? "vi-VN" : "en-GB", {
    day: "2-digit",
    month: isVi ? "2-digit" : "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Only allow safe link targets in policy Markdown. */
function safeUrl(url) {
  return /^(https?:|mailto:|tel:|\/|#)/i.test(url || "") ? url : "";
}

/** Heading text -> anchor id. "12. Liên hệ và khiếu nại" -> "12-lien-he-va-khieu-nai". */
function slugify(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Plain text of rendered Markdown children. */
function textOf(node) {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  return textOf(node.props?.children);
}

/** Remove a leading "# Title" line: the page header already shows the title. */
function stripTitle(md) {
  return (md || "").replace(/^\s*#\s+[^\n]*\n+/, "");
}

/** "## " headings of the Markdown, as table-of-contents entries. */
function tocOf(md) {
  const items = [];
  let inFence = false;
  for (const line of (md || "").split("\n")) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    const m = !inFence && line.match(/^##\s+(.+?)\s*#*\s*$/);
    if (m) {
      const label = m[1].replace(/[*_`]/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
      items.push({ id: slugify(label), label });
    }
  }
  return items;
}

const H2 = ({ children }) => <h2 id={slugify(textOf(children))}>{children}</h2>;
const H3 = ({ children }) => <h3 id={slugify(textOf(children))}>{children}</h3>;
const TableWrap = ({ children }) => (
  <div className="policy__table">
    <table>{children}</table>
  </div>
);
const MD_COMPONENTS = { h1: H2, h2: H2, h3: H3, table: TableWrap };

/** Highlight the TOC entry for the section in view. */
function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0] || "");
  useEffect(() => {
    if (!ids.length || typeof IntersectionObserver === "undefined") return undefined;
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean);
    const visible = new Map();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => visible.set(e.target.id, e.isIntersecting));
        const first = els.find((el) => visible.get(el.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "-110px 0px -65% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ids]);
  return active;
}

/**
 * Public policy page (FSD-008 TNC-FR-003/005/007): legal tabs, table of contents, version number,
 * effective date, prevailing-language notice and earlier versions. `data` comes from the server;
 * null = API error. Content is maintained in Super Admin → CMS.
 */
export default function PolicyView({ slug, basePath, data }) {
  const [lang, setLang] = useLang();
  const isVi = isVietnamese(lang);
  const title = TITLES[slug][isVi ? "vi" : "en"];
  const policy = data?.selected || null;
  const versions = data?.versions || [];

  const content = stripTitle(
    policy ? (isVi ? policy.content_vi || policy.content_en : policy.content_en || policy.content_vi) : "",
  );
  const toc = useMemo(() => tocOf(content), [content]);
  const tocIds = useMemo(() => toc.map((t) => t.id), [toc]);
  const active = useActiveSection(tocIds);

  const summary = policy
    ? isVi
      ? policy.change_summary_vi || policy.change_summary_en
      : policy.change_summary_en || policy.change_summary_vi
    : "";
  const showingFallbackLang = policy && (isVi ? !policy.content_vi : !policy.content_en);

  const prevailsVi = policy?.prevailing_language !== "EN";
  const prevailNotice = isVi
    ? prevailsVi
      ? "Văn bản được cung cấp bằng tiếng Việt và tiếng Anh. Nếu có mâu thuẫn giữa hai bản, bản tiếng Việt được ưu tiên áp dụng."
      : "Văn bản được cung cấp bằng tiếng Việt và tiếng Anh. Nếu có mâu thuẫn giữa hai bản, bản tiếng Anh được ưu tiên áp dụng."
    : prevailsVi
      ? "This document is provided in Vietnamese and English. If the two versions conflict, the Vietnamese version prevails."
      : "This document is provided in Vietnamese and English. If the two versions conflict, the English version prevails.";

  const tocList = (
    <ol className="policy__toc-list">
      {toc.map((t) => (
        <li key={t.id}>
          <a href={`#${t.id}`} aria-current={active === t.id ? "location" : undefined}>
            {t.label}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <div className="lv-editorial-landing lv-offer-guide lv-policy">
      <Header lang={lang} setLang={setLang} app="seeker" editorial />
      <main id="main" className="public-content">
        <article>
          <header className="offer-guide__header policy__header">
            <div className="container">
              <p className="kicker">{isVi ? "Pháp lý" : "Legal"}</p>
              <h1 className="page-title">{title}</h1>
              {policy && (
                <p className="policy__meta">
                  {isVi ? "Phiên bản" : "Version"} {policy.version} ·{" "}
                  {isVi ? "Hiệu lực từ" : "Effective"}{" "}
                  <time dateTime={policy.effective_date}>{formatDate(policy.effective_date, isVi)}</time>
                </p>
              )}
              <nav className="policy__tabs" aria-label={isVi ? "Văn bản pháp lý" : "Legal documents"}>
                {LEGAL_TABS.map((t) =>
                  t.slug === slug ? (
                    <span key={t.slug} aria-current="page">
                      {TITLES[t.slug][isVi ? "vi" : "en"]}
                    </span>
                  ) : (
                    <Link key={t.slug} href={t.href}>
                      {TITLES[t.slug][isVi ? "vi" : "en"]}
                    </Link>
                  ),
                )}
              </nav>
            </div>
          </header>

          <div className="container">
            <div className={`policy__layout${policy && toc.length ? "" : " policy__layout--single"}`}>
              {policy && toc.length > 0 && (
                <aside className="policy__toc" aria-label={isVi ? "Mục lục" : "Contents"}>
                  <details className="policy__toc-mobile">
                    <summary>{isVi ? "Mục lục" : "Contents"}</summary>
                    {tocList}
                  </details>
                  <div className="policy__toc-desktop">
                    <p className="policy__toc-title">{isVi ? "Mục lục" : "Contents"}</p>
                    {tocList}
                  </div>
                </aside>
              )}

              <div className="policy__body">
                {!policy ? (
                  <div className="policy__notice" role="status">
                    {data === null
                      ? isVi
                        ? "Không thể tải nội dung lúc này. Vui lòng thử lại sau."
                        : "This page could not be loaded right now. Please try again later."
                      : isVi
                        ? "Nội dung đang được cập nhật."
                        : "This page is not available yet."}
                  </div>
                ) : (
                  <>
                    {!policy.is_current && (
                      <div className="policy__notice policy__notice--old" role="note">
                        {isVi
                          ? "Bạn đang xem một phiên bản trước đây, không còn hiệu lực. "
                          : "You are viewing an earlier version that is no longer in effect. "}
                        <Link href={basePath}>{isVi ? "Xem phiên bản hiện hành" : "View the current version"}</Link>
                      </div>
                    )}

                    {policy.is_material_change && summary && (
                      <aside className="policy__summary">
                        <h2>{isVi ? "Những thay đổi chính" : "What changed"}</h2>
                        <p>{summary}</p>
                      </aside>
                    )}

                    <div className="policy__toolbar">
                      <p className="policy__prevail">{prevailNotice}</p>
                      <button type="button" className="policy__print" onClick={() => window.print()}>
                        {isVi ? "In / Lưu PDF" : "Print / Save PDF"}
                      </button>
                    </div>
                    {showingFallbackLang && (
                      <p className="policy__prevail">
                        {isVi
                          ? "Bản tiếng Việt chưa có; đang hiển thị bản tiếng Anh."
                          : "English text is not available; showing the Vietnamese text."}
                      </p>
                    )}

                    <div className="policy__prose">
                      <ReactMarkdown
                        skipHtml
                        remarkPlugins={[remarkGfm]}
                        urlTransform={safeUrl}
                        components={MD_COMPONENTS}
                      >
                        {content}
                      </ReactMarkdown>
                    </div>
                  </>
                )}

                {versions.length > 1 && (
                  <nav className="policy__versions" aria-label={isVi ? "Các phiên bản" : "Versions"}>
                    <h2>{isVi ? "Các phiên bản" : "Version history"}</h2>
                    <ul>
                      {versions.map((v, i) => {
                        const isSelected = policy && v.id === policy.id;
                        const href = i === 0 ? basePath : `${basePath}?v=${v.id}`;
                        const label = (
                          <>
                            {isVi ? "Phiên bản" : "Version"} {v.version} · {formatDate(v.effective_date, isVi)}
                            {i === 0 && <span className="policy__tag">{isVi ? "Hiện hành" : "Current"}</span>}
                          </>
                        );
                        return (
                          <li key={v.id}>
                            {isSelected ? <span aria-current="page">{label}</span> : <Link href={href}>{label}</Link>}
                          </li>
                        );
                      })}
                    </ul>
                  </nav>
                )}
              </div>
            </div>
          </div>
        </article>
      </main>
      <Footer lang={lang} setLang={setLang} app="seeker" editorial />
    </div>
  );
}
