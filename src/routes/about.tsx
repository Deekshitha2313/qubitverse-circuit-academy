import { createFileRoute, Link } from "@tanstack/react-router";
import { Github, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard, Page, PageHeader, SectionTitle } from "@/components/kit";
import { ABOUT_TEXT, DeliverablesTable } from "@/components/site/Deliverables";
import { CONTACT_EMAIL, GITHUB_URL } from "@/data/site";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About the Project – QubitVerse" },
      { name: "description", content: "The purpose of QubitVerse, its project deliverables and how to reach the team." },
      { property: "og:title", content: "About the Project – QubitVerse" },
      { property: "og:description", content: "Making quantum computing accessible through interactive education, simulation and AI guidance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: About,
});

const PILLARS = [
  { title: "Interactive education", text: "Structured modules with theory, mathematics, live labs and quizzes." },
  { title: "Hands-on circuits", text: "A visual builder that turns diagrams into runnable code." },
  { title: "Real-time simulation", text: "State vectors, probabilities, histograms and Bloch spheres as you work." },
  { title: "AI-powered guidance", text: "Q-BOT explains concepts, reviews code and suggests what to learn next." },
];

function About() {
  return (
    <Page>
      <PageHeader eyebrow="About the project" title="Making quantum computing accessible">
        {ABOUT_TEXT}
      </PageHeader>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {PILLARS.map((p) => (
          <GlassCard key={p.title} hover>
            <h2 className="text-lg font-semibold text-cyan">{p.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{p.text}</p>
          </GlassCard>
        ))}
      </div>

      <section id="deliverables" className="scroll-mt-24 pt-16">
        <SectionTitle eyebrow="Outputs" title="Project Deliverables">
          The expected outputs of this project.
        </SectionTitle>
        <DeliverablesTable />
      </section>

      <section id="contact" className="scroll-mt-24 pt-16">
        <SectionTitle eyebrow="Contact" title="Get in touch" />
        <GlassCard className="flex flex-wrap items-center justify-between gap-5">
          <p className="max-w-xl text-muted-foreground">
            Questions about the platform or the project? Reach the team through the project repository, or ask Q-BOT
            anything about quantum computing.
          </p>
          <div className="flex flex-wrap gap-3">
            {CONTACT_EMAIL && (
              <Button asChild variant="glass">
                <a href={`mailto:${CONTACT_EMAIL}`}>
                  <Mail /> {CONTACT_EMAIL}
                </a>
              </Button>
            )}
            <Button asChild variant="glass">
              <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                <Github /> GitHub
              </a>
            </Button>
            <Button asChild variant="neon">
              <Link to="/tutor">Ask Q-BOT</Link>
            </Button>
          </div>
        </GlassCard>
      </section>
    </Page>
  );
}
