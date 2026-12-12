export const meta = {
  title: "License",
  description: "datacn is MIT licensed. Use it in personal, commercial, or open source projects.",
}

export default function LicenseContent() {
  return (
    <div>
      <section className="mt-10">
        <h2 className="mb-3 text-2xl">MIT License</h2>
        <p className="text-[15px] text-muted-foreground leading-relaxed">
          datacn is released under the MIT License. You are free to use, copy, modify, merge,
          publish, distribute, sublicense, and sell copies of the software. The only condition is
          that you include the original copyright notice and license text in any substantial portion
          you distribute.
        </p>
        <p className="mt-3 text-[15px] text-muted-foreground leading-relaxed">
          Because you install components as source code into your own project, the MIT license
          applies to that source when you distribute your project. There is no runtime dependency on
          datacn servers, no license key, and no usage restriction.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">What this means in practice</h2>
        <ul className="space-y-2.5 text-[14px] text-muted-foreground">
          <li className="flex gap-2">
            <span className="text-success" aria-hidden>
              +
            </span>
            Use in personal, commercial, or open source projects.
          </li>
          <li className="flex gap-2">
            <span className="text-success" aria-hidden>
              +
            </span>
            Modify the component source after installing it.
          </li>
          <li className="flex gap-2">
            <span className="text-success" aria-hidden>
              +
            </span>
            Distribute modified versions as part of your own product.
          </li>
          <li className="flex gap-2">
            <span className="text-success" aria-hidden>
              +
            </span>
            No attribution required in your UI (only in the LICENSE file of a distributed copy).
          </li>
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">Full text</h2>
        <p className="text-[15px] text-muted-foreground leading-relaxed">
          The complete license text is in{" "}
          <a
            href="https://github.com/Devansh-365/datacn/blob/main/LICENSE"
            className="text-brand-text hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            LICENSE
          </a>{" "}
          at the root of the repository.
        </p>
        <div className="mt-4 rounded-xl border bg-card p-5 text-[13px] leading-relaxed text-muted-foreground font-mono whitespace-pre-wrap">
          {`MIT License

Copyright (c) 2026 Devansh Tiwari

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-2xl">Dependencies</h2>
        <p className="text-[15px] text-muted-foreground leading-relaxed">
          Components may declare npm dependencies (such as{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            @tanstack/react-virtual
          </code>{" "}
          or{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            diff
          </code>
          ). Each of those has its own license, listed in your{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            node_modules
          </code>
          . Run{" "}
          <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[12.5px]">
            pnpm licenses list
          </code>{" "}
          to get a full report.
        </p>
      </section>
    </div>
  )
}
