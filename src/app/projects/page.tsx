import ProjectsSearch from "@/components/ProjectsSearch";
import { getAllProjects } from "@/content/projects";
import type { Project } from "@/content/projects";
import { ALBUM } from "@/content/album";

const CATEGORIES: { slug: Project["category"]; title: string; summary: string }[] = [
  {
    slug: "professional",
    title: "Professional Experience",
    summary: "Jobs and contracted roles I've held.",
  },
  {
    slug: "robotics",
    title: "Robotics / Product Production",
    summary: "Electronics, robots, and hands-on physical computing.",
  },
  {
    slug: "film-vfx",
    title: "Film / VFX",
    summary: "Short films, VFX composites, and video work.",
  },
  {
    slug: "one-day",
    title: "One Day Projects",
    summary: "Quick experiments and builds I made in a day.",
  },
];

const PINNED = {
  title: ALBUM.title,
  label: "Pinned / Album",
  text: "EDM mixed with acoustic instruments and vocals. About nine months of work, made with friends.",
  href: "/album",
  linkLabel: "Open the album",
  cover: "/Albumcovernotcrooked1.png",
  coverAlt: `Cover of the album ${ALBUM.title}`,
};

export default function ProjectsPage() {
  const projects = getAllProjects();
  return (
    <main>
      <section className="masthead">
        <h1 className="display">Projects</h1>
        <p>Professional work, robotics and product builds, film and VFX, and things made in a single day.</p>
      </section>

      <ProjectsSearch projects={projects} categories={CATEGORIES} pinned={PINNED} />
    </main>
  );
}
