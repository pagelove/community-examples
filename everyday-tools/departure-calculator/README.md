# What time do I need to leave?

You have a 9 AM appointment. The drive takes 25 minutes. Leave at 8:35 and you’ll be in the parking lot at nine. How much earlier should you leave to be inside five minutes before your appointment?

## Try it on your computer

1. Download the repository with **Code → Download ZIP** and unzip it.
2. Open `everyday-tools/departure-calculator/before/index.html` in your browser. Change the appointment time and watch both clocks update.
3. Open `after/index.html`. Give yourself ten minutes to park and walk in, plus five minutes to arrive early. Try changing each one separately.

Each folder works on its own. Keep the files and subfolders together. You can use either version offline with JavaScript enabled. The calculator uses your estimates and runs in your browser. It doesn’t save your entries, check traffic or adjust for time zone or daylight saving changes.

## Try it on Pagelove

1. Follow [Pagelove setup](https://docs.pagelove.com/onboarding/) to connect your AI tool to a test site. Keep your credentials private. Treat the page as public.
2. Choose an unused folder on the site. Ask your connected AI tool to copy the **contents** of either `before/` or `after/` into it, preserving `styles/` and `assets/fonts/`. Ask it to check for existing files first and give you the link to `index.html`. Use separate folders to keep both versions available.
3. Open the link on your phone and check the times below. If the page looks unstyled, check that the styles and fonts uploaded alongside the page.

To build it yourself instead, start in an empty folder and [send the three prompts](PROMPTS.md) one at a time. The last prompt revises the first page at the same link.

## Check the times

Allow 30 minutes to get ready and 25 minutes to drive. All times in this table are AM.

| Version | Appointment | Park and walk | Arrive early | Start getting ready | Leave |
| --- | --- | --- | --- | --- | --- |
| [Before](before/) | 9:00 | — | — | 8:05 | 8:35 |
| [After](after/) | 9:00 | 10 min | 5 min | 7:50 | 8:20 |
| After | 10:00 | 10 min | 5 min | 8:50 | 9:20 |

Leaving at 8:20 gets you to the parking lot at 8:45 and through the door at 8:55.

- Set both extra times to zero. The two versions should agree.
- Clear the driving time. The answers should disappear until you enter a whole number from 0 to 1,440.
- Try a 12:05 AM appointment with the original estimates. Both clocks should say **Previous day**.

## Files and licenses

Each example includes the page in `index.html`, layout in `leave.css` and calculations in `leave.js`. The examples and [Pagelove Midnight styles](https://github.com/pagelove/design-system/tree/63aa695a52e38243fe07cb26b48d0ee6e7f95b5a) use the MIT license. Each folder includes the design license in `styles/LICENSE` and Inter’s SIL Open Font License in `assets/fonts/inter-OFL.txt`.
