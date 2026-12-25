import { Layout, type LayoutProps } from "@/components/admin/Shell";
import { ActionProvider } from "@/components/admin/Actions";
import { useRoute } from "@/components/admin/route";
import { useDb } from "@/services/store";
import { AdminOverviewScreen } from "./AdminOverviewScreen";
import { AdminBusinessesScreen } from "./AdminBusinessesScreen";
import { AdminUsersScreen } from "./AdminUsersScreen";
import { AdminBookingsScreen } from "./AdminBookingsScreen";
import { AdminFinanceScreen } from "./AdminFinanceScreen";
import { AdminPackagesScreen } from "./AdminPackagesScreen";
import { AdminCampaignsScreen } from "./AdminCampaignsScreen";
import { AdminLocationsScreen } from "./AdminLocationsScreen";
import { AdminCategoriesScreen } from "./AdminCategoriesScreen";
import { AdminReviewsScreen } from "./AdminReviewsScreen";
import { AdminNotificationsScreen } from "./AdminNotificationsScreen";
import { AdminSettingsScreen } from "./AdminSettingsScreen";
import { AdminAccountsScreen } from "./AdminAccountsScreen";
import { AdminAuditScreen } from "./AdminAuditScreen";

const sections = {
  overview: AdminOverviewScreen,
  businesses: AdminBusinessesScreen,
  users: AdminUsersScreen,
  bookings: AdminBookingsScreen,
  finance: AdminFinanceScreen,
  packages: AdminPackagesScreen,
  campaigns: AdminCampaignsScreen,
  locations: AdminLocationsScreen,
  categories: AdminCategoriesScreen,
  reviews: AdminReviewsScreen,
  notifications: AdminNotificationsScreen,
  settings: AdminSettingsScreen,
  admins: AdminAccountsScreen,
  audit: AdminAuditScreen,
};
export function AdminShell(props: LayoutProps) {
  const { area } = useRoute();
  const db = useDb();
  const Section = sections[area];
  return (
    <div className="admin">
      <ActionProvider key={`${db.currentUserId}-${area}`}>
        <Layout {...props}>{Section && <Section />}</Layout>
      </ActionProvider>
    </div>
  );
}
