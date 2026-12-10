"use client";

import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useLang } from "../../utils/lang";
import { Header, Footer } from "../container";
import { EDITORIAL_COPY, getLangCode, isVietnamese } from "../editorial/copy";
import { pickLang } from "../../lib/api/cmsApi";
import { guideDateLabel } from "./offerGuideFallback";
import "../../app/landing-editorial.css";

/** Only allow safe link targets in guide Markdown and sources. */
function safeUrl(url) {
  return /^(https?:|mailto:|tel:|\/|#)/i.test(url || "") ? url : "";
}

const MARKDOWN_COMPONENTS = {
  // The page header already has the h1.
  h1: ({ children }) => <h2 className="section-title">{children}</h2>,
  h2: ({ children }) => <h2 className="section-title">{children}</h2>,
  blockquote: ({ children }) => <aside className="offer-guide__quote">{children}</aside>,
  a: ({ href, children }) => {
    const url = safeUrl(href);
    if (!url) return <>{children}</>;
    const external = /^https?:/i.test(url);
    return (
      <a href={url} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    );
  },
  img: () => null,
};

/**
 * A CMS guide (Super Admin → CMS → Guides) in the editorial article layout.
 * `guide` holds both languages; the visitor's language picks the text, falling back to the other.
 */
export default function GuideView({ guide }) {
  const [lang, setLang] = useLang();
  const isVi = isVietnamese(lang);
  const copy = EDITORIAL_COPY[getLangCode(lang)];

  const title = pickLang(guide, "title", isVi);
  const label = pickLang(guide, "label", isVi) || (isVi ? "Hướng dẫn" : "Guide");
  const deck = pickLang(guide, "deck", isVi);
  const body = pickLang(guide, "body", isVi) || "";
  const sources = (guide.sources || [])
    .map((s) => ({ label: pickLang(s, "label", isVi), url: safeUrl(pickLang(s, "url", isVi)) }))
    .filter((s) => s.label && s.url);

  return (
    <div className="lv-editorial-landing lv-offer-guide">
      <Header lang={lang} setLang={setLang} app="seeker" editorial />
      <main id="main" className="public-content">
        <article className="offer-guide">
          <header className="offer-guide__header">
            <div className="container">
              <p className="kicker">
                {label} · <time dateTime={guide.published_date}>{guideDateLabel(guide.published_date, isVi)}</time>
              </p>
              <h1 className="page-title">{title}</h1>
              {deck ? <p className="offer-guide__deck">{deck}</p> : null}
            </div>
          </header>

          <div className="container">
            <div className="offer-guide__prose">
              <div className="guide-body">
                <ReactMarkdown skipHtml remarkPlugins={[remarkGfm]} components={MARKDOWN_COMPONENTS}>
                  {body}
                </ReactMarkdown>
              </div>

              {sources.length ? (
                <p className="offer-guide__sources">
                  <strong>{isVi ? "Văn bản tham khảo" : "Official references"}</strong>
                  {sources.map((s) => (
                    <a key={`${s.label}-${s.url}`} href={s.url} target="_blank" rel="noopener noreferrer">
                      {s.label}
                    </a>
                  ))}
                </p>
              ) : null}

              <div style={{ marginTop: "32px" }}>
                <Link className="button button--secondary" href="/">
                  ← {copy.backHome}
                </Link>
              </div>
            </div>
          </div>
        </article>
      </main>
      <Footer lang={lang} setLang={setLang} app="seeker" editorial />
    </div>
  );
}
