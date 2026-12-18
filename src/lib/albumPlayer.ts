import { ALBUM } from "@/content/album";

/**
 * The album's one audio element and what it is playing. It lives outside any page so a song
 * keeps playing when the visitor leaves the album page; the mini player in the layout and the
 * 3D album scene both drive it through here.
 */

export type Side = "A" | "B";
export type Now = { side: Side; index: number };
type State = {
  now: Now | null;      // the track that is loaded, or null when nothing has been started
  playing: boolean;     // whether it is making sound right now
  onStage: boolean;     // true while the album page shows its own track list (the mini player hides)
};

let state: State = { now: null, playing: false, onStage: false };
const listeners = new Set<() => void>();
let audio: HTMLAudioElement | null = null;

export const tracksOf = (side: Side) => (side === "A" ? ALBUM.tracks : ALBUM.bonusTracks);

export function albumAudio(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio();
    audio.preload = "auto";
    const sync = () => set({ playing: !audio!.paused && !audio!.ended });
    audio.addEventListener("play", sync);
    audio.addEventListener("pause", sync);
    audio.addEventListener("ended", sync);
  }
  return audio;
}

function set(patch: Partial<State>) {
  const next = { ...state, ...patch };
  if (next.now === state.now && next.playing === state.playing && next.onStage === state.onStage) return;
  state = next;
  listeners.forEach((l) => l());
}

export const albumState = () => state;
export const subscribeAlbum = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const setNow = (now: Now | null) => set({ now });
export const setOnStage = (onStage: boolean) => set({ onStage });

// Whether the visitor has already taken the record out of its sleeve on this visit. Coming back to the album
// page then shows it out already, without making them open it again. A fresh load of the site starts closed.
let opened = false;
export const albumOpened = () => opened;
export const markAlbumOpened = () => {
  opened = true;
};
/** Clicking the album on the Projects page starts it from the closed cover again, so the zoom-in lands on a cover. */
export const closeAlbum = () => {
  opened = false;
};

/** Load and start a track. */
export function playTrack(now: Now) {
  const track = tracksOf(now.side)[now.index];
  if (!track?.src) return;
  const a = albumAudio();
  a.pause();
  a.src = track.src;
  a.playbackRate = 1;
  a.load();
  a.play().catch(() => {});
  set({ now });
}

/** The next track that has audio, running on from side A into side B and round again. */
export function nextOf(now: Now): Now | null {
  const order: Now[] = [
    ...ALBUM.tracks.map((_, index) => ({ side: "A" as Side, index })),
    ...ALBUM.bonusTracks.map((_, index) => ({ side: "B" as Side, index })),
  ];
  const at = order.findIndex((o) => o.side === now.side && o.index === now.index);
  for (let step = 1; step <= order.length; step++) {
    const candidate = order[(at + step) % order.length];
    if (tracksOf(candidate.side)[candidate.index]?.src) return candidate;
  }
  return null;
}

/** Stop the music and forget the track (the mini player's close button). */
export function stopAlbum() {
  albumAudio().pause();
  set({ now: null });
}
