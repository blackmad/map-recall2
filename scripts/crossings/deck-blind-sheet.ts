// The blind review sheet for registered decks (Lane L, 2026-12-18): scripts/ground-sheet/sheet.ts with the deck set,
// after = `?dryWayDecks=registered`, into artifacts/viaducts/blind/. Every sheet.ts flag passes through.
//   node --import tsx scripts/crossings/deck-blind-sheet.ts [--only=id,id] [--since=<old runtime.json>] [--resume]
// Review: scripts/crossings/deck-blind-review-prompt.md; verdict: scripts/crossings/parse-deck-review.ts.
const defaults: Record<string, string> = { set: 'decks', after: 'dryWayDecks=registered', out: 'artifacts/viaducts/blind' };
for (const [k, v] of Object.entries(defaults)) if (!process.argv.some(a => a.startsWith(`--${k}=`))) process.argv.push(`--${k}=${v}`);
const { main } = await import('../ground-sheet/sheet.ts');
await main();
