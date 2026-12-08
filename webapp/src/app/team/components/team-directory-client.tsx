"use client";

import { useSearchParams } from "next/navigation";
import { TeamDirectory } from "./team-directory";
import { TeamMember } from "@/lib/site-data";

export function TeamDirectoryClient({ allMembers }: { allMembers: TeamMember[] }) {
  const searchParams = useSearchParams();
  const categoryFilter = searchParams.get("category") || "All";

  // Create unique categories with counts
  const categoryCounts = allMembers.reduce((acc, member) => {
    const cat = member.category;
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const categories = ["All", ...Object.keys(categoryCounts).sort()];

  const filteredMembers =
    categoryFilter === "All"
      ? allMembers
      : allMembers.filter((m) => m.category === categoryFilter);

  return (
    <TeamDirectory
      members={filteredMembers}
      categories={categories}
      categoryCounts={categoryCounts}
      activeCategory={categoryFilter}
    />
  );
}
