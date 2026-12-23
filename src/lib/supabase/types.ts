export type Role = "job_seeker" | "employer" | "admin";
export type PublicRole = Exclude<Role, "admin">;

export type Profile = {
  id: string;
  email: string;
  role: Role;
  full_name: string | null;
  location: string | null;
  availability: string | null;
  onboarding_completed: boolean;
  status: "active" | "suspended";
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Pick<Profile, "id" | "email"> & { role: PublicRole; full_name?: string | null; location?: string | null; availability?: string | null };
        Update: Partial<Pick<Profile, "full_name" | "location" | "availability" | "onboarding_completed">>;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
