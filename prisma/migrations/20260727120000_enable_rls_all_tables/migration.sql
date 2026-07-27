-- Lock all assistance-platform tables against Supabase Data API (PostgREST).
-- App uses Prisma via DATABASE_URL / DIRECT_URL (owner/service role), which bypasses RLS.
-- With RLS enabled and no policies for anon/authenticated, the Data API cannot read or write.
-- Also re-applies lock on older tables for environments where RLS was turned off.

DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'User',
    'Listing',
    'ListingView',
    'Message',
    'SchoolRequest',
    'Area',
    'School',
    'VolunteerInterest',
    'CampaignCategory',
    'Beneficiary',
    'Hospital',
    'Campaign',
    'AdminComment',
    'SchoolDisbursement',
    'MedicalDisbursement',
    'Verification',
    'VerificationDocument',
    'VerificationStageEntry',
    'VerificationStageAttachment',
    'VerificationActivityLog',
    'Donation',
    'Payment',
    'Receipt',
    'Refund',
    'PaymentLog',
    'PaymentWebhookEvent',
    'CampaignShare',
    'CampaignTimeline',
    'CampaignUpdate',
    'CampaignMedia',
    'AuditLog',
    'NotificationOutbox'
  ];
BEGIN
  FOREACH t IN ARRAY tables
  LOOP
    IF to_regclass(format('public.%I', t)) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
      EXECUTE format('REVOKE ALL ON TABLE %I FROM anon, authenticated', t);
    END IF;
  END LOOP;
END $$;
