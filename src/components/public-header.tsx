import { publicSettings } from "@/features/admin/settings/services/public-settings";
import { PublicNavigation } from "./public-navigation";

export async function PublicHeader() {
  const { general } = await publicSettings();
  return <PublicNavigation title={general.title} logo={general.logo} />;
}
