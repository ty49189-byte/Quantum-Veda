"use client";

import { useSearchParams } from "next/navigation";
import { ProjectWorkbench } from "./project-workbench";
import { Project } from "@/lib/site-data";

export function ProjectWorkbenchClient({ allProjects }: { allProjects: Project[] }) {
  const searchParams = useSearchParams();
  const projectId = searchParams.get("project") || allProjects[0]?.id;
  const categoryFilter = searchParams.get("category") || "All";

  const selectedProject = allProjects.find((p) => p.id === projectId) || allProjects[0];
  const categories = ["All", ...Array.from(new Set(allProjects.map((p) => p.category)))];

  const filteredProjects =
    categoryFilter === "All"
      ? allProjects
      : allProjects.filter((p) => p.category === categoryFilter);

  return (
    <ProjectWorkbench
      projects={filteredProjects}
      categories={categories}
      activeCategory={categoryFilter}
      selectedProject={selectedProject}
    />
  );
}
