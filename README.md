# Useless OS website

[Visit the site](https://useless-os.github.io/) · [Source code](https://github.com/rpgeeganage/useless_os) · [Documentation](https://github.com/rpgeeganage/useless_os/blob/main/docs/INDEX.md)

The site lives in `public/`. The guided preview uses the device's Talk and Files markup, stylesheet, logo and rendering functions with the two public benchmark logs and reference files. The preview runs in a sandboxed frame with no connection to a device or inference service. Auth forms, settings and live API requests are excluded.

Use Node 20+ and the two clean Git checkouts pinned by [the Pages workflow](.github/workflows/pages.yml). Run `node build.mjs /path/to/release /path/to/client` and then `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist`. Visit [localhost](http://127.0.0.1:8080/). A push to `main` deploys only `dist/` via GitHub Pages.

The [skills library](https://useless-os.github.io/skills/) uses the [v0.1.2 release](https://github.com/rpgeeganage/useless_os/tree/v0.1.2) for the console, guide search and device skills. Client skills come from [a reviewed main commit](https://github.com/rpgeeganage/useless_os/tree/894a07baa8c00a4002abe403925ddd33774174ee) that includes the four image guides. The build checks each catalog against the skill directories and escapes the descriptions. When updating either revision, review the workflow links, counts and release labels. The fictional alert is a plain-text review exercise. Keep suspicious files out of the demo.

The homepage Debian notice, OpenClaw guide and agent deployment guide link to the current `main` branch. Those links describe experimental capability work that landed after the published `v0.1.2` release. Other setup, console and device guides remain pinned to `v0.1.2`. The build allows these explicit main-branch links so the page does not imply that they shipped in the release.

Run `npm ci --ignore-scripts` and `npm test` after building. For a new release, review the public source changes before updating the pinned revision in [the Pages workflow](.github/workflows/pages.yml). Check all three demo cases and the version-specific setup instructions. The build indexes the Markdown guide headings and fails if required console sections have moved.

Each built page includes its matching styles and scripts. The preview URL includes the content hash so the site can change without mixing files from different deployments. The build also checks the preview's script and style hashes against its content security policy.

The homepage takes its skill counts from the same catalog. Each starter prompt links to the checkout that supports it. Keep the image prompt on the newer client snapshot while setup, log review and self-evaluation use the release. Copying a prompt never contacts a device or runs a command.

[Why I called it Useless](https://useless-os.github.io/story/) is an edited conversation between the project’s creator and ChatGPT. The page is built from `story/`. Its code and example links intentionally refer to v0.1.2, the version discussed in the story.

Before publishing, CI runs `tests/layout.mjs` against a temporary local server. It checks the logo, both diagram paths and all three console examples across screen sizes. The run keeps screenshots for three days. To reproduce it, serve `dist/` on port 8080 as above and run `CHROME_BIN=/path/to/chrome node tests/layout.mjs`.

The [project license](LICENSE) applies to the site and dog artwork. [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) is bundled under the [SIL Open Font License](public/assets/OFL.txt).

The Apple, Debian, Docker, Linux and Raspberry Pi marks in `public/assets/platforms` come from [Simple Icons 14.15.0](https://github.com/simple-icons/simple-icons/tree/14.15.0/icons). These marks identify the systems described here. They belong to their respective owners. See [Simple Icons’ usage guidance](https://github.com/simple-icons/simple-icons/blob/14.15.0/DISCLAIMER.md).

Before updating the setup selector, compare its unpacked filenames with the public manifests, run the Docker example and review the boot limitations for the new release. The feedback button opens GitHub’s new issue form with a report template and the selected test names. The visitor writes the results and decides whether to submit them.
