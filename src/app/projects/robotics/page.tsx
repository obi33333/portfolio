import Link from "next/link";
import type { Metadata } from "next";
import ProjectCard from "@/components/ProjectCard";
import { getProjectsByCategory } from "@/content/projects";

export const metadata: Metadata = {
  title: "Robotics / Product Production | Obadiah Bernstein",
  description: "Robots, interactive objects, and physical computing work.",
};

export default function RoboticsSectionPage() {
  const projects = getProjectsByCategory("robotics");

  return (
    <main className="reading">
      <Link href="/projects" className="back">
        ← Back to projects
      </Link>

      <header className="list-page-head">
        <h1 className="display">
          Robotics / Product Production
        </h1>
        <p>
          Physical builds and interactive systems. Most started as cardboard prototypes. My senior thesis is a haptic alarm system designed to reduce alarm fatigue in medical environments.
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
