import { CampaignListPage } from "@/components/admin/CampaignListPage";

export default function AdminApprovedPage() {
  return (
    <CampaignListPage
      title="Approved Campaigns"
      description="Approved, published, funded, and completed campaigns."
      query="approved=1"
      empty="No approved campaigns yet."
    />
  );
}
