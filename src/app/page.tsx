import Link from "next/link";
import Image from "next/image";
import DroidScene from "@/components/DroidScene";
import HeadshotExpand from "@/components/HeadshotExpand";

function Arrow() {
  return <span className="arrow" aria-hidden="true">→</span>;
}

export default function Home() {
  return (
    <main>
      {/* The room: a walnut panel beside a cream wall, with the droid on display */}
      <section className="room" aria-label="Introduction">
        <div className="intro panel-walnut on-dark">
          <div>
            <h1 className="display">
              I make robots and interactive projects that people want to play with.
            </h1>
            <p>
              Solutions engineer at Neuraville, where I build robot brains out of spiking neural networks and move
              them from simulation onto real hardware. Also a software engineer at W.J. Beitler. Graduate of Chatham
              University in Immersive Media.
            </p>
          </div>
        </div>

        <div className="stage">
          <div className="print" aria-hidden="true">
            <i className="sq-gold" />
            <i className="sq-green" />
            <i className="sq-white" />
          </div>
          <p className="stage-note label">
            T0-B1
          </p>
          <DroidScene hint="Drag to turn" touchHint="Tap, drag or pet him" />
        </div>
      </section>

      <section className="entry" aria-labelledby="droid-title">
        <div className="entry-head">
          <span className="numeral" aria-hidden="true">01</span>
          <div>
            <p className="label">Robotics, in progress</p>
            <h2 className="display" id="droid-title">T0-B1, a little bipedal droid</h2>
          </div>
        </div>
        <div className="entry-body">
          <p>
            Toby is a small walking droid I am designing and building myself. That is him above. Every
            part is printed and I have started assembling him. The build log covers how the design got here.
          </p>
          <Link className="more" href="/projects/t0-b1">
            Read the build log
            <Arrow />
          </Link>
        </div>
      </section>

      <section className="work work--inset" aria-labelledby="haptic-title">
        <div className="work-text">
          <span className="numeral" aria-hidden="true">02</span>
          <div>
            <p className="label">Senior thesis, Chatham University</p>
            <h2 className="display" id="haptic-title">Haptic alarm system</h2>
            <p>
              A haptic alarm system to replace audio alerts in medical environments, where alarm fatigue is a real
              problem.
            </p>
            <Link className="more" href="/projects/capstone">
              See the capstone
              <Arrow />
            </Link>
          </div>
        </div>
        <div className="work-image">
          <Image
            src="/projects/capstone/FobsInChargingStation.jpg"
            alt="Three blue haptic alarm fobs sitting in their charging dock"
            fill
            sizes="(max-width: 760px) 100vw, 58vw"
          />
        </div>
      </section>

      <section
        className="work work--flip"
        aria-labelledby="beitler-title"
        style={{ marginTop: "clamp(64px, 8vw, 120px)" }}
      >
        <div className="work-image">
          <Image
            src="/projects/wj-beitler/thumb.jpg"
            alt="A W.J. Beitler truck trailer in front of the Pittsburgh skyline"
            fill
            sizes="(max-width: 760px) 100vw, 58vw"
          />
        </div>
        <div className="work-text panel-teal on-dark">
          <span className="numeral" aria-hidden="true">03</span>
          <div>
            <p className="label">2025 to present</p>
            <h2 className="display" id="beitler-title">Software engineer, W.J. Beitler</h2>
            <p>W.J. Beitler is a trucking company. I have built four mobile apps there that the warehouse staff use.</p>
            <Link className="more" href="/projects/wj-beitler">
              About the work
              <Arrow />
            </Link>
          </div>
        </div>
      </section>

      <section className="all-projects" aria-label="All projects">
        <Link href="/projects">
          All projects<span aria-hidden="true"> →</span>
        </Link>
      </section>

      <section className="about" id="contact" aria-label="Contact">
        <figure className="about-photo">
          <HeadshotExpand
            src="/headshots/R5__2100_graded.jpg"
            alt="Obadiah Bernstein outdoors in a plaid shirt"
            credit="Shot by Liam Lyons"
          />
        </figure>
        <div className="about-text">
          <p className="label">Contact</p>
          <p className="say">Get in touch. I like hearing what other people are building.</p>
          <ul className="contact-lines">
            <li>
              <span>Email</span>
              <a href="mailto:Bernsteinobadiah@gmail.com">Bernsteinobadiah@gmail.com</a>
            </li>
            <li>
              <span>LinkedIn</span>
              <a href="https://www.linkedin.com/in/obadiah-bernstein" target="_blank" rel="noreferrer">obadiah-bernstein</a>
            </li>
            <li>
              <span>Resume</span>
              <a href="/Obadiah_Resume.pdf" download="Obadiah_Resume.pdf">Download the PDF</a>
            </li>
          </ul>
        </div>
      </section>
    </main>
  );
}
