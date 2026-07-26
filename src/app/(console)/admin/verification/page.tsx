import { CampaignListPage } from "@/components/admin/CampaignListPage";

export default function AdminVerificationQueuePage() {
  return (
    <CampaignListPage
      title="Verification Queue"
      description="Pending campaigns — open a request to work the verification stages."
      query="pending=1"
      tab="verification"
      empty="No campaigns in the verification queue."
    />
  );
}
