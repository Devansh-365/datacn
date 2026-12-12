export const meta = {
  title: "Accessibility",
  description:
    "Keyboard support, ARIA patterns, color-independent signals, and reduced motion across all datacn components.",
}

export default function AccessibilityContent() {
  return (
    <div>
      <section className="mt-10">
        <h2 className="mb-3 text-2xl">Commitments</h2>
        <p className="text-[15px] text-muted-foreground leading-relaxed">
          Every datacn component ships with keyboard support, correct ARIA markup, and
          color-independent status signals. These are built into the component source you receive
          when you install.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">Keyboard support</h2>
        <p className="mb-4 text-[15px] text-muted-foreground leading-relaxed">
          Interactive components are fully navigable by keyboard. Each component page documents the
          exact key bindings in a Keyboard section. Common patterns:
        </p>
        <div className="overflow-hidden rounded-xl border">
          <div className="border-b bg-card px-4 py-2.5 text-[12px] text-muted-foreground">
            Component keyboard patterns
          </div>
          <table className="w-full text-left text-[13px]">
            <thead className="bg-card text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  Component
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  Navigation pattern
                </th>
              </tr>
            </thead>
            <tbody>
              {[
                ["JSON Viewer", "Arrow keys move focus through the tree; Enter toggles nodes"],
                ["Dataset Table", "Tab moves between controls; click or Enter activates sort"],
                ["Dataset Diff", "j / k or arrow keys jump between diff hunks"],
                ["Cron Builder", "Tab moves between fields; dropdowns open with Enter or Space"],
                ["Timeline", "Tab moves between event nodes; each is announced by screen reader"],
                ["Input Schema Form", "Standard form keyboard behaviour with labeled fields"],
              ].map(([comp, pattern]) => (
                <tr key={comp} className="border-t align-top">
                  <td className="px-4 py-3 font-medium">{comp}</td>
                  <td className="px-4 py-3 text-muted-foreground">{pattern}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">ARIA patterns</h2>
        <p className="mb-3 text-[15px] text-muted-foreground leading-relaxed">
          Components use the appropriate WAI-ARIA roles for their semantics:
        </p>
        <ul className="space-y-2.5 text-[14px] text-muted-foreground">
          <li className="flex gap-2">
            <span aria-hidden className="text-brand-text">
              tree
            </span>
            JSON Viewer uses{" "}
            <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
              role=&quot;tree&quot;
            </code>{" "}
            with{" "}
            <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
              role=&quot;treeitem&quot;
            </code>
            ,{" "}
            <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
              aria-expanded
            </code>
            , and{" "}
            <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
              aria-level
            </code>{" "}
            on each node.
          </li>
          <li className="flex gap-2">
            <span aria-hidden className="text-brand-text">
              table
            </span>
            Dataset Table uses native{" "}
            <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
              &lt;table&gt;
            </code>{" "}
            with{" "}
            <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
              scope=&quot;col&quot;
            </code>{" "}
            on headers and{" "}
            <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
              aria-sort
            </code>{" "}
            on sortable columns.
          </li>
          <li className="flex gap-2">
            <span aria-hidden className="text-brand-text">
              list
            </span>
            Timeline uses{" "}
            <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
              &lt;ol&gt;
            </code>{" "}
            with{" "}
            <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
              &lt;time&gt;
            </code>{" "}
            elements carrying ISO{" "}
            <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
              datetime
            </code>{" "}
            attributes.
          </li>
          <li className="flex gap-2">
            <span aria-hidden className="text-brand-text">
              form
            </span>
            Input Schema Form labels every field with{" "}
            <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
              aria-required
            </code>{" "}
            and links errors via{" "}
            <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
              aria-describedby
            </code>
            .
          </li>
          <li className="flex gap-2">
            <span aria-hidden className="text-brand-text">
              live
            </span>
            Dynamic summaries (search result count, cron translation) use{" "}
            <code className="rounded-md bg-surface-raised px-1 py-0.5 font-mono text-[12px]">
              aria-live
            </code>{" "}
            regions so screen readers announce changes without a focus move.
          </li>
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">Color is never the only signal</h2>
        <p className="text-[15px] text-muted-foreground leading-relaxed">
          Status colors (success green, error red, warning yellow) are always paired with a text
          label, an icon, or a shape. The JSON Viewer uses both color and literal type syntax (
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            &quot;string&quot;
          </code>
          ,{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            42
          </code>
          ,{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            true
          </code>
          ). Dataset Diff uses color plus + and icons in the gutter. Timeline status dots carry a
          screen-reader-only text label beside the visual indicator.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">Reduced motion</h2>
        <p className="text-[15px] text-muted-foreground leading-relaxed">
          All animations respect{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            prefers-reduced-motion
          </code>
          . The global stylesheet sets animation and transition durations to{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            0.01ms
          </code>{" "}
          when the user has requested reduced motion. The Timeline running pulse and any loading
          spinners stop immediately.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">Reporting issues</h2>
        <p className="text-[15px] text-muted-foreground leading-relaxed">
          If you find an accessibility gap in any component, open an issue on{" "}
          <a
            href="https://github.com/Devansh-365/datacn/issues"
            className="text-brand-text hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>{" "}
          with the component name, the browser and assistive technology you are using, and what you
          expected to happen. Accessibility bugs are treated the same as functional bugs.
        </p>
      </section>
    </div>
  )
}
