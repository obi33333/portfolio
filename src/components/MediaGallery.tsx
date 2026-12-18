"use client";

import { useState } from "react";
import Image from "next/image";
import type { ProjectMedia } from "@/content/projects";

export default function MediaGallery({
  items,
  title,
  keepAudio,
}: {
  items: ProjectMedia[];
  title: string;
  keepAudio?: boolean;
}) {
  const [idx, setIdx] = useState(0);
  const item = items[idx];
  const hasCaptions = items.some((i) => i.caption);

  return (
    <div>
      <div className={item.type === "image" ? "media-frame is-image" : "media-frame"}>
        {item.type === "gif" ? (
          <video key={item.src} src={item.src} autoPlay loop muted playsInline preload="auto" />
        ) : item.type === "video" ? (
          <video key={item.src} src={item.src} controls playsInline preload="metadata" poster={item.poster} muted={!keepAudio} />
        ) : (
          <Image src={item.src} alt={item.alt ?? title} width={1200} height={750} />
        )}
      </div>

      {hasCaptions && item.caption && <p className="caption">{item.caption}</p>}

      {items.length > 1 && (
        <div className="pager">
          <button type="button" aria-label="Previous" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}>
            ←
          </button>
          <span>
            {idx + 1} / {items.length}
          </span>
          <button
            type="button"
            aria-label="Next"
            onClick={() => setIdx((i) => Math.min(items.length - 1, i + 1))}
            disabled={idx === items.length - 1}
          >
            →
          </button>
        </div>
      )}
    </div>
  );
}
