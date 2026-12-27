// The root entry is an alias for the methodology workspace, not a second section.
export function activeAdminSection(path: string) {
  const pathname = path.split(/[?#]/)[0].replace(/^\/(?:en|ar)(?=\/)/, "").replace(/\/+$/, "");
  if (pathname === "/admin") return "/admin";
  const section = pathname.split("/")[2];
  return section === "methodologies" ? "/admin" : `/admin/${section}`;
}

export function activeResearchSubLink(path: string): "/admin/research" | "/admin/research/queue" | "/admin/research/settings" | null {
  const pathname = path.split(/[?#]/)[0].replace(/^\/(?:en|ar)(?=\/)/, "").replace(/\/+$/, "");
  if (pathname === "/admin/research/queue") return "/admin/research/queue";
  if (pathname === "/admin/research/settings") return "/admin/research/settings";
  if (pathname === "/admin/research" || pathname.startsWith("/admin/research/")) return "/admin/research";
  return null;
}
