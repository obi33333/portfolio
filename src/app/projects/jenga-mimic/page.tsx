import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Jenga Mimic | Obadiah Bernstein",
  description:
    "A simulated robot arm that copies layouts of wooden bricks and rebuilds them from memory, run by a spiking neural brain of about 240,000 neurons instead of a script.",
};

const TAGS = ["Robotics", "FEAGI", "Spiking Neural Networks", "Computer Vision", "MuJoCo", "Python", "Simulation"];

function Figure({ src, alt, width, height, caption }: { src: string; alt: string; width: number; height: number; caption: string }) {
  return (
    <figure>
      <div className="media-frame is-image">
        <Image src={src} alt={alt} width={width} height={height} />
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

function Clip({ src, caption }: { src: string; caption: string }) {
  return (
    <figure>
      <div className="media-frame">
        <video src={src} controls playsInline preload="metadata" muted />
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** The path a signal takes through the brain, drawn as a row of regions. */
function BrainFlow() {
  const steps = [
    { name: "Scene", note: "finds each brick" },
    { name: "Memory", note: "stores and replays" },
    { name: "Compose", note: "describes the shape" },
    { name: "Build", note: "sets targets" },
    { name: "Decide", note: "picks one job" },
    { name: "Pick and Place", note: "moves the arm" },
  ];
  const w = 150;
  const gap = 22;
  const total = steps.length * w + (steps.length - 1) * gap;
  return (
    <figure>
      <div className="diagram">
        <svg viewBox={`0 0 ${total} 150`} role="img" aria-label="Signal flow through the brain: Scene, Memory, Compose, Build, Decide, Pick and Place, then the arm changes the mat and the camera looks again.">
          {steps.map((s, i) => {
            const x = i * (w + gap);
            return (
              <g key={s.name}>
                <rect x={x} y={20} width={w} height={64} fill={i === 1 ? "var(--teal)" : "var(--walnut)"} />
                <text x={x + w / 2} y={48} textAnchor="middle" fill="var(--cream)" fontSize="15" fontWeight="600">{s.name}</text>
                <text x={x + w / 2} y={68} textAnchor="middle" fill="var(--cream)" fontSize="12">{s.note}</text>
                {i < steps.length - 1 && (
                  <path d={`M${x + w + 3} 52 h${gap - 9} m-5 -5 l5 5 l-5 5`} fill="none" stroke="var(--ink)" strokeWidth="1.6" />
                )}
              </g>
            );
          })}
          <path d={`M${total - w / 2} 84 v36 H${w / 2} V90 m-5 6 l5 -6 l5 6`} fill="none" stroke="var(--cognac)" strokeWidth="1.6" />
          <text x={total / 2} y={140} textAnchor="middle" fill="var(--cognac-deep)" fontSize="13">the mat changes, the camera looks again</text>
        </svg>
      </div>
      <figcaption>
        The main path through the brain. Memory (green) is the only part that learns. Smaller regions handle supply
        spots, wrist-camera centring and stray bricks.
      </figcaption>
    </figure>
  );
}

export default function JengaMimicPage() {
  return (
    <main className="reading">
      <Link href="/projects/robotics" className="back">← Robotics / Product Production</Link>

      <header className="reading-head reading-inner">
        <p className="label">Robotics, Neuraville</p>
        <h1 className="display">Jenga Mimic</h1>
        <p className="when">December 2026</p>
        <p className="lede">
          You lay out up to three wooden bricks on a mat. A robot arm looks, works out the shape, and builds the same
          shape on its own mat. Hold up some fingers and it remembers the layout; hold them up again over an empty mat
          and it builds it from memory. The arm is run by a spiking neural brain of about 240,000 neurons. No pick is
          scripted.
        </p>
        <p className="tags">{TAGS.join(" / ")}</p>
      </header>

      <div className="prose reading-inner">
        <Figure
          src="/projects/jenga-mimic/hero.jpg"
          alt="A white six-axis robot arm in a simulator gripping a small wooden brick above a black mat, with a second mat of spare bricks behind it."
          width={1920}
          height={1080}
          caption="The simulated xArm 6 placing a brick on its build mat. Spare bricks wait on the supply mat behind."
        />

        <h2>What it does</h2>
        <p>
          There are two mats. The human mat is real: a black mat on a desk under an overhead camera, with plain wooden
          bricks, 75 by 25 by 15 mm. The robot mat is in simulation, where a UFACTORY xArm 6 with a parallel gripper
          has three spare bricks at fixed supply spots.
        </p>
        <p>
          When the two mats differ, the brain picks one job: add a brick, remove one, or move one. The arm does that
          job, then the brain looks again. It keeps going until the robot mat has the same shape as the human mat.
          Empty the human mat and the arm puts its bricks back.
        </p>
        <p>
          It copies the shape, not the exact position. Slide the whole layout across the human mat and the robot does
          nothing, because the shape has not changed.
        </p>

        <Clip
          src="/projects/jenga-mimic/copy.mp4"
          caption="Copying a one-brick layout (2x speed) and a three-brick layout (4x speed). Speed marks on screen are true. The human mat is a real recording; the robot views are re-drawn from the logged simulation run."
        />

        <h2>What is real and what is simulated</h2>
        <p>
          The arm has only ever run in the MuJoCo simulator. The bricks, the mat and the
          overhead camera on the human side are real, and a live camera fed the brain during development.
        </p>
        <p>
          For the recorded demo, the human mat was footage from an earlier session fed to the brain as still frames,
          and the finger-count cue was entered by hand, with a video of the gesture standing in for it on screen. A
          live webcam turned out to flood the memory with thousands of near-identical entries, which is why stills
          were used. Running the whole thing from a live camera, and on a physical arm, is still to do.
        </p>

        <h2>How the brain sees</h2>
        <p>
          The only thing done outside the brain on the vision side is flattening: a small script finds the four corners
          of the mat and squares the camera image onto a grid of 40 by 60 cells. Each cell is roughly 8 mm across. All
          the detection happens in the brain.
        </p>
        <Figure
          src="/projects/jenga-mimic/camera-to-grid.png"
          alt="Left: an overhead photo of a black mat with two wooden bricks, overlaid with a green outline and a grid of red sample dots. Right: the same scene as a coarse grid of large pixels."
          width={1500}
          height={607}
          caption="Left: the camera frame with the mat outline found. Right: the coarse grid that is actually sent to the brain. One brick is lying flat, one is standing."
        />
        <p>
          Inside the brain, the Scene region turns that grid into bricks. It separates wood from mat by colour, runs
          eight oriented line detectors over the result, and settles on one centre per brick. Each brick ends up as a
          position, an angle in steps of 22.5 degrees, and whether it is lying flat, on its edge or standing.
        </p>
        <Figure
          src="/projects/jenga-mimic/layouts-real.jpg"
          alt="Six overhead photos of a black mat: empty, then with one, two, three, three and three wooden bricks in different arrangements."
          width={1440}
          height={540}
          caption="The empty mat and the five layouts used for testing, as photographed."
        />
        <Figure
          src="/projects/jenga-mimic/layouts-grid.png"
          alt="The same six scenes as low-resolution grids, each brick a few pale cells on a dark background."
          width={1920}
          height={270}
          caption="The same six scenes as the brain receives them: coarse, and turned a quarter turn from the photos."
        />

        <h2>How it decides what to do</h2>
        <BrainFlow />
        <p>
          <b>Compose</b> describes a layout as a shape. It chooses one brick as the anchor and records where every other
          brick sits relative to it, and at what angle. That description is the same wherever the layout is on the mat.
        </p>
        <p>
          <b>Build</b> turns the human shape into targets on the robot mat: the robot&apos;s anchor brick plus each
          relation from the human side. If the robot mat is empty, the first target is simply where the human anchor is.
        </p>
        <p>
          <b>Decide</b> compares targets with the bricks already on the robot mat. A target with no brick means add. A
          brick with no target means remove. Both at once means move. It waits until the picture has been steady for
          34 of the last 45 brain cycles, with the arm parked, before it commits to a job.
        </p>
        <p>
          <b>Pick and Place</b> runs a ten-step sequence: hover, descend, close, hold, lift, hover, descend, open, wait,
          lift. The brain outputs where the tool should go; the robot controller works out the joint angles.
        </p>
        <p>
          There is no success or failure signal passed back to the planner. After every job the brain just looks at
          both mats again. If a brick landed badly, that shows up as a difference and becomes the next job.
        </p>

        <h2>Memory by gesture</h2>
        <p>
          This is the part that learns. Hold up one to five fingers while a layout is on the mat and the brain stores
          the pair: the finger count as a cue, the layout as a pattern, and one new connection between them. One
          showing is enough.
        </p>
        <p>
          Later, hold up the same number of fingers over an empty mat. The cue fires, the connection fires the stored
          pattern, and the pattern is replayed into the same place the live camera normally feeds. The rest of the
          brain cannot tell the difference, so the arm builds the layout as if it were lying there. Drop your hand and
          the replay stops, the mat reads as empty, and the arm clears up.
        </p>
        <Clip
          src="/projects/jenga-mimic/memory.mp4"
          caption="Four layouts taught with four gestures, then two recalled over an empty mat (3x and 4x speed). The teach frames are composited: the gesture was filmed separately and stands in for a cue entered by hand."
        />

        <h2>What is learned and what is wired</h2>
        <p>
          Only the five layout memories and their cues are learned. Vision, the shape description, planning and
          the arm sequence are circuits I wired by hand, each built by a Python script that creates the neuron
          areas and connections. Three things run outside the brain: flattening the camera image, the joint-angle
          maths and counting fingers.
        </p>
        <p>
          Everything in the brain runs as spiking activity at about 30 cycles a second, and the only way anything
          gets remembered is by a connection forming.
        </p>
        <dl className="spec">
          <div><dt>Neurons</dt><dd>239,924</dd></div>
          <div><dt>Synapses</dt><dd>3,025,247</dd></div>
          <div><dt>Neuron areas</dt><dd>832, in 11 regions</dd></div>
          <div><dt>Brain rate</dt><dd>30 cycles a second, target</dd></div>
          <div><dt>Platform</dt><dd>FEAGI, MuJoCo 3.6</dd></div>
        </dl>

        <h2>What went wrong along the way</h2>
        <p>
          The project started as something smaller: a different simulated arm turning one brick to match the angle of a
          real one. Two days in, it moved to the xArm 6 and to whole layouts.
        </p>
        <p>
          An early version found the bricks with ordinary computer-vision code outside the brain. I took that out. Since then
          only the flattening happens outside, and all detection and all decisions happen in the brain.
        </p>
        <p>
          The arm once stacked all three bricks on the same spot, because its own
          body was hiding the brick it had just placed from the camera. A wrist control loop spun the last joint
          94 degrees in five seconds, and the arm tipped over and dropped the brick. The first attempt at
          memory, attached to the raw camera image, stored about seven new memories a second.
        </p>
        <p>
          Most of these had the same cause: a signal flickered for one cycle and got latched as a target. The fix
          was usually to make the brain wait for a steady picture before acting.
        </p>

        <h2>Results</h2>
        <p>
          Measured on the final brain, with the human mat emptied between layouts. Error is how far each brick ended
          from where it should be, after lining the two shapes up.
        </p>
        <dl className="spec">
          <div><dt>Copy, 1 brick</dt><dd>13 mm, built in 14 s</dd></div>
          <div><dt>Copy, 2 bricks</dt><dd>3 and 6 mm, 77 s</dd></div>
          <div><dt>Copy, 3 bricks</dt><dd>3 to 28 mm, 48 to 116 s</dd></div>
          <div><dt>Recall from memory</dt><dd>All 5 layouts, 5 to 35 mm, 16 to 80 s</dd></div>
          <div><dt>Time per brick</dt><dd>About 15 s</dd></div>
        </dl>
        <p>
          The slow builds are the ones where a brick was picked up and placed a second time. One recall needed a second
          take; the first built two bricks of three.
        </p>

        <h2>What it cannot do yet</h2>
        <p>
          Changing straight from one layout to another, without emptying the mat in between, does not work. A brick
          left on its edge blocks everything. Bricks that touch end to end are read poorly, and placement is within
          about 3 to 30 mm when I was aiming for 5. My target of three bricks placed in under 20 seconds was not
          reached.
        </p>
        <p>
          Next is the live camera end to end, then a physical arm.
        </p>
      </div>
    </main>
  );
}
