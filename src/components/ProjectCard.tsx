"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef } from "react";
import type { Project } from "@/content/projects";

function RowMedia({ project }: { project: Project }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const preview = project.preview;
  if (!preview) return <div className="row-media" />;

  if (preview.type === "gif") {
    return (
      <div className="row-media">
        <video src={preview.src} autoPlay muted playsInline preload="auto" loop />
      </div>
    );
  }

  if (preview.type === "video") {
    return (
      <div className="row-media">
        <video
          ref={videoRef}
          src={preview.src}
          muted
          playsInline
          preload="metadata"
          loop
          onMouseEnter={() => videoRef.current?.play()}
          onMouseLeave={() => {
            if (videoRef.current) {
              videoRef.current.pause();
              videoRef.current.currentTime = 0;
            }
          }}
        />
      </div>
    );
  }

  return (
    <div className="row-media">
      <Image src={preview.src} alt="" width={416} height={260} />
    </div>
  );
}

/** One project as a list row: thumbnail, title, summary. Use inside <ul className="rows">. */
export default function ProjectCard({ project }: { project: Project }) {
  return (
    <li>
      <Link className="row" href={`/projects/${project.slug}`}>
        <RowMedia project={project} />
        <div>
          <h3>{project.title}</h3>
          {project.timeframe && <p className="when">{project.timeframe}</p>}
          <p className="sum">{project.summary}</p>
        </div>
        <span className="go" aria-hidden="true">→</span>
      </Link>
    </li>
  );
}
