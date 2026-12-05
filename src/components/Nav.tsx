"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export function Nav({
  brand,
  items,
  userName,
}: {
  brand: string;
  items: { href: string; label: string }[];
  userName: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  function isActive(href: string) {
    if (href === "/coach" || href === "/athlete") return pathname === href;
    return pathname.startsWith(href);
  }

  return (
    <header className="sticky top-0 z-20 bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex h-14 items-center justify-between gap-4">
          <span className="font-semibold text-slate-900 whitespace-nowrap flex items-center gap-2 shrink-0">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white text-sm font-bold">
              C
            </span>
            {brand}
          </span>
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <span className="text-sm text-slate-500 hidden sm:inline">{userName}</span>
            <button onClick={handleLogout} className="text-sm font-medium text-slate-600 hover:text-slate-900">
              Sign out
            </button>
          </div>
        </div>
      </div>
      <div className="border-t border-slate-100">
        <nav className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition ${
                isActive(item.href)
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
