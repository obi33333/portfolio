import Link from "next/link";
import type { Metadata } from "next";
import ProjectCard from "@/components/ProjectCard";
import { getProjectsByCategory } from "@/content/projects";

export const metadata: Metadata = {
  title: "Professional Experience | Obadiah Bernstein",
  description: "Selected work and roles across teams and studios.",
};

export default function ProfessionalSectionPage() {
  const projects = getProjectsByCategory("professional");

  return (
    <main className="reading">
      <Link href="/projects" className="back">
        ← Back to projects
      </Link>

      <header className="list-page-head">
        <h1 className="display">
          Professional Experience
        </h1>
        <p>
          Jobs and contracted work, covering teaching, software development, live event production, and a cultural preservation project.
        </p>
      </header>

      <ul className="rows">
        {projects.map((project) => (
          <ProjectCard key={project.slug} project={project} />
        ))}
      </ul>
    </main>
  );
}
