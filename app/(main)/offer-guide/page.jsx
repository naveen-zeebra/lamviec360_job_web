import { permanentRedirect } from "next/navigation";

/** The offer guide moved into the CMS (Super Admin → CMS → Guides); keep old links working. */
export default function Page() {
  permanentRedirect("/guides/offer-guide");
}
