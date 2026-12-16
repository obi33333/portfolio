import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import DroidScene from "@/components/DroidScene";

export const metadata: Metadata = {
  title: "T0-B1 | Obadiah Bernstein",
  description: "T0-B1, otherwise known as Toby: a small 3D-printed bipedal droid of my own design. A build log of the design work so far.",
};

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

/** Where the 34 servos sit, one square per servo. */
function ServoMap() {
  const rows: { part: string; bus: number; small: number }[] = [
    { part: "Legs", bus: 10, small: 0 },
    { part: "Neck and head", bus: 3, small: 1 },
    { part: "Jaw and ears", bus: 0, small: 4 },
    { part: "Shoulders and elbows", bus: 4, small: 0 },
    { part: "Hands", bus: 0, small: 8 },
    { part: "Tail", bus: 1, small: 3 },
  ];
  const sq = 22;
  const gap = 6;
  const left = 200;
  const rowH = 38;
  return (
    <figure>
      <div className="diagram">
        <svg viewBox={`0 0 ${left + 10 * (sq + gap) + 20} ${rows.length * rowH + 46}`} role="img" aria-label="Servo count by body part: legs 10, neck and head 4, jaw and ears 4, shoulders and elbows 4, hands 8, tail 4.">
          {rows.map((r, i) => (
            <g key={r.part} transform={`translate(0 ${i * rowH + 8})`}>
              <text x={0} y={17} fontSize="15" fill="var(--ink)">{r.part}</text>
              {Array.from({ length: r.bus + r.small }, (_, k) => (
                <rect key={k} x={left + k * (sq + gap)} y={0} width={sq} height={sq} fill={k < r.bus ? "var(--walnut)" : "var(--cognac)"} />
              ))}
            </g>
          ))}
          <g transform={`translate(0 ${rows.length * rowH + 18})`} fontSize="13" fill="var(--walnut)">
            <rect x={0} y={0} width={14} height={14} fill="var(--walnut)" />
            <text x={22} y={12}>12 V bus servo (18)</text>
            <rect x={190} y={0} width={14} height={14} fill="var(--cognac)" />
            <text x={212} y={12}>small servo (16)</text>
          </g>
        </svg>
      </div>
      <figcaption>All 34 servos, one square each. The big bus servos carry the weight; the small ones do fingers, face and tail tip.</figcaption>
    </figure>
  );
}

/** The power path from the cells in the tail to the servos and the head. */
function PowerChain() {
  const main = ["4 cells in the tail", "Protection board", "15 A fuse", "Main switch", "12 V step-down", "18 bus servos"];
  const w = 132;
  const gap = 20;
  const total = main.length * w + (main.length - 1) * gap;
  const bx = 3 * (w + gap) + w / 2;
  return (
    <figure>
      <div className="diagram">
        <svg viewBox={`0 0 ${total} 190`} role="img" aria-label="Power path: four cells in the tail, protection board, 15 amp fuse, main switch, 12 volt step-down, 18 bus servos. A fused branch after the switch goes up the neck to two 5 volt converters in the head.">
          {main.map((m, i) => {
            const x = i * (w + gap);
            return (
              <g key={m}>
                <rect x={x} y={14} width={w} height={48} fill={i === 0 ? "var(--teal)" : "var(--walnut)"} />
                <text x={x + w / 2} y={43} textAnchor="middle" fill="var(--cream)" fontSize="13" fontWeight="600">{m}</text>
                {i < main.length - 1 && <path d={`M${x + w + 3} 38 h${gap - 8} m-5 -5 l5 5 l-5 5`} fill="none" stroke="var(--ink)" strokeWidth="1.6" />}
              </g>
            );
          })}
          <path d={`M${bx} 62 v44 m-5 -6 l5 6 l5 -6`} fill="none" stroke="var(--cognac)" strokeWidth="1.6" />
          <text x={bx + 12} y={90} fontSize="12" fill="var(--cognac-deep)">7.5 A fuse, up the neck</text>
          <rect x={bx - 150} y={110} width={300} height={48} fill="var(--cognac)" />
          <text x={bx} y={131} textAnchor="middle" fill="var(--cream)" fontSize="13" fontWeight="600">Two 5 V converters in the head</text>
          <text x={bx} y={149} textAnchor="middle" fill="var(--cream)" fontSize="12">one for the computer, one for the small servos</text>
        </svg>
      </div>
      <figcaption>The power path. The cells sit in the tail so their weight balances the arms.</figcaption>
    </figure>
  );
}

/** Static load on the hardest-working joints, as a share of the servo's stall torque. */
function TorqueBars() {
  const rows = [
    { name: "Knee, one foot, crouched", v: 109 },
    { name: "Hip roll, one foot, upright", v: 77 },
    { name: "Knee, one foot, upright", v: 57 },
    { name: "Knee, two feet, crouched", v: 55 },
    { name: "Hip roll, two feet", v: 41 },
    { name: "Neck", v: 29 },
    { name: "Shoulder", v: 6 },
  ];
  const left = 250;
  const scale = 3.6;
  const rowH = 32;
  return (
    <figure>
      <div className="diagram">
        <svg viewBox={`0 0 ${left + 120 * scale + 50} ${rows.length * rowH + 40}`} role="img" aria-label="Static joint load as a percentage of servo stall torque. Knee on one foot crouched 109 percent, hip roll on one foot upright 77, knee on one foot upright 57, knee on two feet crouched 55, hip roll on two feet 41, neck 29, shoulder 6.">
          {rows.map((r, i) => (
            <g key={r.name} transform={`translate(0 ${i * rowH + 6})`}>
              <text x={0} y={16} fontSize="14" fill="var(--ink)">{r.name}</text>
              <rect x={left} y={2} width={r.v * scale} height={18} fill={r.v > 100 ? "var(--cognac)" : "var(--walnut)"} />
              <text x={left + r.v * scale + 8} y={16} fontSize="13" fill="var(--ink)" fontWeight="600">{r.v}%</text>
            </g>
          ))}
          <path d={`M${left + 100 * scale} 0 v${rows.length * rowH + 6}`} stroke="var(--ink)" strokeWidth="1.4" strokeDasharray="4 4" />
          <text x={left + 100 * scale} y={rows.length * rowH + 26} textAnchor="middle" fontSize="12" fill="var(--walnut)">servo stalls</text>
        </svg>
      </div>
      <figcaption>Calculated holding load on each joint, as a share of what the servo can hold before it stalls. Standing on one bent leg is over the line.</figcaption>
    </figure>
  );
}

export default function DroidPage() {
  return (
    <main className="reading">
      <Link href="/projects" className="back">← Projects</Link>

      <header className="reading-head reading-inner">
        <p className="label">Robotics, in progress</p>
        <h1 className="display">T0-B1</h1>
        <p className="lede">
          Otherwise known as Toby. A small 3D-printed bipedal droid of my own design, with a balancing tail,
          tendon-driven fingers and a sensor head built around a Raspberry Pi 5.
        </p>
      </header>

      <p className="label section-label">Interactive 3D model</p>
      <div className="model-frame" style={{ position: "relative", overflow: "hidden" }}>
        <DroidScene />
      </div>
      <p className="caption">Drag sideways to turn him, drag down to make him crouch, click for a wave, and stroke his head. Every movement is a real joint on the robot, inside its real limits.</p>

      <div className="prose reading-inner">
        <dl className="spec">
          <div><dt>Status</dt><dd>Designed, parts printing, not yet assembled</dd></div>
          <div><dt>Servos</dt><dd>34</dd></div>
          <div><dt>Printed parts</dt><dd>163, in PETG and TPU</dd></div>
          <div><dt>Weight</dt><dd>About 2.3 kg in CAD, not yet weighed</dd></div>
          <div><dt>Computer</dt><dd>Raspberry Pi 5 in the head</dd></div>
          <div><dt>Battery</dt><dd>4 cells in the tail</dd></div>
          <div><dt>Legs</dt><dd>Open Duck Mini v2</dd></div>
        </dl>

        <p>
          Toby is not built yet. The model above is the real design, down to every screw hole, and the final parts
          started printing on 14 December 2026. So far I have printed and tested hands and a set of test pieces.
          Walking has only been tried in simulation.
        </p>
        <p>
          I want to show how expressive a small robot can be when it is designed for it. That is why a robot this
          size has a jaw, two ears, a tail that curls and hands with opposed thumbs.
        </p>

        <h2>How it got here</h2>
        <p>
          The early versions, in November, grew into a much bigger machine: about 86 cm tall and 9.5 kg, with large
          gimbal motors and a parts list near $2,900. That was far outside a $500 budget, and a simulation showed the big design
          could walk but could not turn, because the legs had no hip rotation. So the robot got smaller.
        </p>
        <p>
          The smaller versions that followed mostly failed on looks, and I kept starting over. It went better once
          I stopped doing that and kept the parts I liked from one version to the next.
        </p>
        <p>
          The legs come from the{" "}
          <a href="https://github.com/apirrone/Open_Duck_Mini" target="_blank" rel="noreferrer">Open Duck Mini v2</a>,
          an open-source walking robot released under the Apache 2.0 licence that has been shown walking on real
          hardware. Toby keeps its legs, pelvis and walking software. The torso, head, arms, hands and tail are new.
        </p>
        <Figure
          src="/projects/t0-b1/red.jpg"
          alt="A later render in red, white and grey: a wide flat head with a hood, two round eye lights, black ribbed cable tubes on the arms."
          width={1800}
          height={1440}
          caption="29 November: the wide head, real hands and cable tubes, still in red and white."
        />
        <Figure
          src="/projects/t0-b1/side.jpg"
          alt="Side view of the whole droid in green and white: wide head with antennas, arm reaching forward, bent legs, and a long tail with a ribbed tip."
          width={914}
          height={845}
          caption="10 December: green and white. The filament colour is only for reference; he will be painted."
        />

        <h2>Motors</h2>
        <ServoMap />
        <p>
          The legs, neck, shoulders, elbows and tail lift use Feetech STS3215 bus servos, which report their own
          position. One smaller bus servo rolls the head. Fifteen hobby-size servos handle everything light: fingers,
          thumbs, jaw, ears and the tail tip.
        </p>
        <p>
          The stock robot runs its servos at 7.4 V. With arms, a bigger head and a tail on top, that was not enough
          for the knees. A spring at the knee would have helped but costs range of motion, and stronger servos added
          about $300. I kept four battery cells and moved to the 12 V version of the same servo.
        </p>
        <TorqueBars />
        <p>
          Even at 12 V, holding the whole robot on one bent leg asks for more than the knee servo can give, so
          he only lifts a foot from an upright pose.
        </p>

        <h2>Balance and the tail</h2>
        <p>
          Adding arms moved the centre of mass 12.8 mm forward. A longer tail fixed that on paper and looked wrong,
          so the tail carries hidden weight instead. The battery lives there too. When the back was later made 45 mm
          longer, the tail moved rearward with it and the extra weight needed dropped from 249 g to 113 g.
        </p>
        <PowerChain />
        <Figure
          src="/projects/t0-b1/pod.jpg"
          alt="Cutaway views of the tail battery pod, before and after: four blue cells, with a red fuse holder fitted underneath them in the after views."
          width={1800}
          height={831}
          caption="The battery pod in the tail, before and after, from the side and in cross-section. The fuse holder (red) turned out to be 49 mm long, not the small block I had drawn. It fits under the cells (blue) without making the pod any bigger."
        />

        <h2>Wiring</h2>
        <p>
          I did not want loose wires showing, and I did not want fake panels hiding them either. Wiring is either
          inside the shell or runs in a ribbed flexible tube that plugs into a port shaped into the surface. There
          are four tube sizes, from 3 mm for a foot switch to 8.2 mm for the neck, which carries 26 conductors.
        </p>
        <Figure
          src="/projects/t0-b1/ports.jpg"
          alt="Close-up render of black ribbed tubes plugging into smooth white collars on the droid's shoulder."
          width={1400}
          height={1006}
          caption="Tubes plug into collars that are part of the shell."
        />
        <p>
          I moved each joint through its full range in the model to make sure its tube never bends too tightly
          and never touches another part.
        </p>
        <Figure
          src="/projects/t0-b1/neck.jpg"
          alt="Six renders of the head turned and tilted to its limits, with the black neck tube flexing behind it. An earlier red version is shown."
          width={1800}
          height={1018}
          caption="The neck tube at the ends of head travel."
        />
        <Figure
          src="/projects/t0-b1/hatch.jpg"
          alt="Render of the droid's back with the hatch removed, showing circuit boards and red, blue and green wire runs inside."
          width={1800}
          height={1440}
          caption="Inside the back. The power converter and charger did not fit the original trunk, which is why the back grew 45 mm."
        />

        <h2>Hands</h2>
        <p>
          Each hand has two fingers and a thumb that both swings and curls. The fingers are pulled closed by fishing
          line wound onto small servo spools, and spring back on elastic. Both joints of a finger share one servo.
          The four servos for each hand are driven by a small microcontroller in the forearm.
        </p>
        <p>
          The hands are the part I have tested most on the bench. This is an early printed hand, wired to a breadboard,
          curling its fingers.
        </p>
        <figure>
          <div className="media-frame">
            <video src="/projects/t0-b1/hand-test.mp4" controls playsInline preload="metadata" muted />
          </div>
          <figcaption>Bench test of an early printed hand, 2 December: closing, then opening and closing again.</figcaption>
        </figure>
        <p>
          The printed test pieces showed which spool size winds the line cleanly. They also showed the thumb
          string slipping out of its slot, so that channel now has a screwed lid.
        </p>
        <p>
          The newest change puts a thin force sensor in each fingertip. The sensor wires have to cross two moving
          joints without showing. Each finger joint now turns on a hollow printed axle, 4.3 mm across with a 1.9 mm
          bore, and the wires run through the middle, so they twist slightly but never stretch.
        </p>
        <Figure
          src="/projects/t0-b1/hinge.png"
          alt="A cross-section drawing of a finger joint, showing a gold hollow axle with a red wire running through its centre."
          width={810}
          height={582}
          caption="A section through a finger joint, in millimetres: the hollow axle in gold, the sensor wire in red. The slot the wire leaves by was widened after this drawing."
        />

        <h2>Measuring the real parts</h2>
        <p>
          Several of the parts I bought did not match the sizes in their listings. When they arrived I measured
          each one with calipers and changed the model to match. The power converter was 30 mm tall, not 27. The battery board was 5 mm
          thick, not 4, which meant raising the whole battery door by 2 mm.
        </p>
        <Figure
          src="/projects/t0-b1/measure.jpg"
          alt="A hand holding a black servo in digital calipers that read 45.4 millimetres."
          width={1400}
          height={1083}
          caption="A leg servo: 45.4 mm, against 45.22 in the model."
        />

        <h2>Making it printable</h2>
        <p>
          The first full head print took about 18 hours and snapped coming off the bed. Some of its walls were far
          too thin, in places I had not thought to check. Since then I check every part for thin walls, narrow necks
          and pieces held on by a sliver.
        </p>
        <Figure
          src="/projects/t0-b1/thin.jpg"
          alt="Two printed parts, each shown from both sides, with thin areas covered in red or yellow dots."
          width={1800}
          height={340}
          caption="A thin-wall scan of two parts. Red is under 1.15 mm, yellow is just under the 2 mm target. Each flagged area is thickened, or kept thin only where it carries no load."
        />
        <p>
          Laying the parts out for printing showed a second problem. Many of them stood on tiny footprints with
          large overhangs. I split or reshaped the sixteen worst, and the trunk frame went from one piece to eight.
        </p>
        <Figure
          src="/projects/t0-b1/forearm.jpg"
          alt="The forearm on a print bed as one piece with large red support areas, and below it split into three coloured pieces."
          width={1600}
          height={871}
          caption="The forearm. As one piece it stands on a small foot and needs supports everywhere marked red. Split into three, each piece prints cleanly."
        />
        <Figure
          src="/projects/t0-b1/plates.png"
          alt="Top-down layouts of nine print plates filled with green, grey, black and clear parts."
          width={1800}
          height={726}
          caption="The final set: nine plates, about 102 hours of printing and just under 2 kg of filament."
        />

        <h2>Range of motion and walking</h2>
        <p>
          In the model, no two parts overlap, and the head and tail can move through their ranges without hitting
          anything. A few extreme poses do collide, such as looking up while turned far to the side. Those are
          blocked in software. The interactive model at the top of this page uses the same joint limits.
        </p>
        <p>
          In simulation, an earlier and lighter version of this design walked and turned using Open Duck&apos;s
          published walking software, and fell when it carried 150 g in each hand. The current design has not been
          walked in simulation yet.
        </p>

        <h2>Still to do</h2>
        <p>
          I am still printing, and three plates are waiting on a charger board that has not arrived. Then I build
          him and find out what he actually weighs, how long the battery lasts and
          whether the hands can hold anything.
        </p>
        <p>
          I already know some leg poses hit the tail, so those joint limits have to come in. None of the control
          software has run on the real robot yet.
        </p>
        <p>
          I have spent well over $1,000 on this so far. The plan was $500.
        </p>
      </div>
    </main>
  );
}
