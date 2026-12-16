import Link from "next/link";
import type { Metadata } from "next";
import ProjectCard from "@/components/ProjectCard";
import { getProjectsByCategory } from "@/content/projects";

export const metadata: Metadata = {
  title: "One Day Projects | Obadiah Bernstein",
  description: "Fast builds and experiments made in a single day.",
};

export default function OneDaySectionPage() {
  const projects = getProjectsByCategory("one-day");

  return (
    <main className="reading">
      <Link href="/projects" className="back">
        ← Back to projects
      </Link>

      <header className="list-page-head">
        <h1 className="display">
          One Day Projects
        </h1>
        <p>
          Projects I built in a day, usually to test an idea or just see if something would work. Covers code, hardware, and a bit of everything else.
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
