import PolicyView from "../../../components/legal/PolicyView";
import { fetchPolicy } from "../../../lib/api/cmsApi";

export const revalidate = 300;

export const metadata = {
  title: "Điều khoản và điều kiện · Terms & Conditions | LàmViệc360",
  description: "Điều khoản và điều kiện sử dụng nền tảng tuyển dụng LàmViệc360.",
};

export default async function Page({ searchParams }) {
  const { v } = (await searchParams) || {};
  const versionId = /^\d+$/.test(String(v || "")) ? v : undefined;
  let data = await fetchPolicy("terms", versionId);
  // Unknown or hidden version id: fall back to the current version.
  if (data?.notFound) data = await fetchPolicy("terms");
  return <PolicyView slug="terms" basePath="/terms" data={data?.notFound ? null : data} />;
}
