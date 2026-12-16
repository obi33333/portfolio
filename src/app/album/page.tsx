import Link from "next/link";
import AlbumScene from "@/components/AlbumScene";
import { ALBUM } from "@/content/album";

export const metadata = {
  title: `${ALBUM.title} | Obadiah Bernstein`,
  description: "Art is an Offer — an album by Obadiah Bernstein.",
};

export default function AlbumPage() {
  return (
    <main className="relative flex-1">
      {/* Title overlay — top center */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 pointer-events-none select-none text-center">
        <p className="font-sans text-xs font-semibold uppercase tracking-[0.16em] text-black/60">
          Album
        </p>
        <h1 className="mt-1 font-sans text-lg font-semibold tracking-tight text-black/80">
          {ALBUM.title}
        </h1>
      </div>

      {/* Back link — top-right corner */}
      <Link
        href="/projects"
        className="absolute top-4 right-6 z-10 font-sans text-sm text-black/60 hover:text-black transition-colors"
      >
        ← Projects
      </Link>

      <AlbumScene />
    </main>
  );
}
