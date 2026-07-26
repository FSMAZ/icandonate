import { CampaignListPage } from "@/components/admin/CampaignListPage";

export default function AdminMedicalPage() {
  return (
    <CampaignListPage
      title="Medical Campaigns"
      description="All medical assistance campaigns."
      query="type=MEDICAL"
      empty="No medical campaigns."
    />
  );
}
