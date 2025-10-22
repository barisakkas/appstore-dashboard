export type AppStatus = "pending" | "approved" | "rejected" | "flagged";

export interface AppSubmission {
  id: string;
  name: string;
  description: string;
  status: AppStatus;
  submittedAt: string; // ISO string
}

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
}
