"use client";

import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { ALBUM } from "@/content/album";
import { albumAudio, albumState, nextOf, playTrack, stopAlbum, subscribeAlbum, tracksOf } from "@/lib/albumPlayer";

const SERVER = { now: null, playing: false, onStage: false };

/**
 * A small bar that keeps an album track playing after the visitor leaves the album page.
 * It only ever appears once they have pressed play on a track themselves.
 */
export default function MiniPlayer() {
  const { now, playing, onStage } = useSyncExternalStore(subscribeAlbum, albumState, () => SERVER);
  const bar = useRef<HTMLSpanElement>(null);
  const shown = now !== null && !onStage;
  const track = now ? tracksOf(now.side)[now.index] : null;

  // While the album page is not running the show: move on when a track ends, and show progress
  useEffect(() => {
    if (!shown) return;
    const audio = albumAudio();
    audio.playbackRate = 1; // the album page may have left it mid-scratch
    const onEnded = () => {
      const current = albumState().now;
      const next = current && nextOf(current);
      if (next) playTrack(next);
    };
    const onTime = () => {
      if (bar.current) bar.current.style.transform = `scaleX(${audio.duration ? audio.currentTime / audio.duration : 0})`;
    };
    onTime();
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("timeupdate", onTime);
    return () => {
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("timeupdate", onTime);
    };
  }, [shown]);

  // A project video with sound takes over: pause the album so the two never play at once
  useEffect(() => {
    const onPlay = (e: Event) => {
      const video = e.target as HTMLVideoElement;
      if (video.tagName === "VIDEO" && !video.muted && albumState().playing) albumAudio().pause();
    };
    document.addEventListener("play", onPlay, true);
    return () => document.removeEventListener("play", onPlay, true);
  }, []);

  // The phone's lock screen and a keyboard's media keys show and control the track too
  useEffect(() => {
    if (!track || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artists?.length ? track.artists.join(", ") : "Obadiah Bernstein",
      album: ALBUM.title,
      artwork: [{ src: "/album/cover-bagged.webp", sizes: "1200x1200", type: "image/webp" }],
    });
  }, [track]);

  if (!shown || !track) return null;

  return (
    <aside className="mini-player" aria-label="Now playing">
      {/* The record, half out of its sleeve, turning at 33 rpm while the song plays */}
      <Link className="mini-sleeve" href="/album" aria-label={`Back to the album ${ALBUM.title}`}>
        <span className="mini-disc" data-playing={playing}><b /><i /></span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/album/cover-bagged.webp" alt="" width={56} height={56} />
      </Link>
      <Link className="mini-text" href="/album">
        <span>Side {now.side} · Track {now.index + 1}</span>
        <strong>{track.title}</strong>
      </Link>
      <span className="mini-progress" aria-hidden="true"><span ref={bar} /></span>
      <div className="mini-keys">
      <button
        type="button"
        aria-label={playing ? "Pause" : "Play"}
        onClick={() => (playing ? albumAudio().pause() : albumAudio().play().catch(() => {}))}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
          {playing ? <path d="M7 5h4v14H7zM13 5h4v14h-4z" /> : <path d="M8 5v14l11-7z" />}
        </svg>
      </button>
      <button
        type="button"
        aria-label="Next track"
        onClick={() => {
          const next = nextOf(now);
          if (next) playTrack(next);
        }}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
          <path d="M6 5v14l9-7zM16 5h2.5v14H16z" />
        </svg>
      </button>
      <button type="button" aria-label="Stop and close" onClick={stopAlbum}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      </div>
    </aside>
  );
}
