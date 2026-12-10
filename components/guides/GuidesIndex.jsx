"use client";

import Link from "next/link";
import { useLang } from "../../utils/lang";
import { Header, Footer } from "../container";
import { EDITORIAL_COPY, getLangCode, isVietnamese } from "../editorial/copy";
import { GuideCard } from "./GuideCard";
import "../../app/landing-editorial.css";

/** /guides: every published guide from Super Admin → CMS → Guides, in their set order. */
export default function GuidesIndex({ guides }) {
  const [lang, setLang] = useLang();
  const isVi = isVietnamese(lang);
  const copy = EDITORIAL_COPY[getLangCode(lang)];

  return (
    <div className="lv-editorial-landing lv-offer-guide">
      <Header lang={lang} setLang={setLang} app="seeker" editorial />
      <main id="main" className="public-content">
        <header className="offer-guide__header">
          <div className="container">
            <p className="kicker">{isVi ? "Hướng dẫn" : "Guides"}</p>
            <h1 className="page-title">{isVi ? "Hướng dẫn cho người tìm việc" : "Guides for job seekers"}</h1>
            <p className="offer-guide__deck">
              {isVi
                ? "Lời khuyên thực tế để viết CV, chuẩn bị phỏng vấn, đọc lời mời làm việc và thương lượng lương tại Việt Nam."
                : "Practical advice on CVs, interviews, job offers and salary negotiation in Vietnam."}
            </p>
          </div>
        </header>
        <section className="container guide-strip guide-strip--index" aria-label={isVi ? "Danh sách hướng dẫn" : "All guides"}>
          {guides.length ? (
            <ul className="guide-grid">
              {guides.map((guide) => (
                <li key={guide.slug}>
                  <GuideCard guide={guide} isVi={isVi} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="guide-strip__empty">{isVi ? "Chưa có hướng dẫn nào." : "No guides yet."}</p>
          )}
          <div style={{ marginTop: "32px" }}>
            <Link className="button button--secondary" href="/">
              ← {copy.backHome}
            </Link>
          </div>
        </section>
      </main>
      <Footer lang={lang} setLang={setLang} app="seeker" editorial />
    </div>
  );
}
