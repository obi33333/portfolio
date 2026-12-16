"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SiteHeader() {
  const pathname = usePathname();
  const current = (href: string) =>
    (href === "/" ? pathname === "/" : pathname.startsWith(href)) ? "page" : undefined;

  return (
    <header className="site-header">
      <Link className="site-name" href="/" aria-current={current("/")}>
        Obadiah Bernstein
      </Link>
      <nav className="site-nav" aria-label="Main">
        <ul>
          <li>
            <Link href="/projects" aria-current={current("/projects")}>Projects</Link>
          </li>
          <li>
            <Link href="/about" aria-current={current("/about")}>About</Link>
          </li>
          <li>
            <a href="/Obadiah_Resume.pdf" download="Obadiah_Resume.pdf">Resume</a>
          </li>
          <li>
            <Link href="/contact" aria-current={current("/contact")}>Contact</Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
