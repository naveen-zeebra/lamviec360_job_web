"use client";

import Link from "next/link";
import { useLang } from "../../../utils/lang";
import { Header, Footer } from "../../../components/container";
import {
  EDITORIAL_COPY,
  OFFER_GUIDE,
  OFFER_GUIDE_DATE,
  getLangCode,
} from "../../../components/home/editorial/copy";
import "../../landing-editorial.css";

export default function OfferGuideClient() {
  const [lang, setLang] = useLang();
  const code = getLangCode(lang);
  const guide = OFFER_GUIDE[code];
  const copy = EDITORIAL_COPY[code];

  return (
    <div className="lv-editorial-landing lv-offer-guide">
      <Header lang={lang} setLang={setLang} app="seeker" editorial />
      <main id="main" className="public-content">
        <article className="offer-guide">
          <header className="offer-guide__header">
            <div className="container">
              <p className="kicker">
                {guide.label} ·{" "}
                <time dateTime={OFFER_GUIDE_DATE}>{guide.dateLabel}</time>
              </p>
              <h1 className="page-title">{guide.title}</h1>
              <p className="offer-guide__deck">{guide.deck}</p>
            </div>
          </header>

          <div className="container">
            <div className="offer-guide__prose">
              <p className="offer-guide__intro">{guide.intro}</p>
              {guide.sections.map((section, index) => (
                <section key={section.title}>
                  <h2 className="section-title">{section.title}</h2>
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {index === 0 ? (
                    <aside className="offer-guide__quote">
                      {guide.pullQuote}
                    </aside>
                  ) : null}
                </section>
              ))}

              <section className="offer-guide__checklist">
                <h2 className="section-title">{guide.checklistTitle}</h2>
                <ol>
                  {guide.checklist.map((item) => (
                    <li key={item.label}>
                      <strong>{item.label}.</strong> {item.text}
                    </li>
                  ))}
                </ol>
              </section>

              <p className="offer-guide__sources">
                <strong>{guide.sourcesLabel}</strong>
                <a
                  href={
                    code === "vi"
                      ? "https://vanban.chinhphu.vn/?docid=198540&lang=vi&pageid=27160"
                      : "https://natlex.ilo.org/dyn/natlex2/r/natlex/fe/details?p3_isn=110469"
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {guide.labourCode}
                </a>
                <a
                  href="https://congbao.chinhphu.vn/tai-ve-van-ban-so-41-2024-qh15-42576-51466?format=pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {guide.insuranceLaw}
                </a>
              </p>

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
