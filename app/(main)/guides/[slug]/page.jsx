import { notFound } from "next/navigation";
import GuideView from "../../../../components/guides/GuideView";
import { OFFER_GUIDE_SLUG, offerGuideFallback } from "../../../../components/guides/offerGuideFallback";
import { fetchGuide } from "../../../../lib/api/cmsApi";

export const revalidate = 300;

/**
 * A guide from Super Admin → CMS → Guides. Unknown or unpublished slugs are a 404.
 * Only when the API cannot be reached does the offer guide fall back to its built-in copy.
 */
async function loadGuide(slug) {
  const data = await fetchGuide(slug);
  if (data && !data.notFound) return data;
  if (data === null && slug === OFFER_GUIDE_SLUG) return offerGuideFallback();
  return null;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const guide = await loadGuide(slug);
  if (!guide) return { title: "LàmViệc360" };
  // Vietnamese is the primary language; English is kept as an alternate description.
  const title = guide.seo_title_vi || guide.seo_title_en || `${guide.title_vi || guide.title_en} | LàmViệc360`;
  const description = guide.seo_description_vi || guide.seo_description_en || guide.deck_vi || guide.deck_en || undefined;
  return {
    title,
    description,
    alternates: { canonical: `/guides/${guide.slug}` },
    openGraph: { title, description, type: "article" },
  };
}

export default async function Page({ params }) {
  const { slug } = await params;
  const guide = await loadGuide(slug);
  if (!guide) notFound();
  return <GuideView guide={guide} />;
}
