"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { albumAudio, albumOpened, albumState, markAlbumOpened, setNow, setOnStage } from "@/lib/albumPlayer";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { ALBUM } from "@/content/album";

type Phase = "idle" | "opening" | "revealed" | "playing";
type Side  = "A" | "B";

// The track labels and the lines to them are laid out from where the record really is on screen (measured from
// the 3D scene every frame). When the window is too narrow for the labels, the record itself moves left and
// shrinks to make room, so the lines always start on the record and end at a label.
const LABEL_WIDTH = 230;  // px kept free to the right of the rail for a title and its notes
const RAIL_GAP    = 48;   // least distance, px, from the record's edge to the rail
const EDGE        = 24;   // least distance, px, from the record to the left edge of the stage
const LIST_BELOW  = 900;  // narrower than this the record would get small and the labels cramped: the tracks become a list under it
const SPREAD      = { A: 1.12, B: 0.8 }; // labels fan this many radii above and below the centre
const ROW_MIN     = 46;   // least distance, px, between two labels

type Measured = { cx: number; cy: number; r: number; w: number; h: number };

// Scratch physics constants — must stay in sync with the tick-loop spin rate
const NORMAL_SPIN     = Math.PI * 0.8; // rad/s: the record's autonomous spin speed
const DRAG_TO_RAD     = 0.05;          // px → rad conversion (visual only)
const SCRATCH_1X_PX_S = 280;          // cursor px/s that equals 1× playback rate

// Build a reversed copy of an AudioBuffer for backward scratch playback
function reverseBuffer(ctx: AudioContext, buf: AudioBuffer): AudioBuffer {
  const out = ctx.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const src = buf.getChannelData(c);
    const dst = out.getChannelData(c);
    for (let n = 0; n < buf.length; n++) dst[n] = src[buf.length - 1 - n];
  }
  return out;
}

// Groove radii as a fraction of the record's radius — outer track first.
// Pushed close to 1.0 so lines appear to touch the record's visual edge.
const A_RADII = [0.97, 0.90, 0.81, 0.72, 0.63, 0.52, 0.43];
const B_RADII = [0.96, 0.83, 0.68, 0.53];

/** Where everything goes, in px inside the stage, for a record measured at `m`. */
function layOut(m: Measured, side: Side, count: number, open: { index: number; height: number } | null) {
  const rail = Math.min(m.cx + m.r + Math.max(RAIL_GAP, m.r * 0.5), m.w - LABEL_WIDTH);
  const wide = m.w >= LIST_BELOW;
  // Labels fan out around the record's centre, never closer together than ROW_MIN, and stay on the stage
  const span = Math.min(Math.max(m.r * SPREAD[side], (ROW_MIN * (count - 1)) / 2), Math.max(60, (m.h - 136) / 2));
  const mid = Math.min(Math.max(m.cy, 56 + span), Math.max(56 + span, m.h - 80 - span));
  const radii = side === "A" ? A_RADII : B_RADII;
  const gap = count > 1 ? (2 * span) / (count - 1) : 0;
  const open_i = open ? open.index : count;
  const push = open && open.index < count - 1 ? Math.max(0, 44 + open.height - gap) : 0;
  const lift = Math.min(Math.max(0, mid + span + push + (open && open.index === count - 1 ? open.height : 0) - (m.h - 64)), Math.max(0, mid - span - 56));
  const rows = Array.from({ length: count }, (_, i) => {
    let y = count > 1 ? mid - span + (2 * span * i) / (count - 1) : mid;
    // The playing track shows its notes under its title: the labels after it move down to make room,
    // and the whole stack moves back up if that would run off the stage
    y += i > open_i ? push : 0;
    y -= lift;
    // The line leaves the record at this track's groove, heading straight for its label
    const dx = rail - m.cx;
    const dy = y - m.cy;
    const len = Math.hypot(dx, dy) || 1;
    const g = (radii[i] ?? 0.5) * m.r;
    return { y, sx: m.cx + (dx / len) * g, sy: m.cy + (dy / len) * g };
  });
  return { rail, wide, rows };
}

export default function AlbumScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef    = useRef<HTMLCanvasElement>(null);
  const audioRef     = useRef<HTMLAudioElement | null>(null); // the site-wide album audio, shared with the mini player

  const [phase,        setPhase]        = useState<Phase>("idle");
  const [activeTrack,  setActiveTrack]  = useState<number | null>(null);
  const [side,         setSide]         = useState<Side>("A");
  const [hoveredTrack, setHoveredTrack] = useState<number | null>(null);
  const [modelLoaded,  setModelLoaded]  = useState(false);
  const [measured,     setMeasured]     = useState<Measured | null>(null);
  // True when the record was already taken out earlier in this visit: no closed cover, no "opening" this time
  const [returning] = useState(albumOpened);
  // True when 3D could not start here (no WebGL, a blocked graphics driver, a model that failed to download).
  // The page then shows the cover as a picture with the track list under it, so the music still plays.
  const [flat, setFlat] = useState(false);
  const loadScratchRef = useRef<(src: string) => void>(() => {});

  const phaseRef       = useRef<Phase>("idle");
  const activeTrackRef = useRef<number | null>(null);
  const sideRef        = useRef<Side>("A");
  const flipRef        = useRef({ current: 0, target: 0 });
  // Scratch state — visual (angularVel) and audio (audioRate) tracked independently
  const scratchRef = useRef({
    active:        false,
    lastX:         0,
    lastTimestamp: 0,
    angularVel:    NORMAL_SPIN, // rad/s — drives visual spin + inertia
    audioRate:     1.0,         // audio-time / real-time ratio (+ = fwd, - = back)
  });

  // Web Audio scratch engine — buffers loaded in background when a track starts
  const audioCtxRef    = useRef<AudioContext | null>(null);
  const fwdBufRef      = useRef<AudioBuffer | null>(null);
  const revBufRef      = useRef<AudioBuffer | null>(null);
  const scratchSrcRef  = useRef<AudioBufferSourceNode | null>(null);
  const scratchGainRef = useRef<GainNode | null>(null);
  const scratchPosRef  = useRef(0);         // playhead in audio-seconds
  const scratchDirRef  = useRef<1 | -1>(1); // direction of current source node
  const loadedForRef   = useRef("");         // URL whose buffer is in fwdBufRef/revBufRef

  const commitPhase = useCallback((p: Phase) => {
    // Coming back to the album while a song is still playing from an earlier visit: once the record is
    // out, pick that song up again (its side, its highlighted title) instead of showing nothing playing
    const carried = albumState().now;
    if (p === "revealed" && carried && activeTrackRef.current === null && audioRef.current && !audioRef.current.paused) {
      sideRef.current = carried.side;
      setSide(carried.side);
      flipRef.current.target = carried.side === "B" ? Math.PI : 0;
      activeTrackRef.current = carried.index;
      setActiveTrack(carried.index);
      p = "playing";
    } else if (p === "revealed" && carried && activeTrackRef.current === null) {
      setNow(null); // it was paused in the mini player: back here it simply is not playing
    }
    if (p === "revealed" || p === "playing") markAlbumOpened();
    phaseRef.current = p;
    setPhase(p);
    setOnStage(p === "revealed" || p === "playing");
  }, []);

  // The audio element outlives this page. This runs before every other effect here.
  useEffect(() => {
    audioRef.current = albumAudio();
    return () => {
      setOnStage(false);
      if (audioRef.current) audioRef.current.playbackRate = 1;
    };
  }, []);

  const commitSide = useCallback((s: Side) => {
    sideRef.current = s;
    setSide(s);
  }, []);

  useEffect(() => {
    const canvas    = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let disposed = false;
    let frame    = 0;
    let cleanup: (() => void) | undefined;

    (async () => {
      if (disposed) return;
      try {

      // ── Renderer ──────────────────────────────────────────────────────────
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      // Sharpness is traded for smoothness on machines that struggle: see the frame timer in tick()
      let ratio = Math.min(window.devicePixelRatio, 2);
      let lastFrame = 0;
      let slowFrames = 0;
      renderer.setPixelRatio(ratio);
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      // ── Scene & camera ────────────────────────────────────────────────────
      const scene  = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(28, 1, 0.01, 100);
      camera.position.set(0, 0, 5);

      let baseZ = 5; // camera distance while the album is closed
      const resize = () => {
        const w = container.clientWidth;
        const h = container.clientHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // Phones only: step the camera back so the album fits the width. Wider screens are untouched.
        baseZ = 5 * Math.max(1, 0.88 / camera.aspect); // a stage narrower than it is tall: step back so the cover fits across
        if (phaseRef.current === "idle" || phaseRef.current === "opening") camera.position.z = baseZ;
        camera.updateProjectionMatrix();
      };

      // ── Lights ────────────────────────────────────────────────────────────
      scene.add(new THREE.AmbientLight(0xffffff, 1.4));
      const key = new THREE.DirectionalLight(0xffffff, 2.8);
      key.position.set(2, 4, 3);
      scene.add(key);
      const fill = new THREE.DirectionalLight(0xffffff, 0.7);
      fill.position.set(-3, 1, -2);
      scene.add(fill);

      // ── Model group ───────────────────────────────────────────────────────
      const modelGroup = new THREE.Group();
      scene.add(modelGroup);
      modelGroup.rotation.x =  0;
      modelGroup.rotation.y = -Math.PI / 2;
      modelGroup.rotation.z = -Math.PI / 2;

      // ── Load GLBs ─────────────────────────────────────────────────────────
      // The .opt files are the same models with 2048 px WebP textures and Meshopt-compressed geometry
      // (about 5 MB in all, down from 57 MB).
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      const MODEL_PATHS = [
        "/album/model/Parts/record.opt.glb",
        "/album/model/Parts/recordCase.opt.glb",
        "/album/model/Parts/recordBag.opt.glb",
      ];

      type GLTF = { scene: THREE.Object3D; animations: THREE.AnimationClip[] };
      const gltfs: GLTF[] = await Promise.all(
        MODEL_PATHS.map(
          (path) =>
            new Promise<GLTF>((resolve, reject) =>
              loader.load(path, resolve as (g: unknown) => void, undefined, reject)
            )
        )
      );
      if (disposed) return;
      setModelLoaded(true);

      const mixers:         THREE.AnimationMixer[]  = [];
      const openingActions: THREE.AnimationAction[] = [];
      const bagActions      = new Set<THREE.AnimationAction>();
      let   finishedCount = 0;
      let   totalActions  = 0;
      const allObjects: THREE.Object3D[] = [];
      let   recordPivot: THREE.Group | null = null;

      gltfs.forEach((gltf, gltfIdx) => {
        modelGroup.add(gltf.scene);
        allObjects.push(gltf.scene);

        if (gltf.animations.length > 0) {
          const mixer = new THREE.AnimationMixer(gltf.scene);
          gltf.animations.forEach((clip) => {
            const action = mixer.clipAction(clip);
            action.loop              = THREE.LoopOnce;
            action.clampWhenFinished = true;
            openingActions.push(action);
            if (gltfIdx === 2) bagActions.add(action); // index 2 = recordBag.glb
            totalActions++;
          });
          mixer.addEventListener("finished", () => {
            finishedCount++;
            if (finishedCount >= totalActions && phaseRef.current === "opening") {
              commitPhase("revealed");
            }
          });
          mixers.push(mixer);
        }
      });

      // Make record double-sided so the B-side flip shows geometry
      gltfs[0].scene.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => { m.side = THREE.DoubleSide; });
      });

      // ── Centre the assembled model at the origin ───────────────────────────
      const box    = new THREE.Box3().setFromObject(modelGroup);
      const centre = box.getCenter(new THREE.Vector3());
      modelGroup.position.sub(centre);

      // ── Build a pivot group centred on the record's bounding box ───────────
      modelGroup.updateWorldMatrix(true, true);
      const recWorldBox    = new THREE.Box3().setFromObject(gltfs[0].scene);
      const recWorldCenter = recWorldBox.getCenter(new THREE.Vector3());
      const recLocalCenter = modelGroup.worldToLocal(recWorldCenter.clone());
      const recAt     = new THREE.Vector3();
      const recEdge   = new THREE.Vector3();
      const probe     = new THREE.Vector3();
      const homeX     = modelGroup.position.x;
      let   shiftX    = 0; // how far the whole model has been slid left to make room for the labels, world units
      let   lastMeasure = "";
      /** The record's radius in world units, as it is right now (its size is animated, and it spins). */
      const recordRadius = () => {
        let R = 0;
        recordPivot?.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (!mesh.isMesh) return;
          if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
          // Half the mesh's size along each of its own axes, at its real scale. The mesh is not scaled evenly
          // (its thickness is stretched), so each axis is measured with its own scale. The largest is the radius.
          const half = mesh.geometry.boundingBox!.getSize(probe).multiplyScalar(0.5);
          const e = mesh.matrixWorld.elements;
          R = Math.max(
            R,
            half.x * Math.hypot(e[0], e[1], e[2]),
            half.y * Math.hypot(e[4], e[5], e[6]),
            half.z * Math.hypot(e[8], e[9], e[10]),
          );
        });
        return R;
      };
      /**
       * Once the record is out: pull the camera back and slide the model left just enough that the record,
       * a gap and the labels all fit across the stage. On a wide window this changes nothing.
       */
      const makeRoom = (delta: number) => {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const open = phaseRef.current === "revealed" || phaseRef.current === "playing";
        let wantZ = baseZ;
        let wantX = 0;
        if (open && recordPivot && w >= LIST_BELOW) {
          recordPivot.getWorldPosition(recAt);
          const R = recordRadius();
          const half = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
          const natural = h / 2 / (half * (baseZ - recAt.z)); // px per world unit at the resting distance
          const rMax = Math.max(70, (w - LABEL_WIDTH - RAIL_GAP - EDGE) / 2);
          const k = Math.min(natural, rMax / R);
          wantZ = recAt.z + h / 2 / (half * k);
          const cxNatural = w / 2 + (recAt.x - shiftX) * k;
          const cxMax = w - LABEL_WIDTH - RAIL_GAP - R * k;
          wantX = Math.min(0, (cxMax - cxNatural) / k);
        } else if (open && recordPivot) {
          // List view: keep the record clear of the track list along the bottom of the stage
          recordPivot.getWorldPosition(recAt);
          const half = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
          const natural = h / 2 / (half * (baseZ - recAt.z));
          const k = Math.min(natural, Math.max(70, h / 2 - 100) / recordRadius(), Math.max(70, w / 2 - 20) / recordRadius());
          wantZ = recAt.z + h / 2 / (half * k);
        }
        const ease = Math.min(1, delta * 5);
        shiftX += (wantX - shiftX) * ease;
        modelGroup.position.x = homeX + shiftX;
        camera.position.z += (wantZ - camera.position.z) * ease;
      };
      /** Find the record's centre and radius on screen, and pass them on when they change. */
      const measure = () => {
        if (!recordPivot) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        recordPivot.getWorldPosition(recAt);
        recEdge.copy(recAt).x += recordRadius();
        recAt.project(camera);
        recEdge.project(camera);
        const cx = ((recAt.x + 1) / 2) * w;
        const cy = ((1 - recAt.y) / 2) * h;
        const r  = ((recEdge.x - recAt.x) / 2) * w;
        const key = `${Math.round(cx)},${Math.round(cy)},${Math.round(r)},${w},${h}`;
        if (key === lastMeasure) return;
        lastMeasure = key;
        setMeasured({ cx, cy, r, w, h });
      };

      recordPivot = new THREE.Group();
      recordPivot.position.copy(recLocalCenter);
      modelGroup.add(recordPivot);

      modelGroup.remove(gltfs[0].scene);
      gltfs[0].scene.position.sub(recLocalCenter);
      recordPivot.add(gltfs[0].scene);

      // ── Raycasting ────────────────────────────────────────────────────────
      const raycaster = new THREE.Raycaster();
      const ptrNDC    = new THREE.Vector2();
      let   ptrDownX  = 0;
      let   ptrDownY  = 0;

      const collectMeshes = (): THREE.Object3D[] => {
        const out: THREE.Object3D[] = [];
        allObjects.forEach((obj) =>
          obj.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) out.push(child);
          })
        );
        return out;
      };

      // Only the record geometry — used to gate scratch so UI buttons still work
      const collectRecordMeshes = (): THREE.Object3D[] => {
        const out: THREE.Object3D[] = [];
        recordPivot?.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) out.push(child);
        });
        return out;
      };

      // ── Web Audio scratch helpers ─────────────────────────────────────────
      const stopScratchSrc = () => {
        const s = scratchSrcRef.current;
        if (s) { try { s.stop(0); } catch {} s.disconnect(); scratchSrcRef.current = null; }
      };

      // Start an AudioBufferSourceNode at |pos| seconds in the original audio.
      // dir=1 plays forward, dir=-1 plays backward (reversed buffer).
      const playScratchFrom = (pos: number, dir: 1 | -1, rate: number) => {
        const ctx  = audioCtxRef.current;
        const fwd  = fwdBufRef.current;
        const rev  = revBufRef.current;
        const gain = scratchGainRef.current;
        if (!ctx || !fwd || !rev || !gain) return;
        if (ctx.state === "suspended") ctx.resume();
        stopScratchSrc();
        const buf    = dir === 1 ? fwd : rev;
        const offset = dir === 1 ? pos : Math.max(0, fwd.duration - pos);
        const src    = ctx.createBufferSource();
        src.buffer   = buf;
        src.playbackRate.value = Math.max(0.01, rate);
        src.connect(gain);
        src.start(0, Math.min(buf.duration - 0.001, Math.max(0, offset)));
        scratchSrcRef.current = src;
        scratchDirRef.current = dir;
      };

      const onPointerDown = (e: PointerEvent) => {
        ptrDownX = e.clientX;
        ptrDownY = e.clientY;

        if (phaseRef.current === "playing" && e.pointerType !== "touch") {
          // Touch input is excluded — mobile uses the pill list; scratch doesn't
          // translate well to touch and conflicts with scrolling gestures.
          // Only activate scratch when the pointer is actually over the record —
          // this prevents pointer capture from swallowing clicks on UI buttons.
          const rect = canvas.getBoundingClientRect();
          ptrNDC.set(
            ((e.clientX - rect.left) / rect.width)  *  2 - 1,
            ((e.clientY - rect.top)  / rect.height) * -2 + 1,
          );
          raycaster.setFromCamera(ptrNDC, camera);
          if (raycaster.intersectObjects(collectRecordMeshes()).length === 0) return;

          // Confirmed hit on the record — take over playback
          scratchPosRef.current            = audioRef.current?.currentTime ?? 0;
          audioRef.current?.pause();
          audioCtxRef.current?.resume().catch(() => {}); // it may have been made before any click, which starts it paused
          scratchRef.current.active        = true;
          scratchRef.current.lastX         = e.clientX;
          scratchRef.current.lastTimestamp = performance.now();
          scratchRef.current.angularVel    = 0;
          scratchRef.current.audioRate     = 0;
          canvas.setPointerCapture(e.pointerId);
          canvas.style.cursor = "grabbing";
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        // A mouse over the album while a song plays: get the scratch copy of that song ready
        if (phaseRef.current === "playing" && e.pointerType === "mouse") {
          const src = audioRef.current?.getAttribute("src");
          if (src) loadScratchRef.current(src);
        }
        if (!scratchRef.current.active || !recordPivot) return;

        const now = performance.now();
        const dt  = (now - scratchRef.current.lastTimestamp) / 1000;
        const dx  = e.clientX - scratchRef.current.lastX;

        if (dt > 0 && dt < 0.1) {
          // Visual angular velocity (rad/s) — used for inertia after release
          const rawAngVel = (dx * DRAG_TO_RAD) / dt;
          scratchRef.current.angularVel =
            scratchRef.current.angularVel * 0.5 + rawAngVel * 0.5;

          // Audio rate — calibrated independently from visual rotation
          const rawRate = dx / (dt * SCRATCH_1X_PX_S);
          scratchRef.current.audioRate =
            scratchRef.current.audioRate * 0.5 + rawRate * 0.5;

          // Advance tracked playhead
          scratchPosRef.current = Math.max(
            0,
            scratchPosRef.current + scratchRef.current.audioRate * dt,
          );
        }

        scratchRef.current.lastX         = e.clientX;
        scratchRef.current.lastTimestamp = now;

        // Visual: record follows cursor directly
        recordPivot.rotation.y += dx * DRAG_TO_RAD;

        // Audio
        const rate    = scratchRef.current.audioRate;
        const absRate = Math.abs(rate);
        const newDir: 1 | -1 = rate >= 0 ? 1 : -1;

        if (audioCtxRef.current && fwdBufRef.current) {
          // Web Audio path — real forward AND backward playback
          if (!scratchSrcRef.current || newDir !== scratchDirRef.current) {
            playScratchFrom(scratchPosRef.current, newDir, absRate);
          } else {
            scratchSrcRef.current.playbackRate.value = Math.max(0.01, absRate);
          }
          // Mute when near-stopped (record held still)
          const gain = scratchGainRef.current;
          if (gain) {
            gain.gain.setTargetAtTime(
              absRate < 0.06 ? 0 : 1,
              audioCtxRef.current.currentTime,
              0.025,
            );
          }
        } else {
          // Fallback: HTMLAudio rate-change (forward only, no reverse)
          const audio = audioRef.current;
          if (audio) {
            if (audio.paused && rate > 0.06) audio.play().catch(() => {});
            audio.playbackRate = Math.max(0.05, Math.min(3, absRate));
          }
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        if (scratchRef.current.active) {
          scratchRef.current.active = false;
          stopScratchSrc();

          // Hand playhead back to HTMLAudio and let tick loop ramp rate to 1×
          const audio = audioRef.current;
          if (audio && phaseRef.current === "playing") {
            const dur = audio.duration;
            const pos = isFinite(dur)
              ? Math.min(scratchPosRef.current, dur - 0.05)
              : scratchPosRef.current;
            audio.currentTime = Math.max(0, pos);
            audio.play().catch(() => {});
            // audioRate is intentionally retained — tick loop inertia returns it to 1×
          }

          canvas.releasePointerCapture(e.pointerId);
          canvas.style.cursor = "grab";
        }

        // Open-case click — only when idle and not a drag
        if (phaseRef.current !== "idle") return;
        const dx = e.clientX - ptrDownX;
        const dy = e.clientY - ptrDownY;
        if (Math.sqrt(dx * dx + dy * dy) > 8) return;

        // Any non-drag click on the canvas opens the album when idle
        commitPhase("opening");
        if (openingActions.length === 0) {
          setTimeout(() => commitPhase("revealed"), 500);
        } else {
          openingActions.forEach((a) => {
            a.timeScale = 1;
            a.play();
          });
        }
      };

      // Already opened earlier in this visit: put the record straight out, by running the opening to its last frame
      if (albumOpened() && phaseRef.current === "idle") {
        commitPhase("opening");
        if (openingActions.length === 0) commitPhase("revealed");
        openingActions.forEach((a) => {
          a.timeScale = 1;
          a.play();
          a.time = Math.max(0, a.getClip().duration - 0.001);
        });
      }

      canvas.addEventListener("pointerdown", onPointerDown);
      canvas.addEventListener("pointermove", onPointerMove);
      canvas.addEventListener("pointerup",   onPointerUp);

      // ── Resize (called once here; also wired to ResizeObserver below) ──────
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(container);

      // ── Render loop ───────────────────────────────────────────────────────
      const clock = new THREE.Clock();

      const tick = () => {
        if (disposed) return;
        frame = requestAnimationFrame(tick);
        const delta = clock.getDelta();
        // A run of frames slower than 30 a second: draw fewer pixels (down to one per CSS pixel) and carry on
        const frameAt = performance.now();
        const frameMs = lastFrame && !document.hidden ? frameAt - lastFrame : 0;
        lastFrame = frameAt;
        slowFrames = frameMs > 34 && frameMs < 250 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
        if (slowFrames > 40 && ratio > 1) {
          ratio = Math.max(1, ratio - 0.5);
          renderer.setPixelRatio(ratio);
          resize();
          slowFrames = 0;
        }

        mixers.forEach((m) => m.update(delta));

        if (phaseRef.current === "playing" && recordPivot) {
          if (!scratchRef.current.active) {
            // Visual inertia: angularVel returns to NORMAL_SPIN (motor re-engaging)
            const vDiff = NORMAL_SPIN - scratchRef.current.angularVel;
            if (Math.abs(vDiff) > 0.001) {
              scratchRef.current.angularVel += vDiff * Math.min(delta * 4.5, 0.28);
            } else {
              scratchRef.current.angularVel = NORMAL_SPIN;
            }
            recordPivot.rotation.y += scratchRef.current.angularVel * delta;

            // Audio inertia: audioRate returns to 1× after scratch
            const aDiff = 1 - scratchRef.current.audioRate;
            if (Math.abs(aDiff) > 0.01) {
              scratchRef.current.audioRate += aDiff * Math.min(delta * 4.5, 0.28);
            } else {
              scratchRef.current.audioRate = 1;
            }
            const tickAudio = audioRef.current;
            if (tickAudio && !tickAudio.paused) {
              // audioRate may still be negative coming out of a backward scratch;
              // clamp to 0.1 floor so HTMLAudio doesn't receive an invalid rate
              const r = scratchRef.current.audioRate;
              tickAudio.playbackRate = r >= 0.99 && r <= 1.01 ? 1 : Math.max(0.1, Math.min(2, r));
            }
          }
        }

        if (recordPivot) {
          const fp = flipRef.current;
          const diff = fp.target - fp.current;
          if (Math.abs(diff) > 0.001) {
            fp.current += diff * Math.min(delta * 4, 0.2);
            recordPivot.rotation.z = fp.current;
          }
        }

        makeRoom(delta);
        renderer.render(scene, camera);
        if (phaseRef.current === "revealed" || phaseRef.current === "playing") measure();
      };
      tick();

      cleanup = () => {
        ro.disconnect();
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerup",   onPointerUp);
        stopScratchSrc();
        audioCtxRef.current?.close().catch(() => {});
        renderer.dispose();
      };
      } catch {
        if (!disposed) setFlat(true);
      }
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      cleanup?.();
    };
  }, [commitPhase]);

  // ── Background-load a track's audio into Web Audio buffers for scratch ──────
  const loadScratchBuffer = useCallback(async (src: string) => {
    if (loadedForRef.current === src) return;
    loadedForRef.current = src;
    // A decoded song and its reversed copy take a few hundred MB: skip it on machines with little memory
    const memory = (navigator as { deviceMemory?: number }).deviceMemory;
    if (memory !== undefined && memory < 4) return;
    fwdBufRef.current = null;
    revBufRef.current = null;
    try {
      // AudioContext must be created synchronously within a user-gesture call stack
      if (!audioCtxRef.current) {
        const ctx  = new AudioContext();
        const gain = ctx.createGain();
        gain.connect(ctx.destination);
        audioCtxRef.current = ctx;
        scratchGainRef.current = gain;
      }
      const ctx = audioCtxRef.current;
      const res = await fetch(src);
      if (loadedForRef.current !== src) return; // track changed while fetching
      const ab  = await res.arrayBuffer();
      if (loadedForRef.current !== src) return;
      const buf = await ctx.decodeAudioData(ab);
      fwdBufRef.current = buf;
      revBufRef.current = reverseBuffer(ctx, buf);
    } catch { /* non-fatal: scratch falls back to HTMLAudio rate-change only */ }
  }, []);

  useEffect(() => {
    loadScratchRef.current = loadScratchBuffer;
  }, [loadScratchBuffer]);

  // ── Song click ─────────────────────────────────────────────────────────────
  const handleSongClick = useCallback(
    (idx: number) => {
      const audio = audioRef.current;

      if (phaseRef.current === "playing" && activeTrackRef.current === idx) {
        audio?.pause();
        activeTrackRef.current = null;
        setActiveTrack(null);
        setNow(null);
        commitPhase("revealed");
        return;
      }

      activeTrackRef.current = idx;
      setActiveTrack(idx);
      commitPhase("playing");

      const tracks = sideRef.current === "A" ? ALBUM.tracks : ALBUM.bonusTracks;
      const track  = tracks[idx];
      if (audio) {
        audio.pause();
        if (track.src) {
          audio.src = track.src;
          audio.load();
          audio.play().catch(() => {});
          setNow({ side: sideRef.current, index: idx });
          // The scratch copy of the song (decoded twice over in memory) is only fetched once a mouse is over the
          // record: see onPointerMove. Phones, which cannot scratch, never pay for it.
        } else {
          audio.removeAttribute("src");
          setNow(null);
        }
      }
    },
    [commitPhase]
  );

  // ── Flip ───────────────────────────────────────────────────────────────────
  const handleFlip = useCallback(() => {
    const next: Side = sideRef.current === "A" ? "B" : "A";
    flipRef.current.target = next === "B" ? Math.PI : 0;
    commitSide(next);
    audioRef.current?.pause();
    activeTrackRef.current = null;
    setActiveTrack(null);
    setNow(null);
    if (phaseRef.current === "playing") commitPhase("revealed");
  }, [commitPhase, commitSide]);

  // ── Auto-advance to next track when the current one ends ──────────────────
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleEnded = () => {
      const idx = activeTrackRef.current;
      if (idx === null) return;
      const list = sideRef.current === "A" ? ALBUM.tracks : ALBUM.bonusTracks;

      if (idx === list.length - 1) {
        // End of a side — flip to the other side and start its first track
        handleFlip();
        setTimeout(() => handleSongClick(0), 400); // wait for flip animation
      } else {
        handleSongClick(idx + 1);
      }
    };

    audio.addEventListener("ended", handleEnded);
    return () => audio.removeEventListener("ended", handleEnded);
  }, [handleSongClick, handleFlip]);

  const isOpen  = phase === "revealed" || phase === "playing";
  const tracks  = side === "A" ? ALBUM.tracks : ALBUM.bonusTracks;
  // Height of the playing track's notes, estimated from their length (they wrap at about 32 characters a line)
  const notes   = activeTrack !== null ? tracks[activeTrack]?.description : undefined;
  const layout  = measured
    ? layOut(measured, side, tracks.length, notes && activeTrack !== null ? { index: activeTrack, height: Math.ceil(notes.length / 32) * 21 + 8 } : null)
    : null;
  const wide    = layout?.wide ?? false; // room beside the record for labels; otherwise the list below it

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden"
      style={{ height: "calc(100dvh - 56px)" }}
    >

      {/* ── Loading text — hidden once model resolves ─────────────────── */}
      {((!modelLoaded && !returning) || flat) && (
        // A still of the bagged cover, sized and placed where the 3D model appears, so nothing jumps when it loads
        // eslint-disable-next-line @next/next/no-img-element
        <img className="album-still" src="/album/cover-bagged.webp" alt="" aria-hidden="true" />
      )}

      {/* ── Canvas ────────────────────────────────────────────────────── */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ cursor: phase === "idle" ? "pointer" : phase === "playing" ? "grab" : "default" }}
      />

      {/* ── Hints ────────────────────────────────────────────────────── */}
      {phase === "idle" && !flat && (
        <p
          className="absolute bottom-10 left-1/2 -translate-x-1/2 text-sm tracking-widest uppercase select-none pointer-events-none"
          style={{ color: "rgba(0,0,0,0.40)", animation: "hint-pulse 2.4s ease-in-out infinite" }}
        >
          click to open
        </p>
      )}
      {phase === "opening" && !returning && (
        <p
          className="absolute bottom-10 left-1/2 -translate-x-1/2 text-xs tracking-widest uppercase select-none pointer-events-none"
          style={{ color: "rgba(0,0,0,0.25)" }}
        >
          opening…
        </p>
      )}

      {/* ── SVG lines — when there is room beside the record ──────────── */}
      {isOpen && layout && wide && (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Each line is drawn twice: cream where it crosses the black record, ink where it crosses the page */}
          <defs>
            <clipPath id="on-record">
              <circle cx={measured!.cx} cy={measured!.cy} r={measured!.r} />
            </clipPath>
            <clipPath id="off-record" clipRule="evenodd">
              <path
                clipRule="evenodd"
                d={`M0 0H${measured!.w}V${measured!.h}H0Z M${measured!.cx - measured!.r} ${measured!.cy}a${measured!.r} ${measured!.r} 0 1 0 ${measured!.r * 2} 0a${measured!.r} ${measured!.r} 0 1 0 ${-measured!.r * 2} 0Z`}
              />
            </clipPath>
          </defs>
          {tracks.map((_, i) => {
            const { y: ly, sx, sy } = layout.rows[i];
            const isActive  = activeTrack === i;
            const isHovered = hoveredTrack === i && !isActive;
            const lit = isActive || isHovered;
            const line = {
              x1: sx, y1: sy, x2: layout.rail - 12, y2: ly,
              strokeWidth: isActive ? 2.5 : isHovered ? 2 : 1.25,
              strokeLinecap: "round" as const,
              pathLength: 1,
              style: {
                strokeDasharray:  1,
                strokeDashoffset: 0,
                transition:       "stroke 0.15s, stroke-width 0.15s",
                animation: `draw-line 0.55s cubic-bezier(.4,0,.2,1) ${i * 0.07}s both`,
              },
            };
            return (
              <g key={`${side}-${i}`}>
                <line {...line} clipPath="url(#on-record)" stroke={lit ? "#E9A23B" : "rgba(244,237,224,0.75)"} />
                <line {...line} clipPath="url(#off-record)" stroke={lit ? "#C4622D" : "rgba(30,26,23,0.45)"} />
                {/* A dot on the groove the track sits in, and one where the line meets its label */}
                <circle cx={sx} cy={sy} r={lit ? 4 : 2.5} fill={lit ? "#E9A23B" : "rgba(244,237,224,0.9)"} style={{ transition: "r 0.15s, fill 0.15s", animation: `fade-up 0.3s ease-out ${i * 0.07}s both` }} />
                <circle cx={layout.rail - 12} cy={ly} r={lit ? 3.5 : 2} fill={lit ? "#C4622D" : "rgba(30,26,23,0.45)"} style={{ transition: "r 0.15s, fill 0.15s", animation: `fade-up 0.3s ease-out ${i * 0.07 + 0.45}s both` }} />
              </g>
            );
          })}
        </svg>
      )}

      {/* ── Song labels — when there is room beside the record ────────── */}
      {isOpen && layout && wide && (
        <div>
          {tracks.map((t, i) => {
            const ly       = layout.rows[i].y;
            const isActive = activeTrack === i;
            return (
              <div
                key={`${side}-${t.title}`}
                style={{
                  position:    "absolute",
                  left:        `${layout.rail}px`,
                  top:         `${ly}px`,
                  transform:   "translateY(-12px)", // the title's middle sits on the line's end, whatever is under it
                  paddingLeft: "10px",
                  animation:   `fade-up 0.4s ease-out ${i * 0.07 + 0.35}s both`,
                }}
              >
                <button
                  onClick={() => handleSongClick(i)}
                  onMouseEnter={() => setHoveredTrack(i)}
                  onMouseLeave={() => setHoveredTrack(null)}
                  className="focus:outline-none block"
                  style={{ textAlign: "left" }}
                >
                  <span
                    style={{
                      display:    "block",
                      fontSize:   "15px",
                      fontWeight: 600,
                      lineHeight: "1.25",
                      color:
                        isActive          ? "rgba(0,0,0,0.9)"  :
                        hoveredTrack === i ? "rgba(0,0,0,0.85)" :
                                            "rgba(0,0,0,0.45)",
                      transition: "color 0.15s",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {t.title}
                  </span>
                </button>

                {t.artists && t.artists.length > 0 && (
                  <div
                    style={{
                      fontSize:      "12px",
                      letterSpacing: "0.05em",
                      color:         isActive ? "rgba(0,0,0,0.45)" : "rgba(0,0,0,0.28)",
                      transition:    "color 0.15s",
                      marginTop:     "2px",
                      whiteSpace:    "nowrap",
                    }}
                  >
                    {t.artists.join(", ")}
                  </div>
                )}

                {isActive && t.description && (
                  <div
                    style={{
                      fontSize:   "13px",
                      lineHeight: "1.6",
                      color:      "rgba(0,0,0,0.45)",
                      animation:  "fade-up 0.3s ease-out both",
                      marginTop:  "5px",
                      maxWidth:   "220px",
                    }}
                  >
                    {t.description}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Mobile track list — small screens only ────────────────────── */}
      {(flat || (isOpen && measured && !wide)) && (
        <div className="absolute bottom-4 left-0 right-0 flex flex-col items-center gap-3">
          {/* Horizontal scrolling pill strip */}
          <div
            className="w-full flex gap-2 overflow-x-auto px-4 pb-1"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {tracks.map((t, i) => {
              const isActive = activeTrack === i;
              return (
                <button
                  key={`mob-${side}-${i}`}
                  onClick={() => handleSongClick(i)}
                  className="flex-none rounded-full px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors"
                  style={{
                    background:          isActive ? "rgba(0,0,0,0.78)" : "rgba(255,255,255,0.72)",
                    color:               isActive ? "rgba(255,255,255,0.92)" : "rgba(0,0,0,0.6)",
                    border:              isActive ? "none" : "1px solid rgba(0,0,0,0.12)",
                    backdropFilter:      "blur(8px)",
                    WebkitBackdropFilter:"blur(8px)",
                  }}
                >
                  {t.title}
                </button>
              );
            })}
          </div>

          {/* Active track description */}
          {activeTrack !== null && tracks[activeTrack]?.description && (
            <p
              className="px-6 text-xs leading-relaxed text-center"
              style={{ color: "rgba(0,0,0,0.45)", animation: "fade-up 0.3s ease-out both" }}
            >
              {tracks[activeTrack].description}
            </p>
          )}

          {/* Flip button (mobile) */}
          <button
            onClick={handleFlip}
            className="text-[10px] tracking-widest uppercase transition-colors duration-200 text-black/30 hover:text-black/70"
          >
            {side === "A" ? "↓ B-Side" : "↑ A-Side"}
          </button>
        </div>
      )}

      {/* ── Flip button — desktop only ────────────────────────────────── */}
      {isOpen && wide && (
        <button
          onClick={handleFlip}
          className="absolute left-1/2 text-xs tracking-widest uppercase transition-all duration-200 text-black/30 hover:text-black/75 hover:tracking-[0.32em]"
          style={{
            bottom:    "48px",
            transform: "translateX(-50%)",
            animation: "fade-up 0.4s ease-out 0.6s both",
          }}
        >
          {side === "A" ? "↓ B-Side" : "↑ A-Side"}
        </button>
      )}
    </div>
  );
}
