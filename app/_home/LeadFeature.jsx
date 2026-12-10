import Link from "next/link";
import { cmsImageUrl, pickLang } from "../../lib/api/cmsApi";
import { GuideCard } from "../../components/guides/GuideCard";
import { guideDateLabel } from "../../components/guides/offerGuideFallback";
import { isVietnamese } from "../../components/editorial/copy";

const DEFAULT_IMAGE = "/images/employer-team.webp";

/**
 * Home page guides from Super Admin → CMS → Guides ("Show on the home page"), in their set order.
 * The first is the large card with a photo; the rest are listed below it. Nothing is shown without guides.
 */
export default function LeadFeature({ lang = "EN", guides = [] }) {
  if (!guides.length) return null;
  const isVi = isVietnamese(lang);
  const [lead, ...rest] = guides;

  const label = pickLang(lead, "label", isVi) || (isVi ? "Hướng dẫn" : "Guide");
  const title = pickLang(lead, "title", isVi);
  const deck = pickLang(lead, "deck", isVi);
  const read = pickLang(lead, "read_label", isVi) || (isVi ? "Đọc hướng dẫn" : "Read the guide");
  const image = cmsImageUrl(lead.card_image_path) || DEFAULT_IMAGE;
  const alt = pickLang(lead, "card_image_alt", isVi) || "";

  return (
    <>
      <section className="container lead-feature" aria-labelledby="lead-feature-title">
        <div className="lead-feature__copy">
          <p className="kicker feature-folio">
            {label} · <time dateTime={lead.published_date}>{guideDateLabel(lead.published_date, isVi)}</time>
          </p>
          <h2 id="lead-feature-title" className="page-title">
            {title}
          </h2>
          {deck ? <p className="lead-feature__deck">{deck}</p> : null}
          <Link className="button" href={`/guides/${lead.slug}`}>
            {read}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
        <figure className="lead-feature__figure">
          <img src={image} alt={alt} width={1122} height={1402} />
        </figure>
      </section>

      {rest.length ? (
        <section className="container guide-strip" aria-labelledby="guide-strip-title">
          <div className="section-head">
            <h2 id="guide-strip-title" className="section-title">
              {isVi ? "Thêm hướng dẫn cho người tìm việc" : "More guides for job seekers"}
            </h2>
            <Link className="text-link" href="/guides">
              {isVi ? "Xem tất cả hướng dẫn" : "See all guides"}
            </Link>
          </div>
          <ul className="guide-grid">
            {rest.map((guide) => (
              <li key={guide.slug}>
                <GuideCard guide={guide} isVi={isVi} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
