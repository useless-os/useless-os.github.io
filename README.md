# Useless OS website

[Visit the site](https://useless-os.github.io/) · [Source code](https://github.com/rpgeeganage/useless_os) · [Documentation](https://github.com/rpgeeganage/useless_os/blob/main/docs/INDEX.md)

The site lives in `public/`. The guided preview uses the device's Talk, Factory and Files views with public benchmark logs and scripted job summaries. The factory sample includes active work, job and export issues, delivery alerts, an accepted change, stage history and comparisons across two simulated runtimes. Keep the metric download only in the live console. The how-to directory searches titles, tasks, skills and actions from the device task index. Use the same checked sources as the agent clients. The application, planning, storage and transfer guides follow `docs/FACTORY_APPLICATIONS.md`. Check database choices and the isolated restore drill against `scripts/database_smoke.py` and `scripts/service_smoke.py`. Keep private profiles off the website. A failed test and a completed job with queued telemetry illustrate the difference between execution and export delivery. Keep the three working tabs. Runtime probes, credentials and operator controls stay on the device. The preview runs in a sandboxed frame with no connection to a device or inference service. Auth forms, settings and live API requests are excluded.

Read the [website style guide](STYLE_GUIDE.md) before changing copy, illustration, navigation or interaction. It also covers which product claims to verify.

## Build and check the site

Use Node 20 or newer and clean checkouts matching the two internal source references in the [Pages workflow](.github/workflows/pages.yml). The first is the [latest release](https://github.com/rpgeeganage/useless_os/releases/latest). The second is a reviewed snapshot of [main](https://github.com/rpgeeganage/useless_os/tree/main).

```sh
npm ci --ignore-scripts --no-audit
node build.mjs /path/to/release /path/to/main
node --check dist/app.js
node --check dist/console/demo.js
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [localhost](http://127.0.0.1:8080/) or run `CHROME_BIN=/path/to/chrome node tests/layout.mjs` in another terminal. This checks the interactive illustrations and both factory outcomes, the resident and paired agent examples, all console examples, the two action paths, starter prompts, skills and the story at desktop and phone widths. Review the screenshots in `checks/`. CI keeps them for three days. A push to `main` publishes only `dist/` after the checks pass.

## Walk through Factory

Open the [demo](https://useless-os.github.io/#demo) and select **Factory**. The four shortcuts filter the local sample. Compare a failed tests-only project under **Job issues** with a verified Node.js result under **Export issues**. **Program activity** explains cost per accepted change. Follow the stage to see its job. **Factory health** compares sample counts, means and p95 values. A retained session is open for another use. The sample data cannot establish live performance or isolation.

The [Agent view](https://useless-os.github.io/agents/?from=demo#monitoring) and [monitoring JSON](https://useless-os.github.io/agents/monitoring.json) share the walkthrough. Use the named caller on a trusted device for its actual history. A paired agent can run `python3 -B examples/factory/submit.py --runtime-history` from a reviewed product checkout. The device operator can see up to 64 recent jobs across callers. An agent can see up to 32 of its own. Resource samples count measured disposable sandboxes. Missing counters and unpriced changes are unknown.

## Give an agent a goal

Give a tool-capable agent the [homepage](https://useless-os.github.io/) and a clear requirement, such as “Use Useless OS to test my approved project and report failures.” A link or placeholder alone gives no goal or authority. Keep code, device details and credentials with the caller.

The latest release predates the experimental factory. Use a reviewed main build. Select **No, help me pair** for [setup](https://useless-os.github.io/agents/#before-you-start), pairing and owner approval. Copy the pairing brief into the agent conversation. A resident agent can use its authorized session.

1. Select [Agent view](https://useless-os.github.io/agents/#how-to-use) beside GitHub. A how-to opens with its task already selected. **Human view** takes you back. Select [Sandbox](https://useless-os.github.io/#factory-request) for resident and external code examples.
2. Select **Yes, show tasks** if already paired, then choose a task. Try [Check access only](https://useless-os.github.io/agents/?task=first-run&mode=check#brief) to identify missing permissions without starting a job. Choose **Complete the task** for authorized work on a paired device.
3. Select **Copy brief** and paste it into your agent’s conversation. Replace the bracketed goal there and supply any missing required inputs. Ask for verified results and cleanup or a clear description of what blocked the work.

- Start with the [instructions](https://useless-os.github.io/agents/start.md), mirrored from `docs/AGENT_HANDOFF.md`. Every public page links to the [directory](https://useless-os.github.io/agents/index.json) via `rel=describedby`. The [Markdown list](https://useless-os.github.io/llms.txt) follows the [llms.txt proposal](https://llmstxt.org/). All three work without JavaScript.
- Resolve a goal through `how-to/tasks.json` or `skills/index.json`. Each guide links to its own `task.json` and `index.md`. Read the inputs, caller actions, readiness options, verification and stop conditions. The [task schema](https://useless-os.github.io/agents/task.schema.json) describes the record. `docs/index.json`, `validation/checks.json` and `SKILL.md` cover further reading, recorded trials and setup.
- Pick a [sandbox task](https://useless-os.github.io/agents/#sandbox) or open the [code example](https://useless-os.github.io/#factory-request). The [sandbox catalog](https://useless-os.github.io/agents/sandbox.json) maps six goals to the existing `sandbox`, `build` and `observability` tasks. Follow each `task_url` for its skills and readiness schema. The [sandbox guide](https://useless-os.github.io/agents/sandbox.md) comes from `docs/SANDBOX_JOBS.md`. A selected example is public. Keep actual job names, code, source details and device URLs out of the page address.
- The caller checks its own device over A2C. A resident agent can use `factory.discover` and `skill.read`. Never use this website as the API origin. The console here is a simulation. Optional [WebMCP](https://developer.chrome.com/docs/ai/webmcp/imperative-api) tools only search or read public page content in supporting browsers. Keep static links usable independently of the [evolving browser API](https://webmachinelearning.github.io/webmcp/).

### Exercise the handoff

After building the site, use a reviewed Useless OS checkout built with `cargo build --locked` and an existing local Docker Python image. Pass the image ID from `docker image inspect`. The scripted test starts a disposable loopback device, creates two temporary callers, checks capacity and refusal of an unavailable isolation mode, runs two fixed offline programs, reconnects and compares verified cleanup with the metrics. It never submits downloaded code or connects to your device.

```sh
python3 -B tests/agent_handoff.py --checkout /path/to/main --image "$LOCAL_PYTHON_IMAGE_ID"
```

With the preloaded toolchain image, also verify the Node.js, Go and Rust examples against the paired device. The test compares all four public requests to fixed local inputs before executing only the reviewed fixtures.

```sh
python3 -B tests/agent_handoff.py --checkout /path/to/main --image "$LOCAL_TOOLCHAIN_IMAGE_ID" --toolchains
```

Add `--public` to read the published homepage and guides instead of `dist/`. This checks the client protocol and specific tasks. Independent agents still need [three separate trials](https://github.com/rpgeeganage/useless_os/blob/main/docs/validation/independent-onboarding.md) with clean clients and normal approval.

For the sandbox and project guides, check [sandbox jobs](https://github.com/rpgeeganage/useless_os/blob/main/docs/SANDBOX_JOBS.md) and `scripts/sandbox_smoke.py` in the reviewed product checkout. Keep language, session, test-only and isolation selection options in `agents/catalog.mjs` aligned with `factory.onboard`. Verify a strict isolation request cannot be combined with alternatives.

## Publish a how-to

The [factory how-tos](https://useless-os.github.io/how-to/) are generated from `docs/FACTORY_HOWTOS.md` in the reviewed main checkout. Use [the writing guide](STYLE_GUIDE.md#write-a-factory-how-to). The [agent task index](https://useless-os.github.io/how-to/tasks.json) and every handoff use `src/factory/tasks.json` from that same checkout. The build checks client and device skill names, both action policies, titles, destinations, task examples, action names and public version labels. The browser test visits each route, checks the drawings and records the directory, repair introduction and first step.

## Refresh the local factory example

The site shares `navigation.mjs`, `navigation.css` and `navigation.js`. Add page-specific links within the content. The static story uses the same header and footer without JavaScript. Tests check the primary links, footer and local destinations for every guide. The service example in `#continuity` follows `scripts/service_smoke.py` and the recorded results in `docs/validation/continuity.json`. Check the read-only delivery panel against the device console when its fields change.

The homepage reads the controller benchmark in `docs/validation/controller.json` from the reviewed product checkout. The build checks the recorded outcomes before publishing the example. Keep the placement, delivery and rollback claims limited to the environment in that report. When the benchmark changes, review the four panels under `#delivery`, their guide links and the matching assertions in `build.mjs`. Check the read-only Factory health sample against the actual console fields.

## Refresh validation results and isolation guidance

Edit [the validation tracker](https://github.com/rpgeeganage/useless_os/blob/main/docs/VALIDATION.md) or [the isolation guide](https://github.com/rpgeeganage/useless_os/blob/main/docs/ISOLATION.md) in the product repository first. Review the evidence and push the product change. Keep the five tracker columns and link only public, sanitized reports. Each release of the site builds the [validation page](https://useless-os.github.io/validation/), [checks for agents](https://useless-os.github.io/validation/checks.json) and [runtime selector](https://useless-os.github.io/isolation/) from the reviewed main checkout.

Update the second source reference in the Pages workflow with the reviewed product checkout. The helper below only edits the local workflow. It checks the current branch and the remote tracking reference, so fetch product main first. Review the diff and run the [site checks](#build-and-check-the-site) before pushing the website. No results are submitted from a visitor’s browser.

```sh
node pin-main.mjs /path/to/main
git diff -- .github/workflows/pages.yml
```

## Keep the public pages current

- The release supplies the reference logs and answers and a baseline for the device skill catalog. The build compares the logs and answers with their linked files on main and labels new and revised skills. Check the published filenames, image architectures, storage instructions and boot limitations when refreshing this input.
- The main checkout supplies the console renderers, guide headings, setup prompts’ source links and both skill catalogs. Review changes before updating the workflow reference. The [skills library](https://useless-os.github.io/skills/) and homepage share their counts. The build checks the skill routing table and linked guide headings.
- Use “Latest release” with `/releases/latest` and the `:latest` Core image. Keep release identifiers and Git revisions out of public text, links, metadata, prompts and feedback templates. Identify experimental work on main. The [status guide](https://github.com/rpgeeganage/useless_os/blob/main/docs/CURRENT_STATUS.md) records the difference.
- The agent software factory examples are checked against both device policies, the tool list, the guides and the smoke test. Keep the resident and A2C examples equivalent. The Python goal example requires a model and permits one correction. The repository example uses the refund fixture from `examples/factory/factory.yaml` and scripted agents from `scripts/workflow_smoke.py`. Check both attempts, the capacity example and the signed evidence in the read-only preview. The copy buttons only prepare a request.
- The OpenClaw example is a walkthrough. A live Gateway run needs separate evidence. Keep the Docker and OpenShell example aligned with `scripts/factory_smoke.py` in the product repository. It shows a passing worker handling a failing log and a separate case where the worker’s own tests block installation. Both are illustrative, with no connection to a gateway. Long-running services still require a local handoff. Check the A2C filter and device policy before changing these claims.
- Each page bundles its matching styles and scripts. The preview uses a content-derived cache key. Its security policy permits only the bundled script and style blocks and denies network connections. Copying a prompt runs nothing. The feedback button opens an editable issue template and leaves submission to the visitor.
- [Why I called it Useless](https://useless-os.github.io/story/) is an edited conversation between the project’s creator and ChatGPT. Keep its account of the test historical and its guide links current.

## Credits

The [project license](LICENSE) applies to the site and dog artwork. [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) is bundled under the [SIL Open Font License](public/assets/OFL.txt).

The Apple, Debian, Docker, Linux and Raspberry Pi marks in `public/assets/platforms` come from [Simple Icons 14.15.0](https://github.com/simple-icons/simple-icons/tree/14.15.0/icons). These marks identify the systems described here. They belong to their respective owners. See [Simple Icons’ usage guidance](https://github.com/simple-icons/simple-icons/blob/14.15.0/DISCLAIMER.md).

## Private verification in both views

Open `/#verification` for the scripted refund example. The [agent brief](https://useless-os.github.io/agents/?goal=check-fix&mode=check#brief) carries the same goal. The read-only choice must stop after readiness. The website never submits a check.

Edit `agents/verification.mjs` to update both panels, the picker option, the public JSON and the Markdown handoff. Use the `private-check` task for verification, with the `software-factory` client skill and `build-worker` device skill. Submit only the approved ID, version and isolation. An optional headroom check belongs to readiness. Use the original reference on reconnect. Keep compatibility for `goal=check-fix` and `mode=check`. Run the site and layout checks before publishing.

## Workflow guides

The [private check](https://useless-os.github.io/how-to/private-check/) and the workflow guides share the product task catalog and how-to chapters. The website adapts compact chapters into three steps in `how-to/native.mjs`. The build compares read and write operations with the product dispatcher. Replace sample operation names, references, revisions and digests privately before using an example. A check-only brief stops at readiness.

Try [a private PR plan](https://useless-os.github.io/agents/?task=pr-check&mode=check#brief), [a recovery rehearsal](https://useless-os.github.io/how-to/recovery-rehearsal/) or [a read-only plan comparison](https://useless-os.github.io/how-to/infra-review/). Reporting uses a recording transport. Rehearsals and synthetic studies provide no live deployment or field evidence.
