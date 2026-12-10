import GuidesIndex from "../../../components/guides/GuidesIndex";
import { offerGuideFallback } from "../../../components/guides/offerGuideFallback";
import { fetchGuides } from "../../../lib/api/cmsApi";

export const revalidate = 300;

export const metadata = {
  title: "Hướng dẫn cho người tìm việc · Guides for job seekers | LàmViệc360",
  description:
    "Hướng dẫn viết CV, phỏng vấn, đọc lời mời làm việc và thương lượng lương tại Việt Nam. Guides to CVs, interviews, job offers and salary in Vietnam.",
  alternates: { canonical: "/guides" },
};

export default async function Page() {
  const guides = await fetchGuides();
  // API unreachable: still list the built-in offer guide.
  return <GuidesIndex guides={guides ?? [offerGuideFallback()]} />;
}
