"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import ProjectCard from "@/components/ProjectCard";
import type { Project } from "@/content/projects";

type Category = {
  slug: Project["category"];
  title: string;
  summary: string;
};

type Pinned = {
  title: string;
  label: string;
  text: string;
  href: string;
  linkLabel: string;
  cover: string;
  coverAlt: string;
};

type Props = {
  projects: Project[];
  categories: Category[];
  pinned: Pinned;
};

export default function ProjectsSearch({ projects, categories, pinned }: Props) {
  const [activeTags, setActiveTags] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState(false);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    projects.forEach((p) => p.tags.forEach((t) => tags.add(t)));
    return [...tags].sort();
  }, [projects]);

  const toggleTag = (tag: string) => {
    setActiveTags((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  };

  const isFiltering = activeTags.size > 0;

  const filteredProjects = useMemo(() => {
    if (!isFiltering) return [];
    return projects.filter((p) => p.tags.some((t) => activeTags.has(t)));
  }, [projects, activeTags, isFiltering]);

  return (
    <>
      <div className="filter">
        <button
          type="button"
          className="filter-toggle label"
          aria-expanded={open}
          aria-controls="filter-tags"
          onClick={() => setOpen((o) => !o)}
        >
          Filter by tag{activeTags.size > 0 ? ` (${activeTags.size})` : ""}
          <span aria-hidden="true">{open ? " −" : " +"}</span>
        </button>
        <div className="filter-tags" id="filter-tags" hidden={!open}>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              aria-pressed={activeTags.has(tag)}
              onClick={() => toggleTag(tag)}
            >
              {tag}
            </button>
          ))}
          {isFiltering && (
            <button type="button" className="clear" onClick={() => setActiveTags(new Set())}>
              Clear all ×
            </button>
          )}
        </div>
      </div>

      {isFiltering ? (
        <section className="results" aria-live="polite">
          <p>
            {filteredProjects.length} project{filteredProjects.length !== 1 ? "s" : ""} tagged{" "}
            {[...activeTags].join(", ")}
          </p>
          {filteredProjects.length > 0 && (
            <ul className="rows">
              {filteredProjects.map((project) => (
                <ProjectCard key={project.slug} project={project} />
              ))}
            </ul>
          )}
        </section>
      ) : (
        <>
          <section className="pinned" aria-labelledby="pinned-title">
            <div className="pinned-cover">
              <Image src={pinned.cover} alt={pinned.coverAlt} width={840} height={840} priority />
            </div>
            <div className="pinned-text panel-walnut on-dark">
              <p className="label">{pinned.label}</p>
              <div>
                <h2 className="display" id="pinned-title">{pinned.title}</h2>
                <p>{pinned.text}</p>
                <Link className="more" href={pinned.href}>
                  {pinned.linkLabel}
                  <span className="arrow" aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </section>

          {categories.map((cat, i) => {
            const catProjects = projects.filter((p) => p.category === cat.slug);
            return (
              <section key={cat.slug} id={cat.slug} className="category scroll-mt-8">
                <div className="category-head">
                  <span className="numeral" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                  <h2>
                    <Link href={`/projects/${cat.slug}`} className="no-underline hover:underline">
                      {cat.title}
                    </Link>
                  </h2>
                  <p>{cat.summary}</p>
                </div>
                <ul className="rows">
                  {catProjects.map((project) => (
                    <ProjectCard key={project.slug} project={project} />
                  ))}
                </ul>
              </section>
            );
          })}
        </>
      )}
    </>
  );
}
