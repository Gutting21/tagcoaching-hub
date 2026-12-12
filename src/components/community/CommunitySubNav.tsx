"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function CommunitySubNav({ base }: { base: string }) {
  const pathname = usePathname();
  const items = [
    { href: base, label: "Discussion" },
    { href: `${base}/lessons`, label: "Lessons" },
    { href: `${base}/resources`, label: "Resources" },
  ];

  function isActive(href: string) {
    if (href === base) return pathname === base;
    return pathname.startsWith(href);
  }

  return (
    <div className="flex gap-1 border-b border-slate-200 overflow-x-auto">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`px-3.5 py-2 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition ${
            isActive(item.href)
              ? "border-sky-600 text-sky-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}
