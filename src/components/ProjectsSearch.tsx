"use client";

import { closeAlbum } from "@/lib/albumPlayer";
import { useState, useMemo, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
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

// Where the bagged cover sits on the album page, as fractions of the stage height (measured from the 3D scene)
const ALBUM_STILL = { size: 0.853, phoneWidth: 0.969, dx: -0.005, dy: -0.014 };

export default function ProjectsSearch({ projects, categories, pinned }: Props) {
  const [activeTags, setActiveTags] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState(false);

  const router = useRouter();
  const coverRef = useRef<HTMLImageElement>(null);
  const flying = useRef<HTMLElement[]>([]);
  // The flying cover lives on <body>; take it away once this page is replaced by the album page
  useEffect(() => () => flying.current.forEach((el) => el.remove()), []);

  // The cover grows from the card to the spot where the album page draws the 3D cover, then that page opens
  const openAlbum = (e: React.MouseEvent) => {
    const img = coverRef.current;
    if (!img || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    closeAlbum(); // arriving this way always starts from the closed cover, even if it was opened earlier
    if (flying.current.length) return e.preventDefault();
    e.preventDefault();
    router.prefetch(pinned.href);

    const from = img.getBoundingClientRect();
    const headerH = (document.querySelector("main")?.getBoundingClientRect().top ?? 0) + window.scrollY;
    const stageH = window.innerHeight - 56; // the album stage is the screen minus 56px
    let size = stageH * ALBUM_STILL.size;
    size = Math.min(size, window.innerWidth * ALBUM_STILL.phoneWidth);
    const cx = window.innerWidth / 2 + stageH * ALBUM_STILL.dx;
    const cy = headerH + stageH / 2 + stageH * ALBUM_STILL.dy;

    const veil = document.createElement("div");
    veil.className = "album-veil";
    const clone = img.cloneNode() as HTMLImageElement;
    clone.className = "album-flying";
    Object.assign(clone.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
    document.body.append(veil, clone);
    flying.current = [veil, clone];
    img.style.visibility = "hidden";

    const move = `translate(${cx - (from.left + from.width / 2)}px, ${cy - (from.top + from.height / 2)}px) scale(${size / from.width})`;
    // If the browser cannot run the animation for any reason, the link still opens the album
    const go = () => router.push(pinned.href);
    try {
      veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: "ease-out", fill: "forwards" });
      clone
        .animate([{ transform: "none" }, { transform: move }], { duration: 650, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)", fill: "forwards" })
        .finished.then(go, go);
    } catch {
      go();
    }
  };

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
    // Each tag picked narrows the list: a project must carry all of them
    return projects.filter((p) => [...activeTags].every((t) => p.tags.includes(t)));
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
            {[...activeTags].join(" and ")}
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
              <Link href={pinned.href} onClick={openAlbum} aria-label={pinned.linkLabel}>
                <Image ref={coverRef} src={pinned.cover} alt={pinned.coverAlt} width={840} height={840} priority />
              </Link>
            </div>
            <div className="pinned-text panel-walnut on-dark">
              <p className="label">{pinned.label}</p>
              <div>
                <h2 className="display" id="pinned-title">{pinned.title}</h2>
                <p>{pinned.text}</p>
                <Link className="more" href={pinned.href} onClick={openAlbum}>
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
