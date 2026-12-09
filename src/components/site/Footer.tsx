import { Link } from "@tanstack/react-router";
import { Github } from "lucide-react";
import { Logo } from "./Logo";
import { GITHUB_URL } from "@/data/site";

const linkClass = "text-sm text-muted-foreground transition-colors hover:text-cyan";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-border bg-space/60">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm text-muted-foreground">
            An AI-based interactive platform for learning quantum algorithms: lessons, a circuit builder, a
            simulator and the Q-BOT tutor.
          </p>
        </div>
        <nav aria-label="Platform" className="flex flex-col gap-2.5">
          <p className="mb-1 font-display text-sm font-semibold">Platform</p>
          <Link to="/learn" className={linkClass}>Learning Resources</Link>
          <Link to="/simulator" className={linkClass}>Quantum Simulator</Link>
          <Link to="/tutor" className={linkClass}>AI Tutor</Link>
          <Link to="/challenges" className={linkClass}>Challenges</Link>
        </nav>
        <nav aria-label="Project" className="flex flex-col gap-2.5">
          <p className="mb-1 font-display text-sm font-semibold">Project</p>
          <Link to="/about" className={linkClass}>About Us</Link>
          <Link to="/about" hash="deliverables" className={linkClass}>Project Deliverables</Link>
          <Link to="/about" hash="contact" className={linkClass}>Contact</Link>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer" className={`${linkClass} inline-flex items-center gap-2`}>
            <Github className="size-4" /> GitHub
          </a>
        </nav>
      </div>
      <div className="border-t border-border py-5 text-center text-xs text-muted-foreground">
        © 2026 QubitVerse. Built for quantum computing education.
      </div>
    </footer>
  );
}
