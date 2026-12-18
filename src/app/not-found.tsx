import Link from "next/link";

export default function NotFound() {
  return (
    <main className="reading">
      <header className="reading-head reading-inner">
        <p className="label">404</p>
        <h1 className="display">That page is not here.</h1>
        <p className="lede">It may have moved, or the link may be wrong.</p>
        <div className="links">
          <Link className="more" href="/projects">
            See all projects
            <span className="arrow" aria-hidden="true">→</span>
          </Link>
        </div>
      </header>
    </main>
  );
}
