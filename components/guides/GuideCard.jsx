import Link from "next/link";
import { pickLang } from "../../lib/api/cmsApi";
import { guideDateLabel } from "./offerGuideFallback";

/** Text card for a guide (home page list and /guides). `guide` is a CMS guide summary with both languages. */
export function GuideCard({ guide, isVi }) {
  const label = pickLang(guide, "label", isVi) || (isVi ? "Hướng dẫn" : "Guide");
  const title = pickLang(guide, "title", isVi);
  const deck = pickLang(guide, "deck", isVi);
  const read = pickLang(guide, "read_label", isVi) || (isVi ? "Đọc hướng dẫn" : "Read the guide");

  return (
    <article className="guide-card">
      <p className="kicker guide-card__kicker">
        {label} · <time dateTime={guide.published_date}>{guideDateLabel(guide.published_date, isVi)}</time>
      </p>
      <h3 className="guide-card__title">
        <Link href={`/guides/${guide.slug}`}>{title}</Link>
      </h3>
      {deck ? <p className="guide-card__deck">{deck}</p> : null}
      <span className="guide-card__more" aria-hidden="true">
        {read} →
      </span>
    </article>
  );
}
