# 2 · Let people decide for themselves

Seeing pizza in the lead might change someone’s mind. Give voters a receipt and let the organizer check the count separately.

[Copy the AI prompt](prompt.txt) · [Build and upload Poll 2](../README.md)

## Check privacy before you share

1. Open your private link from `KEEP-PRIVATE.txt` in one window. Keep it out of chats and screenshots. Anyone with that link can see the totals.
2. In a private browsing window, open `/community-polls/private-results/index.html`. Vote. You should see “Thanks, your vote was counted.” Only the results window should show the count changing, usually within a few seconds.
3. In the guest window, replace `index.html` with `admin.html`. It should ask for a private link. Also try `results.html` and `_private/ballots.html` in that folder. Neither should reveal data. Use the timed poll folder for these checks if testing Poll 3.

[The server code](../shared/server.mjs) checks the private link before returning results. The [guest page script](../shared/guest.js) only gets a receipt for a successful vote.

**Make it yours.** Change the introduction in [variant.json](variant.json) to tell your group when you’ll share the final count.

[Next, close voting automatically](../03-timed-results/)
