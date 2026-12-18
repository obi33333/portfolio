import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact | Obadiah Bernstein",
  description: "Get in touch with Obadiah Bernstein.",
};

export default function ContactPage() {
  return (
    <main className="contact-page">
      {/* The whole photo, full width, starting partway down the page. Its top is black, so the page above it is too. */}
      <div className="contact-cat">
        {/* A copy of cat.png with the grainy dark background smoothed. Served as is, so it is not recompressed. */}
        <picture>
          {/* Wide windows get a wider version of the photo (the rug continued out to both sides), so she is not zoomed in */}
          <source media="(min-width: 1024px) and (min-aspect-ratio: 11/10)" srcSet="/cat-wide.webp" />
          <img src="/cat-smooth.webp" alt="A cat on a rug, looking straight up" fetchPriority="high" />
        </picture>
      </div>

      {/* The details sit in the black above the cat, where the cat is looking */}
      <div className="contact-text on-dark">
        <p className="label">Contact</p>
        <h1 className="display">Get in touch</h1>
        <p className="contact-say">I like hearing what other people are building.</p>
        <a className="contact-email" href="mailto:Bernsteinobadiah@gmail.com">
          Bernsteinobadiah@gmail.com
        </a>
        <a className="contact-resume" href="/Obadiah_Resume.pdf" download="Obadiah_Resume.pdf">
          Download resume
        </a>
      </div>

      <small className="contact-credit">shot by Liam Lyons</small>
    </main>
  );
}
