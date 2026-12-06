export interface EmailAudience {
  id_from?: number;
  id_to?: number;
  registered_from?: string;
  registered_to?: string;
  inactive_days?: number;
  timezone: string;
}

export interface EmailMessage {
  subject: string;
  html: string;
}

export interface EmailPreview {
  id: number;
  recipients: number;
  sample: { id: number; email: string; registered_at: string }[];
  sample_limit: number;
}

export interface EmailCampaignHistory {
  configured: boolean;
  campaigns: {
    id: number;
    subject: string;
    queued_at: string;
    recipients: number;
    counts: Partial<Record<"draft" | "pending" | "sending" | "sent" | "failed" | "unknown" | "skipped", number>>;
  }[];
}
