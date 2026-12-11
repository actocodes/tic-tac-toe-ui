import {
  Badge,
  Button,
  Card,
  CardContent,
  CardTitle,
  Icon,
  Text,
} from "@actocodes/next-components";
import check from "@iconify-icons/lucide/check";
import circleCheck from "@iconify-icons/lucide/circle-check";
import Image from "next/image";
import { ExampleApiPanel } from "@/features/example/components/example-api-panel";
import { ThemeSwitcher } from "@/shared/components/theme-switcher";

/** Composes the example feature's landing page. */
export function ExampleHome() {
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-5 py-5 font-sans text-text-primary sm:px-8 sm:py-7">
      <header className="flex flex-wrap items-center justify-between gap-y-3">
        <a className="flex items-center gap-3 no-underline" href="/" aria-label="Actocodes template home">
          <Image
            src="/brand/light-mode-horizontal.png"
            alt=""
            width={1774}
            height={887}
            className="brand-logo brand-logo-light h-10 w-36 object-contain sm:h-12 sm:w-44"
          />
          <Image
            src="/brand/dark-mode-horizontal.png"
            alt=""
            width={1942}
            height={809}
            className="brand-logo brand-logo-dark h-10 w-36 object-contain sm:h-12 sm:w-44"
          />
        </a>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <nav className="flex items-center gap-4 sm:gap-7" aria-label="Page navigation">
            <a className="transition-colors hover:text-text-primary" href="#blueprint">
              <Text as="span" variant="body-sm" tone="secondary">Blueprint</Text>
            </a>
            <a className="transition-colors hover:text-text-primary" href="#workflow">
              <Text as="span" variant="body-sm" tone="secondary">Workflow</Text>
            </a>
          </nav>
          <ThemeSwitcher />
        </div>
      </header>

      <section className="grid items-center gap-8 py-14 sm:gap-12 sm:py-16 lg:min-h-[510px] lg:grid-cols-[1fr_.95fr] lg:gap-12" aria-labelledby="page-title">
        <div>
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-brand-primary" />
            <Text as="span" variant="label" tone="muted">STATIC FRONTEND · NEXT.JS / REACT</Text>
          </div>
          <Text as="h1" variant="display" id="page-title" className="mt-6">tic-tac-toe-ui</Text>
          <Text as="h2" variant="h2" tone="primary" className="mt-3 max-w-xl">Make the first impression feel finished.</Text>
          <Text variant="body" tone="secondary" className="mt-4 max-w-xl">
            A polished starting point for your next web experience.
            <strong className="text-text-primary"> actocodes-template</strong> brings
            Next.js, React, and a static-first production path together, so you
            can spend less time on setup and more time on the idea.
          </Text>
          <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
            <Button asChild size="lg" className="rounded-full">
              <a href="#blueprint">See what is included <span aria-hidden="true">↓</span></a>
            </Button>
            <Badge variant="success" className="gap-2">
              <Icon icon={check} size={14} />
              STATIC EXPORT READY
            </Badge>
          </div>
        </div>

        <div className="relative grid min-h-[320px] place-items-center sm:min-h-[390px]" aria-label="Preview of the generated page" role="img">
          <div className="absolute size-[min(310px,80vw)] rounded-full bg-brand-primary/10" />
          <div className="absolute h-[250px] w-[min(400px,95vw)] rotate-[-24deg] rounded-full border border-brand-primary/20" />
          <div className="absolute size-[min(350px,90vw)] rounded-full border border-brand-primary/20" />
          <Card className="relative z-10 w-full max-w-[410px] rotate-2 overflow-hidden rounded-xl bg-surface-overlay shadow-lg">
            <div className="flex h-11 items-center justify-between border-b border-border-subtle px-4">
              <span className="flex gap-1.5" aria-hidden="true"><i className="size-2 rounded-full bg-text-muted/40" /><i className="size-2 rounded-full bg-text-muted/40" /><i className="size-2 rounded-full bg-text-muted/40" /></span>
              <Text as="span" variant="caption" tone="muted" className="font-mono">localhost:8000</Text>
              <Text as="span" variant="body-sm" tone="muted" aria-hidden="true">↗</Text>
            </div>
            <div className="min-h-[285px] bg-gradient-to-br from-surface-bg via-surface-elevated to-brand-primary/10 px-8 py-7">
              <Text as="div" variant="label" tone="secondary">
                <Text as="span" variant="body-sm" className="mr-2 inline-grid size-6 place-items-center rounded-md bg-brand-primary text-brand-foreground">a</Text>
                YOUR NEXT RELEASE
              </Text>
              <Text as="div" variant="display" className="mt-10">
                Ideas deserve<br /><em className="not-italic text-brand-primary">a great launch.</em>
              </Text>
              <div className="mt-6 h-1 w-11 rounded-full bg-brand-primary" />
              <Text as="div" variant="label" tone="muted" className="mt-7 flex justify-between">
                <span>DESIGNED TO SHIP</span><span>01 — 04</span>
              </Text>
            </div>
          </Card>
          <Card className="absolute bottom-3 right-0 z-20 flex -rotate-2 items-center gap-3 rounded-lg bg-surface-overlay p-3 shadow-md sm:bottom-9">
            <span className="grid size-8 place-items-center rounded-md bg-brand-primary/10 text-brand-primary">
              <Icon icon={circleCheck} size={16} />
            </span>
            <span><Text as="b" variant="label" className="block">Static by design</Text><Text as="small" variant="caption" tone="secondary" className="mt-0.5 block">No server runtime required</Text></span>
          </Card>
        </div>
      </section>

      <ExampleApiPanel />

      <section className="pt-5" id="blueprint" aria-labelledby="blueprint-title">
        <div className="mb-5 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <Text as="span" variant="label" tone="muted">The starter blueprint</Text>
            <Text as="h2" variant="h2" id="blueprint-title" className="mt-2">A sharp starting line.</Text>
          </div>
          <Text variant="body" tone="secondary" className="m-0 max-w-sm">One command to generate a production-ready frontend foundation to make your own.</Text>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="min-h-[166px] bg-surface-elevated">
            <CardContent className="p-5">
              <Text as="span" variant="caption" tone="muted" className="font-mono">01 / FRAMEWORK</Text>
              <CardTitle className="mt-6">React, with a route ready Nextjs</CardTitle>
              <Text variant="body" tone="secondary" className="mt-2">Next.js App Router sets the stage for accessible, component-driven UI.</Text>
            </CardContent>
          </Card>
          <Card className="min-h-[166px] bg-surface-elevated">
            <CardContent className="p-5">
              <Text as="span" variant="caption" tone="muted" className="font-mono">02 / DELIVERY</Text>
              <CardTitle className="mt-6">Static, from the start</CardTitle>
              <Text variant="body" tone="secondary" className="mt-2">Export plain files and host them anywhere. No application server needed.</Text>
            </CardContent>
          </Card>
          <Card className="min-h-[166px] bg-surface-elevated">
            <CardContent className="p-5">
              <Text as="span" variant="caption" tone="muted" className="font-mono">03 / PLATFORM</Text>
              <CardTitle className="mt-6">Ready for your workflow</CardTitle>
              <Text variant="body" tone="secondary" className="mt-2">Type checks, smoke tests, Docker Compose, and browser telemetry hooks are wired in.</Text>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mt-8 flex flex-col items-start gap-4 border-y border-border-subtle py-5 sm:flex-row sm:items-center sm:gap-6" id="workflow" aria-label="How the template works">
        <Text as="span" variant="label" tone="muted" className="mr-auto">FROM GENERATOR TO GREAT IDEA</Text>
        <Text as="div" variant="label" tone="secondary"><span className="mr-2 font-mono text-text-muted">01</span>Choose Next.js <span className="ml-3 text-brand-primary" aria-hidden="true">→</span></Text>
        <Text as="div" variant="label" tone="secondary"><span className="mr-2 font-mono text-text-muted">02</span>Shape the experience <span className="ml-3 text-brand-primary" aria-hidden="true">→</span></Text>
        <Text as="div" variant="label" tone="secondary"><span className="mr-2 font-mono text-text-muted">03</span>Ship static assets <Icon icon={check} size={14} className="ml-1 inline text-status-success" /></Text>
      </section>

      <footer className="flex flex-col gap-2 pt-6 sm:flex-row sm:justify-between">
        <Text as="span" variant="caption" tone="secondary"><b className="text-text-primary">tic-tac-toe-ui</b> · Next.js + React</Text>
        <Text as="span" variant="caption" tone="secondary">Generated with actocodes-template</Text>
      </footer>
    </main>
  );
}
