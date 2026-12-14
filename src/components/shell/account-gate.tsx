import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { getProfile } from "@/lib/account.functions";
import { SchoolProvider } from "@/lib/school";
import type { Profile } from "@/lib/account";

export function AccountGate({ children }: { children: ReactNode }) {
  const { user, isPending } = useCurrentUserState();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (!user) return;
    let live = true;
    getProfile()
      .then((row) => {
        if (!live) return;
        if (!row) {
          void navigate({ to: "/conta" });
          return;
        }
        setProfile(row);
        setAllowed(true);
      })
      .catch(() => {
        if (live) void navigate({ to: "/conta" });
      });
    return () => {
      live = false;
    };
  }, [user?.id, navigate]);

  if (isPending || (user && !allowed)) return <div className="min-h-screen bg-bg" />;
  if (!user) return <RedirectToSignIn />;
  return <SchoolProvider profile={profile}>{children}</SchoolProvider>;
}