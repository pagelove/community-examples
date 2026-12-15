# 3 · Close the poll before lunch

Give everyone an hour to choose. When time runs out, the buttons turn off, and the server stops accepting votes. The organizer can see the totals, vote times, and a chart grouped by clock hour.

[Copy the AI prompt](prompt.txt) · [Build and upload Poll 3](../README.md)

## Schedule a lunch order

For a quick trial, use the default one-hour command. To open at 10:30 a.m. on a future date, replace the date, UTC offset and site in this example before running it.

```sh
node polls/build.mjs 3 https://your-site.onpagelove.com 2030-05-15T10:30-04:00
```

This example closes at 11:30 a.m. in the same offset. Use the offset for the chosen date, including daylight saving time. The browser shows times in the viewer’s local time zone.

## Try it

1. Open `/community-polls/timed-results/index.html` in two windows. Open your private results link separately. [Check guest access](../02-private-results/) before sharing.
2. Before opening, check that the buttons are disabled. During the hour, vote in one window. Look for the receipt, then check the organizer’s totals and log.
3. Leave the second window open. At closing, the buttons should disable without refreshing. Reload and check that the count stays the same.

For example, pizza at 10:38 and tacos at 10:52 appear in the 10 a.m. group. Tacos at 11:18 appears in the 11 a.m. group. A late vote at 11:31 should appear in neither the log nor the chart.

**Make it yours.** Try a different start time. Compare [the voting rules](../shared/server.mjs) with [the organizer view](../shared/admin.js). Which one decides whether a late vote counts?

[Back to all examples](../../README.md)
