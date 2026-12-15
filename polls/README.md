# Build a lunch poll

You need a fresh Pagelove site and Node.js 22 or newer. There are no packages to install. The commands below only create files on your computer. Pagelove runs the voting rules and stores the votes. Opening the HTML directly or using GitHub Pages won’t run those features.

## 1. Choose a poll

Open a terminal in the repository root. Replace `https://your-site.onpagelove.com` with your site's HTTPS address, with no trailing slash. Run **one** command.

| Example | Command |
| --- | --- |
| [Live results](01-live-results/) | `node polls/build.mjs 1 https://your-site.onpagelove.com` |
| [Private results](02-private-results/) | `node polls/build.mjs 2 https://your-site.onpagelove.com` |
| [One-hour poll](03-timed-results/) | `node polls/build.mjs 3 https://your-site.onpagelove.com` |

Poll 3 starts at build time by default. To schedule lunch in advance, [choose a date and time zone](03-timed-results/). Each command creates its own folder under `build/`. The builder stops if that folder already exists. Move the previous folder somewhere safe before rebuilding. A new build creates a new private link.

### Already have a poll on this site?

Use an unused top-level folder for a separate copy. For example, run `node polls/build.mjs 1 https://your-site.onpagelove.com --folder=friday-lunch`. Put this option last, after any start time. The public voting path becomes `/friday-lunch/live/index.html`. Use that folder in place of `community-polls` throughout these instructions. The local output folder still needs to be empty of previous builds.

## 2. Put the files on your site

1. Find your example in `build/`. For Poll 2 or 3, save **KEEP-PRIVATE.txt** somewhere private. It holds the only copy of your new results link. Anyone with the link can read the results.
2. Connect to the site using the WebDAV authoring details from your Pagelove account. Use a new site or an unused poll path. Never replace an existing ballot file with an empty starter.
3. Inside `site/`, recreate the `community-polls/` folder and its example subfolder at your site root. Keep the names exactly as generated. Upload `policy.html` first, then the remaining files and folders, including `_private/` where present. **Only upload the contents of site/.** Keep the results link file off the site.
4. Wait for the rules to take effect. Open the voting URL printed by the builder. For a private poll, check the [privacy steps](02-private-results/) before inviting anyone. Only share the voting URL.

## 3. Check your work

Use two browser windows. Follow the checks for [Poll 1](01-live-results/), [Poll 2](02-private-results/), or [Poll 3](03-timed-results/). A fresh site may briefly return a page instead of a vote receipt. Polls 2 and 3 retry that response once with the same vote ID. Wait for confirmation. If you see a retry message, select the same choice again. If buttons stay disabled, check the time window, uploaded files, exact site address, and folder names. If private data is visible to guests, stop sharing the site and check your policy.

These examples are for casual choices. A visitor can come back and vote again. Avoid sensitive decisions, confidential answers, or elections.

## How it fits together

- [Poll 1](01-live-results/) uses a shared HTML list. The builder fills in the site address in its policy.
- [Poll 2](02-private-results/variant.json) and [Poll 3](03-timed-results/variant.json) use small settings files and the [same guest, results, and server code](shared/). The [builder](build.mjs) creates the pages and rules for each variant.
- [Local tests](test.mjs) run with `node --test polls/test.mjs`. They use simulated storage. Verify the deployed pages on your own site too.
- Give your AI tool the downloaded repository along with the prompt. If it cannot upload or test a site, use the steps above yourself. The video examples use sample times. Your local clock and the votes you receive determine the real chart.

When updating a test copy, build into an unused folder and upload the client scripts and matching policy together. Older scripts and new policies use different request formats. If you used a previous private poll, generate a fresh results link for the new copy and retire the old one. Do not share real or sensitive data in these demos.

For help, ask in **#support** on Pagelove Discord. Never post a private link or a screenshot of its address bar.
