# Useless OS website style guide

Use this guide for the [homepage](public/index.html), [skills library](library/index.html) and [project story](story/). Start with [public/style.css](public/style.css) for shared styles and [public/app.js](public/app.js) for homepage behavior. Edit the source, then build and test using the [README](README.md#build-and-check-the-site). The build replaces `dist/`.

## Start with an agent’s job

Keep the headline **Every AI agent deserves its own computer.** The next sentence should make the product concrete. Useless OS represents a Debian computer as an agent. A caller can discover its tools, give it a task and verify the result.

- Give each section one question, a concrete example and one obvious next action. “Can I add a reviewer?” leads to `factory.plan` and a request for a skill file or repository.
- Use everyday verbs. Say what the agent sends, what the device does and what evidence comes back. Reserve the console for inspecting the work and debugging.
- Use **Agent software factory** with **Experimental on main**. Show what an agent can bring. A Python goal needs tests, expected output, explicit generation opt-in and a model. A repository needs approval. Supplied Python and the Node.js, Go and Rust toolchains require explicit runtime permission. Show a fresh job by default. Label workspace reuse with time and use limits. The single correction applies to `factory.solve`. Repository workflows use a device-defined retry budget. Label the scripted model test and pending live runtime checks.
- Lead with the task, inputs and evidence. Keep provider and runtime names out of the headline and introduction. Name supported runtimes together in setup and examples. Explain which steps need a model and which run without one.
- Describe release changes as on-demand workers with an owner-approved health check. A local transfer between device identities cannot establish multi-host reliability. Label dashboard numbers as sample data. Keep private names and metrics payloads out of illustrations.
- Show the operator how to diagnose a job in **Factory**. Keep previews read-only with clearly labeled sample data. Use the actual console rendering code and exclude all live requests, credentials and operator controls.
- Keep the personality in the dog, the drawings and the headings. Write errors, approvals and experimental limits plainly. Place the limit beside the relevant action.
- Write **Useless OS**, **OpenClaw**, **OpenShell**, **Raspberry Pi**, **A2A** and **A2C** consistently. Use monospace for exact files, endpoints, commands and action names. Use descriptive link text such as “Try the factory” or “Check the report”.

## Keep outcomes reproducible

Pair each new factory task with a guide, its skill names and the JSON task index. Keep the guide discoverable from the homepage and directory search by task, skill and API. Test the combined category and search filters. Include a concrete request, what to verify and when to stop. Use `docs/VALIDATION.md` for status and a reviewed evidence file for any numbers in an interactive example. Distinguish a local fixture, a separate device and an independent trial. When a route changes, update the selector, the console preview and the route tests together. Keep release numbers and commit IDs out of public text, scripts, metadata and examples. Use “Latest release” for release links.

## Make the same goal usable by a person and an agent

- Keep the mint **Agent view** switch beside **GitHub** across the public site. Switch back with **Human view**. Preserve the selected guide through the switch. Link the homepage to the [instructions](https://useless-os.github.io/agents/#how-to-use) and **For agents** in the footer to the [handoff page](https://useless-os.github.io/agents/). Keep the [plain instructions](https://useless-os.github.io/agents/start.md) visible from the homepage. Allow a brief to use the current goal, name one task or request a read-only check. Avoid collecting user input on the public site.
- Show the build requirement and pairing path before the picker. Derive task inputs from the catalog. Put the goal placeholder in the brief and let users replace it in chat. Label sample reports and keep example outputs separate from verification of user code.
- Preserve check-only mode, the goal and the chosen example when switching views. Carry only reviewed task and example identifiers. Test both directions, including the copy button on each side.
- Keep the goal, caller, isolation and success criteria together. Ask for an absent goal. Never substitute the first example. Give the next useful step when a caller lacks access.
- Derive HTML, Markdown and task JSON from the same reviewed inputs. Update `src/factory/tasks.json`, the matching skills and `docs/FACTORY_HOWTOS.md` in the product first. Set the readiness scope there. Keep the final **Check** and **Stop** paragraphs precise enough for a caller to decide whether to proceed.
- Generate both copyable handoffs with `briefFor` in `agents/brief.mjs`. Keep task requirements, actions, verification and stop conditions synchronized with the source guides. Access-only requests must end after readiness. Test the exact clipboard text across view switches.
- Generate the demo walkthrough, Agent view and monitoring JSON from `agents/monitoring.mjs`. Label the sample data and keep it separate from device measurements. Give each visible shortcut a working example. Distinguish retained sessions from uncertain cleanup and telemetry delays from failed work. Keep metric downloads, job controls, runtime probes and authenticated links off the public site.
- Define sandbox goals and example inputs once in `agents/sandbox.mjs`. Use an existing device task as the readiness target. Keep skill links and schemas with that task. Match the chosen example across the homepage, the resident and external requests, the handoff and the public catalog. Keep the user’s supplied code as the default when no example was chosen. Preserve access-only mode across task changes.
- Keep the discovery links in the static HTML. Optional browser tools read the page locally. Never send a token, start a job, contact a device or change a filter from those tools. Keep discovery separate from the embedded console.
- Test the [handoff](README.md#exercise-the-handoff) when the task protocol changes. Review both modes with the keyboard, narrow screens and scripts disabled.

## Keep the paper and ink

| Use | Existing style |
| --- | --- |
| Background and type | `--paper` `#fff9ee`, `--ink` `#201a16`, supporting text `--muted` `#5c5147` and rules `--line` `#dacfbf` |
| Emphasis | Orange `#ff843f` behind ink, dark orange `#b8470a` for emphasized words on paper. Keep readable labels on selected states. |
| Terminal examples | Cream text and mint `#9becaf` code on `#251e1b`. Use the sandboxed dark console for the actual preview. |
| Typography | Self-hosted Bricolage via `--display`. Body 17px with 1.6 line height. Use `--mono` for 12px section labels and code. Preserve the heading clamps and tight tracking. |
| Primary action | `.button.primary` with a 2px ink border, 11px corners and a solid 3px by 4px shadow. Follow it with a quiet `.inline` link when needed. |
| Rhythm | `.wrap` keeps content within 1180px or 88% of the viewport. Use whitespace and thin rules between sections. Use a tinted band to mark a change of topic. |

### Compose one illustrated example

Reuse `.feature-pair`. Pair a short `.feature-copy` introduction with one working example. The small orange stroke belongs beside the eyebrow. Let the emphasized phrase wrap naturally. Keep supporting text around 45 characters per line. Use these homepage sections as references.

| Example | Pattern to reuse |
| --- | --- |
| [The idea](https://useless-os.github.io/#idea) | A question, an actual tool name and one sentence of explanation inside a playful window. |
| [OpenClaw](https://useless-os.github.io/#openclaw) | One continuous illustration and selectable steps. Show how to verify the result in the trace. |
| [Software factory](https://useless-os.github.io/#deploy) | Swap the picture and caption when the target changes. Keep the main action and limits visible. |
| [Agent requests](https://useless-os.github.io/#factory-request) | Pair the resident command and A2C body for the same example. Copy exactly what is shown. Mark expected output and link to opt-in settings. |
| [Project repair](https://useless-os.github.io/#workflow) | Show the same inputs on both attempts. Check the displayed totals against the smoke test. Keep incident proposals separate from authorized branch or draft PR publication. |
| [Sandbox runtimes](https://useless-os.github.io/#openshell) | Use a short example run with two selectable outcomes. Emphasize the worker’s own tests separately from failures observed in an input log. Pair color with a text status and a concrete result. |

Draw original SVGs with round joins, round caps and a dark outline. Start with a 480 × 270 viewBox and a 4-unit stroke for a large machine, or a 144 × 132 viewBox and a 3.4-unit stroke for a small object. Use one readable silhouette, a slight tilt, cream highlights, orange or green fills and just enough expression to make the object feel alive. See [board.svg](public/assets/board.svg), [server.svg](public/assets/server.svg) and [bridge.svg](public/assets/bridge.svg). Navigation symbols share [menu.svg](public/assets/menu.svg). Keep accompanying labels visible.

## Keep navigation consistent

Use `navigation.mjs` and `navigation.css` for every page except the embedded console. Keep the nine primary destinations in the same order, with [Sandbox](https://useless-os.github.io/#factory-request) between Factory and Isolation. Use `aria-current` for the current section or page. Never hide destinations at a breakpoint. On phones, use four illustrated links on the first row and five on the second and maintain 44-pixel touch targets. Local links such as Workflows and All skills belong below the page heading. Keep the footer links consistent. Use ordinary links that work without scripts.

Put the first task near the top. Use a concrete example for longer workflows. Show which values came from a local test and link to the corresponding guide and validation record. Verify changes in the narrowest phone view and check keyboard focus with the sticky menu.

## Write a factory how-to

Start with what the resident or paired agent can do through Useless OS. Give it inputs, an authorized path, completion evidence and a stop condition. Keep privileged setup and local trials separate. A console may help diagnose a problem. The task must have an agent path that works without a console.

Add a matching entry to `src/factory/tasks.json` in the main repository. Include client and installed device skills, required inputs, the smallest set of required actions and a short instruction. Mark any step that requires another identity, explicit permission or an external side effect. The same record feeds the offline client, device discovery, public JSON index and copyable task. Do not put secrets, sample credentials or repository placeholders in it.

Keep the instructions in `docs/FACTORY_HOWTOS.md` in the Useless OS repository. The build generates [the directory](https://useless-os.github.io/how-to/), a page per task and search results on the homepage. Add a stable route, matching title, category, drawing and example to `how-to/build.mjs`. Keep examples separate from live status. Label what requires a model, credentials, a device change or an external write.

Use a short task title and one paragraph describing the outcome. Give the reader three descriptive steps. Use one paragraph per line with blank lines between blocks. Follow the existing fenced blocks for terminal commands, resident requests and pipeline settings. End with `> Check` and `> Stop` paragraphs naming actual states or errors. Link to the exact setup or recovery section. Run the command from a clean checkout or mark the external validation as pending.

Keep the field book illustration, paper background, warm accent and high-contrast code samples. Copy exactly what appears in a block. All content, numbered steps and links must work without JavaScript. Keep snippets readable at phone width with no page-level horizontal scrolling. Test the directory and every chapter using the README commands.

## Surface the guides and evidence

Keep **How-tos** in the primary menu at phone and desktop widths. Put the field book directly below the introduction. Show a first job, a project repair and an isolation check as separate links. Link to the full directory and its machine-readable index. Reserve secondary navigation for background and project links.

Group the other shortcuts in related pairs on a shared paper panel. Give each link a small ink drawing, a clear label and a chevron. The whole row should respond to touch and show a visible keyboard focus ring. Keep each target at least 44 pixels tall and check the longest label at 320 pixels wide.

Use [isolation](https://useless-os.github.io/isolation/) to show the boundary a caller requests, the selected backend and its limits. Keep the request identical from readiness to execution. Label illustrative commands as examples. A registered runtime does not prove a guest booted.

Use [validation](https://useless-os.github.io/validation/) for the test scope, environment, UTC date and evidence. Pull status labels, counts and links from the product tables. Show partial trials clearly. Avoid progress percentages across unrelated checks. Keep all routes and results readable with scripts disabled. Follow the [refresh procedure](README.md#refresh-validation-results-and-isolation-guidance) after changes.

## Interaction and accessibility

- Use links for destinations and buttons for changes on the page. Give icon-only controls accessible names. Supply alt text where a picture explains something. Mark redundant decorations `aria-hidden="true"`.
- For a selector, use one `data-picker` wrapper, a labelled group, unique panel IDs and matching `aria-controls`. Exactly one button starts with `aria-pressed="true"`. Set `hidden` on the other panels. Keep related controls under one wrapper and avoid nesting pickers. Test a direct link to each panel.
- Keep the blue focus ring visible and controls about 44px tall or larger. Provide text for every state. Every example must work with a keyboard and a touch screen. Put decorative movement inside `prefers-reduced-motion: no-preference`.
- At 800px the illustrated pairs stack with copy first. At 760px check the wider page layout. At 490px tighten the example window. At 320px check long code labels, all selected states and the sticky header. Fix overflowing children at the source.
- Keep the preview isolated and label sample results. It uses real device renderers with example data. Never send a visitor’s input to a live device.

## Before pushing

1. Check the implementation, policy and caller-specific tool list. A skill describes how to ask. An available action grants a way to act. Verify each separately.
2. Say **Latest release** and use `/releases/latest` or the `:latest` image. Keep release numbers and Git hashes out of every visitor-facing surface including metadata, URLs, generated text, clipboard prompts and feedback templates. Keep source references inside the workflow.
3. Label work that requires the development branch **Experimental on main**. Distinguish native service permissions from a separately configured sandbox. Distinguish a simulated run from a live result. Avoid implying physical Pi validation, arbitrary repository builds or a live gateway test without corresponding evidence.
4. Update related skill paths, guide search aliases and test expectations together. Keep counts generated. Run the [build and checks](README.md#build-and-check-the-site), exercise keyboard focus and compare phone and desktop screenshots in `checks/`. Keep the same visual language on the story and skills pages.
