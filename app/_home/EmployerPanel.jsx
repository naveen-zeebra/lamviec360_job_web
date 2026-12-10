import { EMPLOYER_URL } from "../../lib/api/client";
import { cmsImageUrl, pickLang } from "../../lib/api/cmsApi";
import { EDITORIAL_COPY, getLangCode } from "../../components/editorial/copy";

/** Steps from Super Admin for the language (other language as fallback), as [title, text] pairs; null = built-in. */
function panelSteps(panel, isVi) {
  const pick = (list) => (Array.isArray(list) ? list.filter((s) => s?.title) : []);
  const vi = pick(panel?.steps_vi);
  const en = pick(panel?.steps_en);
  const steps = isVi ? (vi.length ? vi : en) : en.length ? en : vi;
  return steps.length ? steps.map((s) => [s.title, s.text || ""]) : null;
}

/**
 * Home "For employers" panel. Content comes from Super Admin → CMS → For Employers (`panel`);
 * each empty field falls back to the built-in copy. Hidden when the panel is switched off.
 */
export default function EmployerPanel({ lang = "EN", panel = null }) {
  const copy = EDITORIAL_COPY[getLangCode(lang)];
  if (panel?.is_visible === false) return null;

  const isVi = getLangCode(lang) === "vi";
  const kicker = pickLang(panel, "kicker", isVi) || copy.employersKicker;
  const title = pickLang(panel, "title", isVi) || copy.employersPanelTitle;
  const text = pickLang(panel, "text", isVi) || copy.employersPanelText;
  const ctaLabel = pickLang(panel, "cta_label", isVi) || copy.postJob;
  const ctaUrl = panel?.cta_url || EMPLOYER_URL;
  const ctaExternal = /^https?:\/\//i.test(ctaUrl);
  const steps = panelSteps(panel, isVi) || copy.employerSteps;
  const uploaded = cmsImageUrl(panel?.image_path);
  const imageAlt = uploaded ? pickLang(panel, "image_alt", isVi) || title : copy.employersImageAlt;

  return (
    <section
      className="employer-panel"
      aria-labelledby="employer-panel-title"
    >
      <div className="container employer-panel__inner">
        <div className="employer-panel__content">
          <div className="employer-panel__heading">
            <p className="kicker">{kicker}</p>
            <h2 id="employer-panel-title" className="employer-panel__title">
              {title}
            </h2>
          </div>

          <div className="employer-panel__offer">
            <p className="employer-panel__text">{text}</p>
            <a
              className="button button--on-brand employer-panel__action"
              href={ctaUrl}
              target={ctaExternal ? "_blank" : undefined}
              rel={ctaExternal ? "noopener noreferrer" : undefined}
            >
              {ctaLabel}
              <span aria-hidden="true">→</span>
            </a>
          </div>

          <ol
            className="employer-panel__steps"
            role="list"
            aria-label={kicker}
          >
            {steps.map(([stepTitle, stepText], index) => (
              <li key={`${index}-${stepTitle}`}>
                <span className="employer-panel__step-number" aria-hidden="true">
                  {index + 1}
                </span>
                <div>
                  <h3>{stepTitle}</h3>
                  {stepText && <p>{stepText}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="employer-panel__visual">
          {uploaded ? (
            <img src={uploaded} alt={imageAlt} loading="lazy" decoding="async" style={{ objectPosition: "center" }} />
          ) : (
            <img
              src="/images/employer-team.webp"
              alt={imageAlt}
              width={1122}
              height={1402}
            />
          )}
        </div>
      </div>
    </section>
  );
}
