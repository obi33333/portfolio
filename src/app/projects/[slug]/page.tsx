import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getAllProjects, getProjectBySlug } from "@/content/projects";
import type { Project, ProjectMedia } from "@/content/projects";
import MediaGallery from "@/components/MediaGallery";
import ModelViewer from "@/components/ModelViewer";

export function generateStaticParams() {
  return getAllProjects()
    .filter((p) => !["capstone", "t0-b1", "jenga-mimic", "home-system"].includes(p.slug))
    .map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const project = getProjectBySlug(decodeURIComponent(rawSlug));
  if (!project) return { title: "Project not found" };
  return {
    title: `${project.title} | Obadiah Bernstein`,
    description: project.summary,
  };
}

const CATEGORY_LABELS: Record<string, string> = {
  "one-day": "One Day Projects",
  robotics: "Robotics / Product Production",
  "film-vfx": "Film / VFX",
  professional: "Professional Experience",
};

function MediaItem({
  item,
  title,
  keepAudio,
}: {
  item: ProjectMedia;
  title: string;
  keepAudio?: boolean;
}) {
  if (item.type === "gif") {
    return (
      <div className="media-frame">
        <video src={item.src} autoPlay loop muted playsInline preload="auto" />
      </div>
    );
  }
  if (item.type === "video") {
    return (
      <div className="media-frame">
        <video src={item.src} controls playsInline preload="metadata" poster={item.poster} muted={!keepAudio} />
      </div>
    );
  }
  return (
    <div className="media-frame is-image">
      <Image src={item.src} alt={item.alt ?? title} width={1200} height={750} />
    </div>
  );
}

const LINK_LABELS: [keyof NonNullable<Project["links"]>, string][] = [
  ["github", "GitHub"],
  ["live", "Live demo"],
  ["article", "Article"],
  ["youtube", "Watch on YouTube"],
  ["filmfreeway", "Full credits on FilmFreeway"],
  ["repo", "Repository"],
  ["pdf", "Presentation"],
];

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug: rawSlug } = await params;
  const project = getProjectBySlug(decodeURIComponent(rawSlug));
  if (!project) notFound();

  const allMedia = project.media ?? [];

  const useGallery = allMedia.some((m) => m.caption) || allMedia.length > 1;

  const links = LINK_LABELS.filter(([key]) => project.links?.[key]);

  return (
    <main className="reading">
      <Link href={`/projects/${project.category}`} className="back">
        ← {CATEGORY_LABELS[project.category]}
      </Link>

      <header className="reading-head reading-inner">
        <p className="label">{CATEGORY_LABELS[project.category]}</p>
        <h1 className="display">{project.title}</h1>
        {project.timeframe && <p className="when">{project.timeframe}</p>}
        <p className="lede">{project.summary}</p>

        {project.tags.length > 0 && (
          <ul className="tags">
            {project.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        )}

        {links.length > 0 && (
          <div className="links">
            {links.map(([key, label]) => (
              project.links![key]!.startsWith("/") && key === "article" ? (
                // A write-up on this site opens in the same tab
                <Link key={key} className="more" href={project.links![key]!}>
                  Read the article
                  <span className="arrow" aria-hidden="true">→</span>
                </Link>
              ) : (
                <a key={key} className="more" href={project.links![key]} target="_blank" rel="noreferrer">
                  {label}
                  <span className="arrow" aria-hidden="true">↗</span>
                </a>
              )
            ))}
          </div>
        )}
      </header>

      <section className="prose reading-inner">
        {project.body.map((para, idx) => (
          <p key={idx}>{para}</p>
        ))}
        {project.credits && (
          <dl className="spec">
            {project.credits.map((c) => (
              <div key={c.role}>
                <dt>{c.role}</dt>
                <dd>{c.names}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {project.links?.model && (
        <section>
          <p className="label section-label">Interactive 3D model</p>
          <div className="model-frame">
            <ModelViewer
              src={project.links.model}
              alt={`${project.title} 3D model`}
              cameraControls
              disableZoom={false}
              reveal="auto"
              interactionPrompt="none"
            />
          </div>
          <p className="caption">Drag to turn. Scroll to zoom.</p>
        </section>
      )}

      {allMedia.length > 0 && (
        <section className="reading-inner" style={{ maxWidth: "60rem" }}>
          <p className="label section-label">Media</p>
          {useGallery ? (
            <MediaGallery items={allMedia} title={project.title} keepAudio={project.keepAudio} />
          ) : (
            <div className="space-y-4">
              {allMedia.map((item, i) => (
                <MediaItem key={i} item={item} title={project.title} keepAudio={project.keepAudio} />
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
