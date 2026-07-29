import { CampaignListPage } from "@/components/admin/CampaignListPage";

export default function AdminPendingPage() {
  return (
    <CampaignListPage
      title="Assist queue"
      description="Incoming requests and items in review. Pick one up, check documents, then approve (live) or delete with a reason."
      query="pending=1"
      empty="No pending assist requests."
    />
  );
}
