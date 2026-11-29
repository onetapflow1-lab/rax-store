"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { adminSupabase as supabase } from "@/lib/supabase/admin-client";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    async function checkAdminAccess() {
      // Admin login must be accessible without an existing session.
      if (pathname === "/admin/login") {
        if (active) setChecking(false);
        return;
      }

      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          router.replace("/admin/login");
          return;
        }

        const { data: admin, error: adminError } = await supabase
          .from("admin_users")
          .select("user_id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (adminError || !admin) {
          await supabase.auth.signOut();
          router.replace("/admin/login");
          return;
        }

        // Allow the MFA page to handle enrollment and verification.
        if (pathname === "/admin/mfa") {
          if (active) setChecking(false);
          return;
        }

        const { data: assurance, error: assuranceError } =
          await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

        if (assuranceError || assurance?.currentLevel !== "aal2") {
          router.replace("/admin/mfa");
          return;
        }

        if (active) setChecking(false);
      } catch {
        router.replace("/admin/login");
      }
    }

    checkAdminAccess();

    return () => {
      active = false;
    };
  }, [pathname, router]);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Checking admin security...
      </div>
    );
  }

  return <>{children}</>;
}
