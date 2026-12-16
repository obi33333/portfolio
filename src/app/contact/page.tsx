import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Contact | Obadiah Bernstein",
  description: "Get in touch with Obadiah Bernstein.",
};

export default function ContactPage() {
  return (
    <main className="contact-page">
      <div className="work-text panel-walnut on-dark">
        <div>
          <p className="label">Contact</p>
          <h1 className="display">Feel free to reach out.</h1>
          <p>Email is the best way to reach me, about a project, a role or anything on this site.</p>
          <ul className="contact-lines">
            <li>
              <span>Email</span>
              <a href="mailto:Bernsteinobadiah@gmail.com">Bernsteinobadiah@gmail.com</a>
            </li>
            <li>
              <span>Resume</span>
              <a href="/Obadiah_Resume.pdf" download="Obadiah_Resume.pdf">Download the PDF</a>
            </li>
          </ul>
        </div>
      </div>
      <div className="contact-photo">
        <Image src="/cat.png" alt="A cat" fill sizes="(max-width: 760px) 100vw, 58vw" priority />
        <small>shot by Liam Lyons</small>
      </div>
    </main>
  );
}
