import Link from "next/link";
import { EDITORIAL_COPY, OFFER_GUIDE, OFFER_GUIDE_DATE, getLangCode } from "../../components/editorial/copy";

export default function LeadFeature({ lang = "EN" }) {
  const code = getLangCode(lang);
  const guide = OFFER_GUIDE[code];
  const copy = EDITORIAL_COPY[code];

  return (
    <section className="container lead-feature" aria-labelledby="lead-feature-title">
      <div className="lead-feature__copy">
        <p className="kicker feature-folio">
          {guide.label} · <time dateTime={OFFER_GUIDE_DATE}>{guide.dateLabel}</time>
        </p>
        <h2 id="lead-feature-title" className="page-title">
          {guide.title}
        </h2>
        <p className="lead-feature__deck">{guide.deck}</p>
        <Link className="button" href="/offer-guide">
          {guide.read}
          <span aria-hidden="true">→</span>
        </Link>
      </div>
      <figure className="lead-feature__figure">
        <img
          src="/images/employer-team.webp"
          alt={copy.employersImageAlt}
          width={1122}
          height={1402}
        />
        <figcaption>
          {guide.caption} <span>{guide.credit}</span>
        </figcaption>
      </figure>
    </section>
  );
}
