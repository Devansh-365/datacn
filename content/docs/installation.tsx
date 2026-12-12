import { CodeBlock } from "@/components/site/code-block"

export const meta = {
  title: "Installation",
  description:
    "Add datacn components to any shadcn project with one CLI command or a direct URL.",
}

const registriesSnippet = `{
  "registries": {
    "@datacn": "https://ui.getascraper.com/r/{name}.json"
  }
}`

const cliSnippet = `npx shadcn@latest add @datacn/json-viewer`

const urlSnippet = `npx shadcn@latest add https://ui.getascraper.com/r/json-viewer.json`

const updateSnippet = `npx shadcn@latest add @datacn/json-viewer`

export default function InstallationContent() {
  return (
    <div>
      <section className="mt-10">
        <h2 className="mb-3 text-2xl">Prerequisites</h2>
        <p className="text-[15px] text-muted-foreground leading-relaxed">
          You need an existing project with shadcn already initialised. If you do not have one yet,
          run{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            npx shadcn@latest init
          </code>{" "}
          first, then come back here.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">Register the namespace</h2>
        <p className="mb-4 text-[15px] text-muted-foreground leading-relaxed">
          Add the{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            @datacn
          </code>{" "}
          namespace to your{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            components.json
          </code>{" "}
          so the CLI resolves it automatically. You only need to do this once per project.
        </p>
        <CodeBlock code={registriesSnippet} lang="json" />
        <p className="mt-3 text-[13px] text-muted-foreground">
          The{" "}
          <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
            {"{name}"}
          </code>{" "}
          placeholder is replaced by the CLI with the component name at install time.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">Install a component</h2>
        <p className="mb-4 text-[15px] text-muted-foreground leading-relaxed">
          Use the namespace form once the registry is registered:
        </p>
        <CodeBlock code={cliSnippet} lang="bash" />
        <p className="mb-4 mt-6 text-[15px] text-muted-foreground leading-relaxed">
          Or use the direct URL to install without editing{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            components.json
          </code>
          :
        </p>
        <CodeBlock code={urlSnippet} lang="bash" />
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">What gets copied</h2>
        <p className="text-[15px] text-muted-foreground leading-relaxed">
          The CLI writes the component source file to your configured{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            ui
          </code>{" "}
          directory (usually{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            components/ui/
          </code>
          ) and installs any npm dependencies the component declares. It also installs any shadcn
          primitives listed in{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            registryDependencies
          </code>{" "}
          if they are not already present. Nothing else changes in your project.
        </p>
        <ul className="mt-4 space-y-2 text-[14px] text-muted-foreground">
          <li className="flex gap-2">
            <span className="text-success" aria-hidden>
              +
            </span>
            Component source, typed with exported prop interfaces.
          </li>
          <li className="flex gap-2">
            <span className="text-success" aria-hidden>
              +
            </span>
            npm dependencies listed in the registry item.
          </li>
          <li className="flex gap-2">
            <span className="text-success" aria-hidden>
              +
            </span>
            shadcn primitives it depends on (button, input, etc.).
          </li>
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">Updating</h2>
        <p className="mb-4 text-[15px] text-muted-foreground leading-relaxed">
          Because the component lives in your repo as plain source, updating means running the same
          install command again and accepting the diff. Your customisations will be overwritten, so
          keep them in a wrapper component or a fork of the file.
        </p>
        <CodeBlock code={updateSnippet} lang="bash" />
      </section>
    </div>
  )
}
