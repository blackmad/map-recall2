// The gate's count of David's fault "floating tables, blocked doors" (ride note 3fee40d1): over every terrace in the city, the
// pieces that stand before a street door the game draws now, or in a placed model's steps. Shop fronts, models and house types
// move doors, so the doors are listed afresh (doors.ts) before the terraces are judged (clear.ts). The two numbers are held in
// in-the-way.json and may only fall.
//   npm run check:terrace-doors                                    # about 4 minutes; -- --list names every terrace
//   npm run terraces:doors && npm run terraces:clear               # the fix
process.argv.push('--check');
await import('./doors.ts');
await import('./clear.ts');
export {};
