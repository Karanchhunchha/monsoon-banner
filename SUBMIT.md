# Submit checklist — make.fun turn-based tactics (ends 14 Dec 2026, 21:30 IST)

Bounty: https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600
$100 USDC, 50 paid places. Entry fee: re-verify in kit before entering; do not enter if a fee appears.

Built fresh in this folder — every text file authored in-session (no cp/import),
so thinking_reproduces should pass. Screenshots are real Chrome renders of ?shot=1..4.

Parent steps:
1. Download the tactics kit and add `vendor/makefun-game.ts` unchanged from it
   (kit files are excluded from authored count). Confirm main.ts expectations
   against that kit; adjust only if the kit demands a different dossier call.
2. Create NEW public GitHub repo (suggested: Karanchhunchha/monsoon-banner —
   README badges already point there; fix badge URLs if the name differs).
   Push all files INCLUDING screenshots (binary push needed; text-only push
   dropped PNGs last time and hurt the entry).
3. Set repo About: website = bounty URL, topic `makefun`, description naming make.fun.
4. Add `.makefun/owner.json` with the account wallet (same wallet as fishing entry).
5. Bundle transcripts with --muse-app --mcp none --provider meta --effort default
   AND --muse-usage rows from muse.db (agent ids from bundle --dry-run) —
   missing usage rows rejected the fishing entry (thinking_priced).
6. Run kit `check` locally first; submit signed with --keypair before 21:30 IST.
7. No payout guaranteed — rank decides; first claim may need small SOL gas,
   do not buy SOL without Karan's go.

— Karan Chhunchha
