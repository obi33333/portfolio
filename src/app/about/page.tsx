import Link from "next/link";
import type { Metadata } from "next";
import HeadshotExpand from "@/components/HeadshotExpand";

export const metadata: Metadata = {
  title: "About | Obadiah Bernstein",
  description:
    "About Obadiah Bernstein: robotics, software and interactive projects.",
};

export default function AboutPage() {
  return (
    <main className="reading">
      <Link href="/" className="back">← Home</Link>

      <header className="list-page-head">
        <h1 className="display">About me</h1>
      </header>

      <div className="about-page">
        <section className="prose">
          <p>
            My name is Obadiah Bernstein. I make robots and interactive
            projects that people want to play with.
          </p>
          <p>
            I work two jobs. At Neuraville I am a solutions engineer. I build
            robot brains out of spiking neural networks, test them in
            simulation and move them onto real hardware. I also led three
            University of Pittsburgh capstone students through an inverse
            kinematics project.
          </p>
          <p>
            At W.J. Beitler, a trucking company, I am a software engineer. I
            have built four mobile apps there that the warehouse staff use.
          </p>
          <p>
            I am a graduate of Chatham University. I majored in Immersive Media,
            which allowed me opportunities to develop software and learn
            development processes and programming languages.
          </p>
          <p>
            I worked for Chatham’s Information Technology Department, and in
            Chatham’s Immersive Media department as a Studio Assistant, where I
            developed and built robots, created and ran workshops for labs, and
            conveyed complex information to beginner-level programmers.
          </p>
          <p>
            My experiences as a student and employee in the Immersive Media
            department expanded my abilities as an independent designer and
            artist. I love multimedia art, from sewing to 3D modeling.
          </p>
        </section>
        <figure>
          <HeadshotExpand
            src="/headshots/R5__2100_graded.jpg"
            alt="Obadiah Bernstein outdoors in a plaid shirt"
            credit="Shot by Liam Lyons"
            priority
          />
        </figure>
      </div>
    </main>
  );
}
