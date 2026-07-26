import { CampaignListPage } from "@/components/admin/CampaignListPage";

export default function AdminEducationPage() {
  return (
    <CampaignListPage
      title="Education Campaigns"
      description="All education fee assistance campaigns."
      query="type=EDUCATION_FEES"
      empty="No education fee campaigns."
    />
  );
}
