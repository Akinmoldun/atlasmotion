export interface ContactInquiryPayload {
  name?: string;
  email?: string;
  role?: string;
  company?: string;
  message?: string;
  inquiry_type?: string;
  motor_model?: string;
  kv?: string;
  quantity?: string;
  website?: string;
  form_started_at?: string;
}

export interface ContactInquiryRecord {
  id: string;
  receivedAt: string;
  payload: ContactInquiryPayload;
}
