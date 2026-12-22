# Larger check of the shop photo reader: rules, written before any result

- **Shops:** the shop buildings of `shop-templates.json` that the first test did not use, sorted by building id, shuffled with
  seed 20261223. In that order, the first 200 with at least two stored photos that see the wall.
- **Program:** `cut.ts` (`--per=4`), `read_signs.py` and `match_font.py` as in commit 7bedab24d6. No change after the labels.
- **Labels:** read by eye from the cuts before the program's answers for these shops are looked at. A shop that cannot be judged gets none.
- **Questions:** (1) known name on the front; (2) height of the sign, within 0.3 m; (3) kind of lettering: plain, serif, script;
  (4) colour family of the letters. 2 to 4 are scored on signs whose text was read right, and the share of wrong texts is reported.
- **Bar:** a question passes when at least 95 % of its answers are right. "Don't know" is not wrong, and is reported.
- Corrections of a label after the comparison are listed one by one, and the score before them is given too.
- Passing questions are read for all shop buildings with stored photos, as data only.
