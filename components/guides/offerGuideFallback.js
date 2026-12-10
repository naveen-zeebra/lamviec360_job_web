import { EDITORIAL_COPY, OFFER_GUIDE, OFFER_GUIDE_DATE } from "../editorial/copy";

export const OFFER_GUIDE_SLUG = "offer-guide";

const SOURCES = [
  {
    label_vi: OFFER_GUIDE.vi.labourCode,
    label_en: OFFER_GUIDE.en.labourCode,
    url_vi: "https://vanban.chinhphu.vn/?docid=198540&lang=vi&pageid=27160",
    url_en: "https://natlex.ilo.org/dyn/natlex2/r/natlex/fe/details?p3_isn=110469",
  },
  {
    label_vi: OFFER_GUIDE.vi.insuranceLaw,
    label_en: OFFER_GUIDE.en.insuranceLaw,
    url_vi: "https://congbao.chinhphu.vn/tai-ve-van-ban-so-41-2024-qh15-42576-51466?format=pdf",
    url_en: "https://congbao.chinhphu.vn/tai-ve-van-ban-so-41-2024-qh15-42576-51466?format=pdf",
  },
];

function bodyMarkdown(g) {
  const parts = [g.intro];
  g.sections.forEach((section, index) => {
    parts.push(`## ${section.title}`, ...section.paragraphs);
    if (index === 0) parts.push(`> ${g.pullQuote}`);
  });
  parts.push(`## ${g.checklistTitle}`);
  parts.push(g.checklist.map((item, i) => `${i + 1}. **${item.label}.** ${item.text}`).join("\n"));
  return parts.join("\n\n");
}

/**
 * The built-in offer guide in the CMS guide shape. Used only when the CMS API cannot be reached,
 * so the home card and /guides/offer-guide still work. The CMS seeds the same content.
 */
export function offerGuideFallback() {
  const { vi, en } = OFFER_GUIDE;
  return {
    slug: OFFER_GUIDE_SLUG,
    is_featured: true,
    published_date: OFFER_GUIDE_DATE,
    label_vi: vi.label,
    label_en: en.label,
    title_vi: vi.title,
    title_en: en.title,
    deck_vi: vi.deck,
    deck_en: en.deck,
    read_label_vi: vi.read,
    read_label_en: en.read,
    card_image_path: null,
    card_image_alt_vi: EDITORIAL_COPY.vi.employersImageAlt,
    card_image_alt_en: EDITORIAL_COPY.en.employersImageAlt,
    body_vi: bodyMarkdown(vi),
    body_en: bodyMarkdown(en),
    sources: SOURCES,
    seo_title_vi: `${vi.title} | LàmViệc360`,
    seo_title_en: `${en.title} | LàmViệc360`,
    seo_description_vi: vi.deck,
    seo_description_en:
      "Compare gross vs. net salary, probation terms, compulsory insurance, and notice periods before accepting a job offer in Vietnam.",
  };
}

/** "5 thg 11, 2026" / "5 Nov 2026". */
export function guideDateLabel(ymd, isVi) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd || "")) return "";
  const [y, m, d] = ymd.split("-").map(Number);
  return new Intl.DateTimeFormat(isVi ? "vi-VN" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}
