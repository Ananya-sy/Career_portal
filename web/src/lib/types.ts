export type EmploymentType = "full_time" | "part_time" | "contract" | "internship";
export type WorkMode = "onsite" | "remote" | "hybrid";
export type StaffRole = "admin" | "recruiter" | "hiring_manager";

export interface Department { id: string; name: string }
export interface Question { id: string; label: string; required: boolean }

export interface Job {
  id: string;
  job_code?: string;
  title: string;
  slug: string;
  location: string;
  employment_type: EmploymentType;
  work_mode: WorkMode;
  salary_range: string | null;
  published_at: string | null;
  closes_at: string | null;
  department: Department | null;
  description?: string;
  requirements?: string;
  questions?: Question[];
  status?: "draft" | "open" | "closed";
  visibility?: "public" | "internal";
  hiring_manager_id?: string | null;
  department_id?: string | null;
}

export interface Stage { id: string; name: string; position: number; is_terminal: boolean }

export interface Staff { id: string; email: string; full_name: string | null; role: StaffRole }

export const EMPLOYMENT_LABEL: Record<EmploymentType, string> = {
  full_time: "Full time",
  part_time: "Part time",
  contract: "Contract",
  internship: "Internship",
};
export const MODE_LABEL: Record<WorkMode, string> = { onsite: "On-site", remote: "Remote", hybrid: "Hybrid" };

export const fmtDate = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";

export interface Experience { title: string; company: string; start?: string; end?: string; description?: string }
export interface Education { school: string; degree?: string; start?: string; end?: string }

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  headline: string | null;
  location: string | null;
  about: string | null;
  avatar_url: string | null;
  skills: string[];
  experience: Experience[];
  education: Education[];
  resume_name: string | null;
  resume_uploaded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Me {
  profile: Profile;
  staff: { id: string; role: StaffRole; full_name: string | null; email: string } | null;
  providers: string[];
}

export const ROLE_LABEL: Record<StaffRole, string> = {
  admin: "Admin",
  recruiter: "HR / Recruiter",
  hiring_manager: "Hiring manager",
};
