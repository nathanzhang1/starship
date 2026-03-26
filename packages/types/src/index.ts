// ─── Enums ───────────────────────────────────────────────────────────────────

export type ApplicationStatus =
  | "SUBMITTED"
  | "OA"
  | "PHONE_SCREEN"
  | "INTERVIEW"
  | "OFFER"
  | "REJECTED"
  | "WITHDRAWN"
  | "GHOSTED";

export type RoleType =
  | "FRONTEND"
  | "BACKEND"
  | "FULLSTACK"
  | "MOBILE"
  | "PM"
  | "AI_ML"
  | "DATA"
  | "DEVOPS"
  | "OTHER";

export type ImportanceLevel = "HIGH" | "MEDIUM" | "LOW";

export type SponsorshipStatus = "STATED" | "NOT_STATED" | "UNCLEAR";

export type ResumeType = "BASE" | "OPTIMIZED";

export type EventType =
  | "OA_DEADLINE"
  | "PHONE_SCREEN"
  | "INTERVIEW"
  | "OFFER_DEADLINE"
  | "OTHER";

// ─── Core Models ─────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string | null;
  requiresSponsorship: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Season {
  id: string;
  userId: string;
  name: string;
  isActive: boolean;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
}

export interface Application {
  id: string;
  userId: string;
  seasonId: string | null;
  season?: Season;
  companyName: string;
  positionName: string;
  location: string | null;
  industry: string | null;
  applicationLink: string | null;
  jobDescription: string;
  status: ApplicationStatus;
  dateApplied: string;
  roleType: RoleType | null;
  importance: ImportanceLevel | null;
  sponsorshipStatus: SponsorshipStatus | null;
  createdAt: string;
  updatedAt: string;
}

// ─── API Request/Response Shapes ──────────────────────────────────────────────

export interface ParseJDInput {
  input: string;
  inputType: "url" | "text";
}

export interface ParsedJD {
  companyName: string;
  positionName: string;
  locations: string[];
  industry: string | null;
  roleType: RoleType;
  sponsorshipStatus: SponsorshipStatus;
  sponsorshipNote: string | null;
  importance: ImportanceLevel;
  requiresCitizenshipOrGreenCard: boolean;
  fullText: string;
}

export interface DuplicateMatch {
  applicationId: string;
  companyName: string;
  positionName: string;
  similarity: number;
  dateApplied: string;
}

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  matches: DuplicateMatch[];
}

export interface CreateApplicationBody {
  seasonId?: string;
  companyName: string;
  positionName: string;
  location?: string;
  industry?: string;
  applicationLink?: string;
  jobDescription: string;
  status?: ApplicationStatus;
  dateApplied?: string;
  roleType?: RoleType;
  importance?: ImportanceLevel;
  sponsorshipStatus?: SponsorshipStatus;
}

export interface UpdateApplicationBody extends Partial<CreateApplicationBody> {}

export interface ApplicationListQuery {
  seasonId?: string;
  status?: ApplicationStatus | ApplicationStatus[];
  roleType?: RoleType | RoleType[];
  importance?: ImportanceLevel;
  sponsorship?: SponsorshipStatus;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  limit?: number;
  offset?: number;
}

export interface ApplicationListResponse {
  data: Application[];
  total: number;
  limit: number;
  offset: number;
}

export interface AuthRegisterBody {
  email: string;
  password: string;
  name?: string;
}

export interface AuthLoginBody {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ApiError {
  error: string;
  code: string;
}

export interface SettingsResponse {
  requiresSponsorship: boolean;
  name: string | null;
  email: string;
}

export interface UpdateSettingsBody {
  requiresSponsorship?: boolean;
  name?: string;
}
