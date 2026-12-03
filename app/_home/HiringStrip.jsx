import Link from "next/link";
import CompanyLogo from "../../components/editorial/CompanyLogo";
import { EDITORIAL_COPY, getLangCode } from "../../components/editorial/copy";

/**
 * Looping marquee ticker. Only the first copy of the items is exposed to
 * assistive technology and keyboard focus; duplicates are marked inert.
 */
function Marquee({ items, label, className = "" }) {
  const tracks = [0, 1];
  return (
    <div className={`marquee ${className}`.trim()}>
      {tracks.map((track) => (
        <ul
          key={track}
          className="marquee__track"
          aria-label={track === 0 ? label : undefined}
          {...(track > 0 ? { "aria-hidden": true, inert: true } : {})}
        >
          {[0, 1].map((dup) =>
            items.map((item) => {
              const hidden = track > 0 || dup > 0;
              return (
                <li
                  key={`${dup}-${item.key}`}
                  className="marquee__item"
                  {...(hidden && track === 0 ? { "aria-hidden": true, inert: true } : {})}
                >
                  {item.node}
                </li>
              );
            })
          )}
        </ul>
      ))}
    </div>
  );
}

/**
 * Moving strip of verified employers currently hiring.
 */
export default function HiringStrip({ lang = "EN", companies = [] }) {
  const copy = EDITORIAL_COPY[getLangCode(lang)];
  const activeCompanies = companies.filter(
    (c) => c && c.verified !== false && (c.openJobs > 0 || c.open_jobs_count > 0)
  );

  if (activeCompanies.length === 0) return null;

  const items = activeCompanies.map((company) => {
    const companyHref = `/companies/${encodeURIComponent(company.id || company.name)}`;
    return {
      key: String(company.id || company.name),
      node: (
        <Link className="hiring-strip__company" href={companyHref}>
          <CompanyLogo
            name={company.name || company.company_name}
            logoUrl={company.logo_url}
            size={32}
            label={company.name || company.company_name}
            decorative
          />
          {company.name || company.company_name}
        </Link>
      ),
    };
  });

  return (
    <section className="hiring-strip" aria-label={copy.hiringNow}>
      <div className="container hiring-strip__inner">
        <p className="hiring-strip__label">{copy.hiringNow}</p>
        <Marquee
          items={items}
          label={copy.verifiedEmployersAria}
          className="hiring-strip__marquee"
        />
      </div>
    </section>
  );
}
