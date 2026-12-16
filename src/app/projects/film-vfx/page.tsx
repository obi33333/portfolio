import Link from "next/link";
import type { Metadata } from "next";
import ProjectCard from "@/components/ProjectCard";
import { getProjectsByCategory } from "@/content/projects";

export const metadata: Metadata = {
  title: "Film / VFX | Obadiah Bernstein",
  description: "Video, compositing, visuals, and post-production experiments.",
};

export default function FilmVfxSectionPage() {
  const projects = getProjectsByCategory("film-vfx");

  return (
    <main className="reading">
      <Link href="/projects" className="back">
        ← Back to projects
      </Link>

      <header className="list-page-head">
        <h1 className="display">
          Film / VFX
        </h1>
        <p>
          Short films, VFX composites, and video installations. Mostly Blender and TouchDesigner, with some multi-screen and live-routed work mixed in.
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
