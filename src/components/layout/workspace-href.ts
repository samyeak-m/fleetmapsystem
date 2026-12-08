"use client";
import { usePathname } from "next/navigation";

/** Role pages are also mounted inside the admin console; keep their links there. */
export function useWorkspaceHref() {
  const inAdmin = usePathname()?.startsWith("/admin/") ?? false;
  return (path: string) => (inAdmin && !path.startsWith("/admin/") ? `/admin${path}` : path);
}
