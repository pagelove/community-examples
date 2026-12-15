# 1 · Watch the votes come in

Ask “Pizza or tacos?” and let everyone see the answer change as votes arrive.

[Copy the AI prompt](prompt.txt) · [Build and upload Poll 1](../README.md)

## Try it

1. Open `/community-polls/live/index.html` on your site on a phone and a laptop.
2. Vote for tacos on your phone. Look for “Your vote is in.” The taco count should go up on both screens without a refresh.
3. Vote for pizza on the laptop. Check both screens again.

[The page](index.html) contains the two buttons. [The browser script](poll.js) listens for changes to [the shared list](votes.html) and refreshes the counts. The list is public.

**Make it yours.** Change the question to “What should we order for Friday’s meetup?” in `index.html` before building. Keep the two choices for your first experiment.

[Next, hide the results from voters](../02-private-results/)
