import PolicyView from "../../../components/legal/PolicyView";
import { fetchPolicy } from "../../../lib/api/cmsApi";

export const revalidate = 300;

export const metadata = {
  title: "Chính sách bảo mật · Privacy Policy | LàmViệc360",
  description: "Chính sách bảo mật của LàmViệc360: cách chúng tôi thu thập, sử dụng và bảo vệ dữ liệu cá nhân của bạn.",
};

export default async function Page({ searchParams }) {
  const { v } = (await searchParams) || {};
  const versionId = /^\d+$/.test(String(v || "")) ? v : undefined;
  let data = await fetchPolicy("privacy", versionId);
  // Unknown or hidden version id: fall back to the current version.
  if (data?.notFound) data = await fetchPolicy("privacy");
  return <PolicyView slug="privacy" basePath="/privacy-policy" data={data?.notFound ? null : data} />;
}
