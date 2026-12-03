"use client";
import Header from "./Header";
import Footer from "./Footer";
import { t } from "../../utils/lang";

export default function PageContainer({
  lang,
  setLang,
  app = "seeker",
  editorial = true,
  trackHero = false,
  skipLink = false,
  className = "",
  mainClassName = "",
  children,
}) {
  if (editorial) {
    return (
      <div className={`lv-editorial-shell ${className}`.trim()}>
        {skipLink ? (
          <a className="skip-link" href="#main">
            {t(lang, "Skip to main content")}
          </a>
        ) : null}
        <Header
          lang={lang}
          setLang={setLang}
          app={app}
          editorial
          trackHero={trackHero}
        />
        <main
          id="main"
          className={`public-content lv-editorial-page ${mainClassName}`.trim()}
        >
          {children}
        </main>
        <Footer lang={lang} setLang={setLang} app={app} editorial />
      </div>
    );
  }

  return (
    <>
      <Header lang={lang} setLang={setLang} app={app} editorial={false} />
      <main id="main" className={mainClassName}>
        {children}
      </main>
      <Footer lang={lang} setLang={setLang} app={app} editorial={false} />
    </>
  );
}
