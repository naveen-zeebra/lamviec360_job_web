import { EMPLOYER_URL } from "../../lib/api/client";
import { EDITORIAL_COPY, getLangCode } from "../../components/editorial/copy";

export default function EmployerPanel({ lang = "EN" }) {
  const copy = EDITORIAL_COPY[getLangCode(lang)];

  return (
    <section
      className="employer-panel"
      aria-labelledby="employer-panel-title"
    >
      <div className="container employer-panel__inner">
        <div className="employer-panel__content">
          <div className="employer-panel__heading">
            <p className="kicker">{copy.employersKicker}</p>
            <h2 id="employer-panel-title" className="employer-panel__title">
              {copy.employersPanelTitle}
            </h2>
          </div>

          <div className="employer-panel__offer">
            <p className="employer-panel__text">{copy.employersPanelText}</p>
            <a
              className="button button--on-brand employer-panel__action"
              href={EMPLOYER_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              {copy.postJob}
              <span aria-hidden="true">→</span>
            </a>
          </div>

          <ol
            className="employer-panel__steps"
            role="list"
            aria-label={copy.employersKicker}
          >
            {copy.employerSteps.map(([title, text], index) => (
              <li key={title}>
                <span className="employer-panel__step-number" aria-hidden="true">
                  {index + 1}
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="employer-panel__visual">
          <img
            src="/images/employer-team.webp"
            alt={copy.employersImageAlt}
            width={1122}
            height={1402}
          />
        </div>
      </div>
    </section>
  );
}
