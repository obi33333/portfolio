"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import rigData from "@/content/droid-rig.json";

const MODEL = "/projects/t0-b1/droid.glb";

/**
 * One entry per motor on the real robot, read from its simulation model:
 * where the joint is (CAD millimetres, X forward, Y left, Z up), the axis it turns about,
 * how far it can travel (radians) and the angle it rests at in the standing pose.
 */
type JointDef = { name: string; parent: string | null; at: number[]; axis: number[]; range: number[]; rest: number };
const RIG = rigData.joints as JointDef[];
/** A cable sleeve that runs from one moving part (a) to another (b): the path down its middle, and how thick it is. */
type SleeveDef = { name: string; a: string; b: string; path: number[][]; radius: number };
const SLEEVES = rigData.sleeves as SleeveDef[];

/** CAD millimetres to the model's space (metres, Y up, facing +X). */
const point = (v: number[]) => new THREE.Vector3(v[0] / 1000, v[2] / 1000, -v[1] / 1000);
const direction = (v: number[]) => new THREE.Vector3(v[0], v[2], -v[1]).normalize();

const START_YAW = Math.PI + 0.2; // side-on, facing the middle of the page, turned a touch toward the viewer
const UP = new THREE.Vector3(0, 1, 0);
const EYE_ON = new THREE.Color(1, 1, 0.96);
const EYE_OFF = new THREE.Color(0.33, 0.34, 0.36);
const clamp = THREE.MathUtils.clamp;

const noSubscribe = () => () => {};

type Props = {
  /** Text shown in the corner until the visitor drags, or for one minute. */
  hint?: string;
  /** The same, for touch screens. */
  touchHint?: string;
  className?: string;
};

/**
 * T0-B1 on display. Every movement is a real joint turning inside its real limits, with the feet
 * planted: the head follows the cursor (yaw, pitch, tilt), the knees bend, the tail balances, the
 * hands fidget, the eyes blink. Stroke his head and he settles into it. Click him and he waves; drag sideways to turn him, down to make him crouch.
 * Press the power button on top of his tail and he goes to sleep for a few seconds.
 * With reduced motion requested, he stands still until he is clicked or touched.
 */
export default function DroidScene({ hint, touchHint, className }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  // True when 3D could not start here (no WebGL, a blocked graphics driver, the model failed to download):
  // a still picture of him takes the place of the live model, so the page is never left with a hole in it
  const [failed, setFailed] = useState(false);
  const [hintVisible, setHintVisible] = useState(true);
  // True on touch screens. Read this way so the server and the first paint agree (both say no).
  const touch = useSyncExternalStore(noSubscribe, () => window.matchMedia("(pointer: coarse)").matches, () => false);

  useEffect(() => {
    const timer = window.setTimeout(() => setHintVisible(false), 60_000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    // With reduced motion asked for (a system setting, often on without the visitor knowing), he does not move on
    // his own. He stays still only until the visitor presses on him: after that everything he does was asked for.
    let still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      queueMicrotask(() => setFailed(true));
      return;
    }
    // Sharpness is traded for smoothness on machines that struggle: see the frame timer in tick()
    let ratio = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(ratio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 20);

    scene.add(new THREE.HemisphereLight(0xfff6e8, 0x8a7a66, 1.5));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(1.2, 2.2, 2.4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffe2c4, 0.7);
    fill.position.set(-2, 1, -1);
    scene.add(fill);

    // root: the turntable. rig: the robot's trunk, moved each frame so the feet stay planted.
    const root = new THREE.Group();
    root.rotation.y = START_YAW;
    scene.add(root);
    const rig = new THREE.Group();
    rig.matrixAutoUpdate = false;
    root.add(rig);

    // ---- The joints
    type Joint = { def: JointDef; group: THREE.Group; axis: THREE.Vector3; now: number; goal: number; speed: number };
    const joints: Record<string, Joint> = {};
    for (const def of RIG) {
      const group = new THREE.Group();
      const at = point(def.at);
      const parent = def.parent ? joints[def.parent] : null;
      if (parent) at.sub(point(parent.def.at));
      group.position.copy(at);
      (parent ? parent.group : rig).add(group);
      joints[def.name] = { def, group, axis: direction(def.axis), now: 0, goal: 0, speed: 8 };
    }
    /** Ask a joint to move by `delta` radians from its standing angle. Limits are applied later. */
    const move = (name: string, delta: number, speed = 8) => {
      const j = joints[name];
      j.goal = delta;
      j.speed = speed;
    };
    /** Tendon fingers: each finger curls through both knuckles. The thumb swings across (th0), then curls (th1). */
    const hand = (side: "L" | "R", index: number, middle: number, thumbSwing: number, thumbCurl: number, speed = 7) => {
      move(`${side}_f1a`, index, speed);
      move(`${side}_f1b`, index * 0.8, speed);
      move(`${side}_f2a`, middle, speed);
      move(`${side}_f2b`, middle * 0.8, speed);
      move(`${side}_th0`, thumbSwing, speed);
      move(`${side}_th1`, thumbCurl, speed);
    };

    const eyeMaterial = new THREE.MeshStandardMaterial({
      color: 0xf2f2ea,
      emissive: EYE_ON.clone(),
      emissiveIntensity: 1,
      roughness: 0.4,
    });

    let disposed = false;
    let loaded = false;
    const frame = { height: 0.55, width: 0.62 };
    const rigBase = new THREE.Matrix4();
    const footRest = new THREE.Matrix4();
    const foot = joints.left_ankle.group;
    const m1 = new THREE.Matrix4();
    const m2 = new THREE.Matrix4();
    const m3 = new THREE.Matrix4();
    const mA = new THREE.Matrix4();
    const mB = new THREE.Matrix4();

    // Cable sleeves are drawn as round tubes along a centre line. The ends are held by the parts they
    // plug into and the middle blends between them, so a cable swings and flexes without flattening.
    const SIDES = 8;
    type Sleeve = { def: SleeveDef; rest: THREE.Vector3[]; weight: number[]; now: THREE.Vector3[]; pos: THREE.BufferAttribute; nor: THREE.BufferAttribute };
    const sleeves: Sleeve[] = [];
    const sleeveMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2a2d, roughness: 0.6 });
    for (const def of SLEEVES) {
      const rest = def.path.map(point);
      const n = rest.length;
      // Distance along the cable, 0 to 1
      const along = [0];
      for (let i = 1; i < n; i++) along.push(along[i - 1] + rest[i].distanceTo(rest[i - 1]));
      const weight = along.map((d) => {
        const u = clamp((d / along[n - 1] - 0.12) / 0.76, 0, 1);
        return u * u * (3 - 2 * u);
      });
      const geometry = new THREE.BufferGeometry();
      const pos = new THREE.BufferAttribute(new Float32Array(n * SIDES * 3), 3);
      const nor = new THREE.BufferAttribute(new Float32Array(n * SIDES * 3), 3);
      const index: number[] = [];
      for (let i = 0; i < n - 1; i++) {
        for (let k = 0; k < SIDES; k++) {
          const a = i * SIDES + k;
          const b = i * SIDES + ((k + 1) % SIDES);
          index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
        }
      }
      geometry.setAttribute("position", pos);
      geometry.setAttribute("normal", nor);
      geometry.setIndex(index);
      const mesh = new THREE.Mesh(geometry, sleeveMaterial);
      mesh.frustumCulled = false;
      rig.add(mesh);
      sleeves.push({ def, rest, weight, now: rest.map((v) => v.clone()), pos, nor });
    }
    const tangent = new THREE.Vector3();
    const side = new THREE.Vector3();
    const side2 = new THREE.Vector3();
    const va = new THREE.Vector3();
    const vb = new THREE.Vector3();
    /** How far a joint's part has moved from its standing place, in the trunk's frame. */
    const moved = (name: string, out: THREE.Matrix4) => {
      const j = joints[name];
      if (!j) return out.identity();
      const at = point(j.def.at);
      return out.copy(m1).multiply(j.group.matrixWorld).multiply(m3.makeTranslation(-at.x, -at.y, -at.z));
    };

    const draco = new DRACOLoader();
    draco.setDecoderPath("/draco/");
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
    loader.load(MODEL, (gltf) => {
      if (disposed) return;
      const model = gltf.scene;
      model.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      // Turn about the middle of the body, tail included
      rigBase.makeTranslation(-center.x, 0, -center.z);
      rig.matrix.copy(rigBase);
      frame.height = size.y;
      frame.width = Math.max(size.x, size.z);

      rig.add(model);
      root.updateMatrixWorld(true);

      // Hang every part of the model from the joint that carries it
      const meshes: THREE.Mesh[] = [];
      model.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
      });
      for (const mesh of meshes) {
        let part = "";
        for (let o: THREE.Object3D | null = mesh; o && !part; o = o.parent) {
          if (o.name.includes("@")) part = o.name.split("@")[0];
        }
        if (part === "eyeL" || part === "eyeR") {
          mesh.material = eyeMaterial;
          part = "head_roll";
        }
        if (joints[part]) joints[part].group.attach(mesh);
      }
      root.updateMatrixWorld(true);

      // For the clearance check: the head as a box in its own frame, and a scatter of points over each
      // forearm and hand in theirs.
      const headGroup = joints.head_roll.group;
      const toHead = new THREE.Matrix4().copy(headGroup.matrixWorld).invert();
      const v = new THREE.Vector3();
      headGroup.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const p = mesh.geometry.getAttribute("position");
        const m = new THREE.Matrix4().multiplyMatrices(toHead, mesh.matrixWorld);
        const step = Math.max(1, Math.floor(p.count / 4000));
        for (let i = 0; i < p.count; i += step) headBox.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m));
      });
      for (const s of ["L", "R"] as const) {
        joints[`${s}_elbow`].group.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          const p = mesh.geometry.getAttribute("position");
          const step = Math.max(1, Math.floor(p.count / 60));
          const pts: THREE.Vector3[] = [];
          for (let i = 0; i < p.count; i += step) pts.push(new THREE.Vector3().fromBufferAttribute(p, i));
          armPoints[s].push({ mesh, pts });
        });
      }
      footRest.copy(m1.copy(rig.matrixWorld).invert().multiply(foot.matrixWorld));

      loaded = true;
      fit();
      setReady(true);
    }, undefined, () => {
      if (!disposed) setFailed(true);
    });

    function fit() {
      const w = host!.clientWidth;
      const h = host!.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
      // Leave room above the antennas and stand the feet on the floor band (the bottom 13%).
      const distV = (frame.height * 1.42) / (2 * Math.tan(vFov / 2));
      const distH = (frame.width * 1.12) / (2 * Math.tan(hFov / 2));
      const dist = Math.max(distV, distH);
      const visibleH = 2 * dist * Math.tan(vFov / 2);
      const feetFromBottom = 0.075; // fraction of the stage height
      const lookY = visibleH * (0.5 - feetFromBottom);
      camera.position.set(0, lookY + 0.02, dist);
      camera.lookAt(0, lookY, 0);
      camera.updateProjectionMatrix();
    }

    const resize = new ResizeObserver(fit);
    resize.observe(host);

    const clock = new THREE.Clock();

    // ---- Pointer: the cursor leads the head; drag sideways to turn him, down to make him crouch
    const cursor = { x: 0, y: 0, seen: false, last: 0, speed: 0 };
    const drag = { on: false, pet: false, x: 0, y: 0, id: -1, startX: 0, startY: 0, startT: 0 };
    let yaw = START_YAW;
    let yawVel = 0;
    host.dataset.yaw = yaw.toFixed(2);
    let crouchDrag = 0;
    let waveStart = -10;

    // ---- The power button on top of his tail pod. Press it and he powers down for a few seconds, then wakes.
    const SLEEP_IN = 1.5; // seconds to droop
    const SLEEP_WAKE = 5.2; // when he starts to come back
    const SLEEP_OUT = 1.1; // seconds to straighten up
    let sleepStart = -100;
    const asleep = () => clock.elapsedTime - sleepStart < SLEEP_WAKE + SLEEP_OUT;
    // An empty marker on the button, carried by the tail pod, so the button can be found wherever the tail is
    const button = new THREE.Object3D();
    button.position.copy(point([-215.5, 0, 263])).sub(point(joints.tail_lift.def.at));
    joints.tail_lift.group.add(button);
    const buttonPos = new THREE.Vector3();
    const buttonAt = { x: 0, y: 0, r: 0, shown: false };
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    /** True when this point on the page is on the button and nothing of him is in front of it. */
    const onButton = (x: number, y: number, slack = 1) => {
      if (!buttonAt.shown || Math.hypot(x - buttonAt.x, y - buttonAt.y) > buttonAt.r * slack) return false;
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.set(((buttonAt.x - rect.left) / rect.width) * 2 - 1, 1 - ((buttonAt.y - rect.top) / rect.height) * 2);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObject(rig, true)[0];
      return !!hit && hit.point.distanceTo(button.getWorldPosition(buttonPos)) < 0.02;
    };

    // Where his head is on the page, refreshed every frame
    const headAt = { x: 0, y: 0, r: 0 };
    const onHead = (x: number, y: number) => headAt.r > 0 && Math.hypot(x - headAt.x, y - headAt.y) < headAt.r;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || drag.on) {
        cursor.speed += Math.hypot(e.clientX - cursor.x, e.clientY - cursor.y);
        cursor.x = e.clientX;
        cursor.y = e.clientY;
        cursor.seen = true;
        cursor.last = performance.now();
      }
      if (drag.on && e.pointerId === drag.id) {
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        drag.x = e.clientX;
        drag.y = e.clientY;
        if (drag.pet) return; // a press that starts on his head strokes it instead of turning him
        yaw += dx * 0.01;
        yawVel = dx * 0.01;
        if (e.pointerType === "mouse") crouchDrag = clamp(crouchDrag + dy * 0.004, -0.1, 0.4);
      }
    };
    const onDown = (e: PointerEvent) => {
      still = false;
      drag.on = true;
      cursor.x = e.clientX;
      cursor.y = e.clientY;
      drag.pet = overHead || onHead(e.clientX, e.clientY);
      drag.x = drag.startX = e.clientX;
      drag.y = drag.startY = e.clientY;
      drag.startT = performance.now();
      drag.id = e.pointerId;
      // On a touch screen there is no cursor to follow, so he looks at wherever he was last touched
      if (e.pointerType !== "mouse") {
        cursor.seen = true;
        cursor.last = performance.now();
      }
      renderer.domElement.setPointerCapture(e.pointerId);
      renderer.domElement.style.cursor = "grabbing";
      setHintVisible(false);
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== drag.id) return;
      // A click without a drag: he waves back
      const moved = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
      if (drag.on && moved < 6 && performance.now() - drag.startT < 450) {
        const now = clock.elapsedTime;
        const touch = e.pointerType !== "mouse";
        if (asleep()) {
          // Any tap while he is down wakes him early
          if (now - sleepStart > SLEEP_IN) sleepStart = Math.min(sleepStart, now - SLEEP_WAKE);
        } else if (onButton(e.clientX, e.clientY, touch ? 1.8 : 1)) sleepStart = now;
        else if (!drag.pet) waveStart = now;
      }
      drag.on = false;
      drag.pet = false;
      renderer.domElement.style.cursor = "grab";
      host.dataset.yaw = yaw.toFixed(2); // lets the current turn be read back when choosing an opening angle
    };
    const onLeave = () => {
      cursor.seen = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    renderer.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    document.documentElement.addEventListener("pointerleave", onLeave);

    // ---- Timers for the small things he does on his own
    let nextBlink = 1.5 + Math.random() * 2;
    let blinkUntil = 0;
    let secondBlinkAt = 0;
    let nextTwitch = 4 + Math.random() * 5;
    let twitchStart = -10;
    let twitchSide = 1;
    let nextShimmy = 9 + Math.random() * 6;
    let shimmyStart = -10;
    let nextFidget = 5 + Math.random() * 4;
    let fidgetStart = -10;
    let fidgetSide: "L" | "R" = "L";
    let interest = 0; // 0 calm, 1 something is moving nearby
    let pet = 0; // 0 to 1: how much he is being stroked on the head right now
    let overHead = false;
    let petSide = 0; // which side of his head the hand is on, -1 to 1
    // How much each arm may lift (1 = freely). Drops whenever a hand gets close to the underside of the head.
    const headroom = { L: 1, R: 1 };
    const gaps = { L: 1, R: 1 };
    let waveArm: "L" | "R" = "R";
    let waveSeen = -10;
    const headBox = new THREE.Box3();
    const armPoints: Record<"L" | "R", { mesh: THREE.Mesh; pts: THREE.Vector3[] }[]> = { L: [], R: [] };
    const headInv = new THREE.Matrix4();
    const toHeadNow = new THREE.Matrix4();
    const probe = new THREE.Vector3();
    /** Shortest distance, in metres, from this forearm and hand to the head's box, as they stand now. */
    const clearance = (s: "L" | "R") => {
      let best = Infinity;
      for (const { mesh, pts } of armPoints[s]) {
        toHeadNow.multiplyMatrices(headInv, mesh.matrixWorld);
        for (const p of pts) {
          probe.copy(p).applyMatrix4(toHeadNow);
          const dx = Math.max(headBox.min.x - probe.x, 0, probe.x - headBox.max.x);
          const dy = Math.max(headBox.min.y - probe.y, 0, probe.y - headBox.max.y);
          const dz = Math.max(headBox.min.z - probe.z, 0, probe.z - headBox.max.z);
          const d = dx * dx + dy * dy + dz * dz;
          if (d < best) best = d;
        }
      }
      return Math.sqrt(best);
    };

    const headPos = new THREE.Vector3();
    const look = new THREE.Vector3();
    const inverse = new THREE.Quaternion();
    let visible = true;
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    watch.observe(host);

    let raf = 0;
    let lastFrame = 0;
    let slowFrames = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!loaded || !visible || document.hidden) {
        lastFrame = 0;
        return;
      }
      // A run of frames slower than 30 a second: draw fewer pixels (down to one per CSS pixel) and carry on
      const frameAt = performance.now();
      const frameMs = lastFrame ? frameAt - lastFrame : 0;
      lastFrame = frameAt;
      slowFrames = frameMs > 34 && frameMs < 250 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames > 40 && ratio > 1) {
        ratio = Math.max(1, ratio - 0.5);
        renderer.setPixelRatio(ratio);
        fit();
        slowFrames = 0;
      }
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      // The turntable, with a little coast after the drag ends
      if (!drag.on) {
        yaw += yawVel;
        yawVel *= 0.92;
        crouchDrag *= Math.exp(-dt * 2.5);
      }
      root.rotation.y = yaw;

      if (!still) {
        // ---- Where to look
        const rect = renderer.domElement.getBoundingClientRect();
        const pointing = cursor.seen && performance.now() - cursor.last < 6000;
        interest += ((pointing ? clamp(cursor.speed / 60, 0.35, 1) : 0) - interest) * (1 - Math.exp(-dt * 3));
        cursor.speed *= Math.exp(-dt * 6);
        let near = 0;
        joints.head_roll.group.getWorldPosition(headPos);
        headPos.y += 0.035; // the middle of the head sits a little above its roll joint
        headPos.project(camera);
        const hx = rect.left + ((headPos.x + 1) / 2) * rect.width;
        const hy = rect.top + ((1 - headPos.y) / 2) * rect.height;
        headAt.x = hx;
        headAt.y = hy;
        headAt.r = rect.height * 0.15;
        // The button on the page: its middle, and a radius about the size of the knob (never smaller than a fingertip)
        button.getWorldPosition(buttonPos);
        const buttonDepth = buttonPos.distanceTo(camera.position);
        buttonPos.project(camera);
        buttonAt.x = rect.left + ((buttonPos.x + 1) / 2) * rect.width;
        buttonAt.y = rect.top + ((1 - buttonPos.y) / 2) * rect.height;
        buttonAt.r = Math.max(14, (0.011 / (2 * buttonDepth * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2))) * rect.height);
        buttonAt.shown = true;
        if (process.env.NODE_ENV !== "production") host.dataset.button = `${Math.round(buttonAt.x)},${Math.round(buttonAt.y)},${Math.round(buttonAt.r)}`;
        if (!drag.on) {
          const near = cursor.seen && Math.hypot(cursor.x - buttonAt.x, cursor.y - buttonAt.y) < buttonAt.r;
          renderer.domElement.style.cursor = near ? "pointer" : "grab";
        }
        // Petting: the pointer moving about on his head. It builds over a stroke or two and fades when the hand leaves.
        overHead = pointing && onHead(cursor.x, cursor.y);
        const stroking = overHead && cursor.speed > 6;
        pet = clamp(pet + (stroking ? 2.2 : overHead ? -0.25 : -1.1) * dt, 0, 1);
        petSide += (clamp((cursor.x - hx) / headAt.r, -1, 1) - petSide) * (1 - Math.exp(-dt * 5));
        if (pointing) {
          const scale = Math.max(rect.height, 320);
          const dx = (cursor.x - hx) / scale;
          const dy = -(cursor.y - hy) / scale;
          near = clamp(1 - Math.hypot(dx, dy) / 0.6, 0, 1);
          look.set(dx * 2.2, dy * 2.2, 1.15).normalize();
        } else {
          look.set(Math.sin(t * 0.37) * 0.55 + Math.sin(t * 0.11) * 0.25, Math.sin(t * 0.23) * 0.12, 1).normalize();
        }
        inverse.setFromAxisAngle(UP, -yaw);
        look.applyQuaternion(inverse); // into his own frame, where he faces +X
        // While he is being petted he stops chasing the pointer and settles, chin slightly down
        const calm = pet * pet * (3 - 2 * pet);
        const wantYaw = clamp(Math.atan2(-look.z, look.x), -1.35, 1.35) * (1 - calm * 0.75);
        const lookPitch = Math.asin(clamp(look.y, -1, 1)) * (1 - calm) - calm * 0.1;

        const breath = Math.sin(t * 1.7);
        const wave = t - waveStart;
        const waving = wave >= 0 && wave < 2.1;
        const raise = waving ? Math.min(wave / 0.3, 1) * Math.min((2.1 - wave) / 0.4, 1) : 0;
        // He waves with whichever hand has more room under the head, and lifts his chin while he does it
        if (waveStart !== waveSeen) {
          waveSeen = waveStart;
          waveArm = gaps.L > gaps.R + 0.005 ? "L" : "R";
        }
        const wantPitch = lookPitch + (Math.max(lookPitch, 0.05) - lookPitch) * raise;

        // A shimmy now and then when left alone: a quick wiggle through tail, head and knees
        if (t > nextShimmy && !pointing && !waving) {
          shimmyStart = t;
          nextShimmy = t + 14 + Math.random() * 12;
        }
        const sh = t - shimmyStart;
        const shimmy = sh >= 0 && sh < 1.3 ? Math.sin(sh * 15) * Math.sin((sh / 1.3) * Math.PI) : 0;
        const bounce = sh >= 0 && sh < 1.3 ? Math.sin((sh / 1.3) * Math.PI) : 0;

        // ---- Head: yaw, pitch shared between neck and head, and a tilt
        // On the robot the pitch motors sit below the yaw motor. So when the head is turned to one side,
        // pitching also leans it over; it needs more pitch to reach the same height, and the roll motor
        // straightens the lean back out. Worked out here the way the real controller would have to.
// Turned far to the side, pitching mostly leans the head over, so he does less of it there.
        const reachable = clamp((1.45 - Math.abs(wantYaw)) / 0.6, 0.25, 1);
        const pitch = clamp(Math.asin(clamp(Math.sin(wantPitch) / Math.max(Math.cos(wantYaw), 0.5), -1, 1)) * reachable, -0.6, 0.6);
        const level = -Math.sin(wantYaw) * Math.sin(pitch);
        move("head_yaw", wantYaw, 7);
        move("head_pitch", pitch * 0.72, 7); // positive looks up
        move("neck_pitch", pitch * 0.28 + bounce * 0.04 + calm * Math.sin(t * 7) * 0.025, 7); // a small nod up into the hand
        // Beyond levelling, tilt is a seasoning: a slow couple of degrees when idle, a touch more in a shimmy
        move("head_roll", clamp(level + Math.sin(t * 0.31) * 0.03 * (1 - interest) + shimmy * 0.06 + calm * (petSide * 0.1 + Math.sin(t * 3.5) * 0.04), -0.26, 0.26), 7); // leans into the hand
        move("jaw", raise * 0.22 + near * 0.06 * (1 - calm) + calm * 0.1, 9);

        // ---- Ears: forward when interested, relaxed otherwise, with the odd flick
        if (t > nextTwitch) {
          twitchStart = t;
          twitchSide = Math.random() < 0.5 ? 1 : -1;
          nextTwitch = t + 5 + Math.random() * 8;
        }
        const tw = t - twitchStart;
        const flick = tw < 0.9 ? Math.sin(tw * 22) * Math.exp(-tw * 5) * 0.3 : 0;
        // Petted, the ears lay back and quiver, one a beat behind the other
        const perk = (interest * 0.22 + raise * 0.2 - 0.08) * (1 - calm) - calm * 0.45;
        move("ear", perk + (twitchSide > 0 ? flick : 0) + shimmy * 0.12 + calm * Math.sin(t * 11) * 0.07, 14);
        move("ear_r", -perk + (twitchSide < 0 ? flick : 0) + shimmy * 0.12 - calm * Math.sin(t * 11 - 1) * 0.07, 14);

        // ---- Legs: knees bend to breathe, to peer at something low, and when dragged down.
        // Hip, knee and ankle move together so the feet stay flat on the floor.
        const peer = clamp(-wantPitch - 0.25, 0, 0.5) * 0.45;
        const wiggle = calm * (0.03 + Math.max(0, Math.sin(t * 7)) * 0.03); // a happy little bob in the knees
        const crouch = clamp(0.02 + breath * 0.012 + peer * (1 - calm) + crouchDrag + bounce * 0.05 + Math.abs(shimmy) * 0.03 + wiggle, -0.1, 0.5);
        const lean = clamp(wantPitch * -0.06 + near * 0.03, -0.06, 0.06); // tip the whole body from the ankles
        move("left_hip_pitch", -crouch, 6);
        move("right_hip_pitch", crouch, 6);
        move("left_knee", crouch * 2, 6);
        move("right_knee", crouch * 2, 6);
        move("left_ankle", -crouch + lean, 6);
        move("right_ankle", -crouch + lean, 6);

        // ---- Tail: counterweight to the head, with a lazy sway that travels down the segments
        const sway = Math.sin(t * 0.9) * 0.1 * (1 - calm) + shimmy * 0.3 + (waving ? Math.sin(wave * 14) * 0.18 : 0) + calm * Math.sin(t * 10) * 0.3; // petted: a fast wag
        move("tail_lift", clamp(-wantPitch * 0.3 + crouch * 0.5 - 0.02 + breath * 0.015, -0.4, 0.13), 4);
        move("tail_swing", clamp(-joints.head_yaw.now * 0.22 + sway, -0.42, 0.42), 6);
        for (let i = 0; i < 4; i++) {
          move(`tail_yaw_${i}`, clamp(Math.sin(t * 0.9 - 0.5 * (i + 1)) * 0.12 * (1 - calm) + shimmy * 0.2 - joints.head_yaw.now * 0.05 + calm * Math.sin(t * 10 - 0.6 * (i + 1)) * 0.2, -0.25, 0.25), 10);
          move(`tail_pitch_${i}`, clamp(Math.sin(t * 0.6 - 0.4 * i) * 0.05 + crouch * 0.2, -0.25, 0.25), 5);
        }

        // ---- Arms and hands. Kept low and in front so nothing passes through the head.
        if (t > nextFidget && !waving) {
          fidgetStart = t;
          fidgetSide = Math.random() < 0.5 ? "L" : "R";
          nextFidget = t + 4 + Math.random() * 6;
        }
        const fd = t - fidgetStart;
        const fidget = fd >= 0 && fd < 1.6 ? Math.sin((fd / 1.6) * Math.PI) : 0;
        const reach = (near * 0.22 + interest * 0.06) * (1 - calm); // lifts his hands a little toward a close cursor
        const side = wantYaw > 0 ? 1 : -1; // +1: looking to his left
        headInv.copy(joints.head_roll.group.matrixWorld).invert();
        for (const s of ["L", "R"] as const) {
          const mine = s === "L" ? side : -side; // +1 when the cursor is on this arm's side
          const f = fidgetSide === s ? fidget : 0;
          const w = s === waveArm ? raise * headroom[s] : 0;
          // Back the arm off before it reaches the head: lower fast inside 12 mm, hold to 22 mm, then relax.
          const gap = clearance(s);
          gaps[s] = gap;
          headroom[s] = clamp(headroom[s] + (gap < 0.012 ? -8 : gap > 0.022 ? 1.2 : 0) * dt, 0, 1);
          const lift = reach * (0.6 + 0.4 * mine) * headroom[s];
          move(`${s}_shoulder`, -(lift * 0.5 + f * 0.1 * headroom[s] + w * 0.15) + breath * 0.02 + shimmy * 0.05 * (s === "L" ? 1 : -1), 5);
          move(`${s}_elbow`, -(lift * 0.9 + f * 0.25 * headroom[s] + w * (0.6 + Math.sin(wave * 12) * 0.16)) - breath * 0.025 + crouch * 0.3, 7);
          // Hands: a slow grip and release, fingers a beat apart, thumb swinging across then curling.
          // Close to the cursor they open wide; a fidget drums the two fingers one after the other.
          const ph = t * 0.55 + (s === "L" ? 0 : 1.7);
          const grip = (0.5 + 0.5 * Math.sin(ph)) * (1 - near * 0.8) * (1 - w);
          const drum = f * 0.5;
          const index = 0.15 + grip * 0.95 + drum * Math.max(0, Math.sin(fd * 10));
          const middle = 0.15 + (0.5 + 0.5 * Math.sin(ph - 0.5)) * (1 - near * 0.8) * (1 - w) * 0.95 + drum * Math.max(0, Math.sin(fd * 10 - 1.4));
          const swing = 0.1 + (0.5 + 0.5 * Math.sin(ph - 0.9)) * (1 - near * 0.7) * 1.1 + w * 0.2;
          const thumbCurl = 0.05 + (0.5 + 0.5 * Math.sin(ph - 1.3)) * (1 - near * 0.8) * (1 - w) * 0.9;
          hand(s, index, middle, swing, thumbCurl, 7);
        }

        // ---- Asleep: the button on his tail was pressed. Every joint eases to a slumped pose, he breathes slowly,
        // and after a few seconds he straightens up and shakes himself awake. All inside the motors' limits.
        const sl = t - sleepStart;
        const ease = (u: number) => {
          const c = clamp(u, 0, 1);
          return c * c * (3 - 2 * c);
        };
        const doze = sl < SLEEP_WAKE + SLEEP_OUT ? ease(sl / SLEEP_IN) * (1 - ease((sl - SLEEP_WAKE) / SLEEP_OUT)) : 0;
        if (doze > 0) {
          const snore = Math.sin(t * 1.15) * doze;
          const pose: Record<string, number> = {
            head_pitch: -0.42 + snore * 0.03, neck_pitch: -0.2 + snore * 0.02, head_roll: 0.07, ear: -0.45, ear_r: 0.45,
            tail_lift: -0.3 + snore * 0.01, left_hip_pitch: -0.07, right_hip_pitch: 0.07, left_knee: 0.14, right_knee: 0.14,
            left_ankle: -0.07, right_ankle: -0.07,
            // The arms go slack and hang toward the legs. Measured on the model, this pose leaves about 20 mm between
            // forearm and thigh; much further (0.33 / 0.85) and the curled fingers touch.
            L_shoulder: 0.2, R_shoulder: 0.2, L_elbow: 0.5, R_elbow: 0.5,
          };
          for (let i = 0; i < 4; i++) pose[`tail_pitch_${i}`] = -0.18;
          for (const sd of ["L", "R"]) {
            pose[`${sd}_f1a`] = pose[`${sd}_f2a`] = 0.4;
            pose[`${sd}_f1b`] = pose[`${sd}_f2b`] = 0.3;
            pose[`${sd}_th0`] = pose[`${sd}_th1`] = 0.3;
          }
          for (const name in joints) {
            const j = joints[name];
            j.goal += ((pose[name] ?? 0) - j.goal) * doze;
            j.speed += (3 - j.speed) * doze; // slow and heavy on the way down
          }
          // Waking: a shake through tail, head and knees, and a double blink
          if (sl > SLEEP_WAKE + 0.35 && shimmyStart < sleepStart) {
            shimmyStart = t;
            nextShimmy = t + 14 + Math.random() * 12;
            blinkUntil = t + 0.12;
            secondBlinkAt = t + 0.3;
            nextBlink = t + 3;
          }
        }

        // ---- Blink: the eye lights go out for a moment, sometimes twice
        if (t > nextBlink) {
          blinkUntil = t + 0.11;
          secondBlinkAt = Math.random() < 0.25 ? t + 0.26 : 0;
          nextBlink = t + 2.5 + Math.random() * 4.5;
        }
        if (secondBlinkAt && t > secondBlinkAt) {
          blinkUntil = t + 0.1;
          secondBlinkAt = 0;
        }
        // Petted, the eye lights soften and he takes long, slow blinks
        // Powering down they flicker once, then stay dark until he wakes
        const flicker = sl > 0.25 && sl < 0.4;
        const shut = doze > 0.45 || t < blinkUntil || (calm > 0.6 && Math.sin(t * 1.6) > 0.55);
        if (flicker) blinkUntil = Math.max(blinkUntil, t + 0.05);
        eyeMaterial.emissive.copy(shut ? EYE_OFF : EYE_ON);
        eyeMaterial.emissiveIntensity = shut ? 0.15 * (1 - doze * 0.8) : 1 - calm * 0.35;
        eyeMaterial.color.set(shut ? 0x55575c : 0xf2f2ea);
      }

      // ---- Drive the joints: ease toward the goal, never past a motor's limit
      for (const name in joints) {
        const j = joints[name];
        const goal = clamp(j.goal, j.def.range[0] - j.def.rest, j.def.range[1] - j.def.rest);
        j.now += (goal - j.now) * (1 - Math.exp(-dt * j.speed));
        j.group.quaternion.setFromAxisAngle(j.axis, j.now);
      }

      rig.updateMatrixWorld(true);

      // ---- Bend the cable sleeves between the parts they join
      m1.copy(rig.matrixWorld).invert();
      for (const sl of sleeves) {
        moved(sl.def.a, mA);
        moved(sl.def.b, mB);
        const n = sl.rest.length;
        for (let i = 0; i < n; i++) {
          va.copy(sl.rest[i]).applyMatrix4(mA);
          vb.copy(sl.rest[i]).applyMatrix4(mB);
          sl.now[i].lerpVectors(va, vb, sl.weight[i]);
        }
        // Rings around the centre line, each one carried on from the last so the tube never twists
        const r = sl.def.radius / 1000;
        const P = sl.pos.array as Float32Array;
        const N = sl.nor.array as Float32Array;
        for (let i = 0; i < n; i++) {
          tangent.subVectors(sl.now[Math.min(i + 1, n - 1)], sl.now[Math.max(i - 1, 0)]).normalize();
          if (i === 0 && side.set(0, 1, 0).cross(tangent).lengthSq() < 1e-4) side.set(1, 0, 0);
          side.addScaledVector(tangent, -side.dot(tangent)).normalize();
          side2.crossVectors(tangent, side);
          for (let k = 0; k < SIDES; k++) {
            const ang = (k / SIDES) * Math.PI * 2;
            const c = Math.cos(ang);
            const sn = Math.sin(ang);
            const o = (i * SIDES + k) * 3;
            const nx = side.x * c + side2.x * sn;
            const ny = side.y * c + side2.y * sn;
            const nz = side.z * c + side2.z * sn;
            N[o] = nx;
            N[o + 1] = ny;
            N[o + 2] = nz;
            P[o] = sl.now[i].x + nx * r;
            P[o + 1] = sl.now[i].y + ny * r;
            P[o + 2] = sl.now[i].z + nz * r;
          }
        }
        sl.pos.needsUpdate = true;
        sl.nor.needsUpdate = true;
      }

      // ---- Plant the feet: move the trunk so the left foot is exactly where it stands at rest
      m1.copy(rig.matrixWorld).invert().multiply(foot.matrixWorld); // the foot, as seen from the trunk
      rig.matrix.copy(rigBase).multiply(footRest).multiply(m2.copy(m1).invert());
      rig.matrixWorldNeedsUpdate = true;

      renderer.render(scene, camera);
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      resize.disconnect();
      watch.disconnect();
      window.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => m.dispose());
      });
      draco.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <>
      <div
        ref={hostRef}
        className={className ?? "droid-scene"}
        role="img"
        aria-label="T0-B1, a small bipedal droid in green, white and black. Its head turns to follow the cursor."
        style={{ position: "absolute", inset: 0, opacity: ready ? 1 : 0, transition: "opacity 0.6s ease" }}
      />
      {failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/projects/t0-b1/still.webp"
          alt="T0-B1, a small bipedal droid in green, white and black"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" }}
        />
      )}
      {hint && !failed && (
        <p
          className="stage-hint label"
          aria-hidden="true"
          style={{ opacity: hintVisible ? 1 : 0, transition: "opacity 1.2s ease" }}
        >
          {touch && touchHint ? touchHint : hint}
        </p>
      )}
    </>
  );
}
