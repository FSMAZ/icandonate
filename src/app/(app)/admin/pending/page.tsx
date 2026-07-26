import { CampaignListPage } from "@/components/admin/CampaignListPage";

export default function AdminPendingPage() {
  return (
    <CampaignListPage
      title="Pending Requests"
      description="Campaigns awaiting verification or currently under review."
      query="pending=1"
      empty="No pending requests."
    />
  );
}
