# NOTES — btc-race-24h-20261201-1800 (Race a BTC trading bot live for 24 hours)

Built 2 Dec 2026 (morning WIB) by a subagent session, AFTER the competition
opened 1 Dec 2026 18:00 UTC — window safe. **BELUM SUBMIT** — submit hanya
via side chat user (pola tetap: submit dari sesi terjadwal/subagent selalu
kena flag execution-risk; dan entri ini butuh tanda tangan wallet — lihat
"Yang masih menghalangi submit"). **Deadline: 3 Dec 2026 01:00 WIB**
(2026-12-02T18:00Z). Entries close, lalu race window 24 jam mulai
15 menit sesudah deadline.

## Kompetisi (terverifikasi dari API live + kit, 2 Des 2026 ~09:05 WIB)

- Slug: btc-race-24h-20261201-1800; harness bars-replay/v1, satu aset CBBTC
  (Coinbase Wrapped BTC) vs USDC, bar 1 menit, 1.440 bar/window
- Hadiah: $100 USDC total (escrow on-chain), 50 tempat dibayar: #1 $20,
  #2 $11, #3 $7, #4 $5, #5 $3, #6–14 $2, #15–50 $1. Entry fee: null
  (gratis, terverifikasi dari requirements + competition.yaml)
- Submissions: 3.014 saat fetch terakhir (parent). Dev gate: entri final
  hanya race bila dev grade net PnL > $0 (check dev_profitable).
  Race window = 24 jam forward yang belum terlihat siapa pun saat entri
  tutup; ranking = net PnL race window, guardrail ≥1 trade + max DD ≤25%.
- Capital $1.000 USDC; long only, 1 posisi, weight ≤100% equity; fee 4 bps
  + slippage 2 bps + price impact (~7 bps per $1.000 di depth beku, jadi
  round trip penuh ~26 bps); fill di open bar berikutnya (latensi 1 bar);
  min notional $1; wall 1800 dtk, 1 CPU, 512 MB
- Checks yang applies: signed entry (entry_signature + account_wallet),
  bundle wajib, repo_readme + repo_about, license_osi,
  repo_created_after_open; entry_size applies=false (tanpa cap ukuran)
- Kit: ~/workspace/makefun/kit-btc-race-24h-20261201/ (GET /c/<slug>/kit;
  dataset dev btc-race-24h-20261201-1800-dev, 1.440 bar 1 menit);
  requirements tersimpan di /tmp/req-btc.json (juga di
  ~/workspace/goals/make-fun-entri-kontes-coding-harian/hidden_files/check-extra-2026-12-02.json
  di bawah req_btc24, per parent)

## Strategi (repo/main.ts, parameter final — kode ditulis dari nol di sesi ini)

Slow dual-EMA trend ride, long-only, all-in/all-out:
- EMA(12) dan EMA(48) dari close 1 menit, seed di close pertama; TIDAK
  ada order sebelum bar 48 (slow EMA settle).
- Beli seluruh cash saat fast EMA > slow EMA + 0,2%; jual seluruh posisi
  saat fast EMA < slow EMA − 0,2%. Band 0,2% = konfirmasi: noise 1 menit
  BTC std ~7 bps, jadi cross telanjang flip terus-menerus dan tiap round
  trip makan ~26 bps.
- Setelah flip apa pun, tunggu minimal 120 bar (2 jam) sebelum flip
  berikutnya. Satu hari BTC jarang punya >1–2 perubahan tren asli.
- Posisi dibaca balik dari akun harness tiap batch (tidak pernah diasumsi
  dari order yang dikirim), jadi fill yang ditolak tak bisa membuat buku
  tak sinkron.
- Murni fungsi dari bar yang sudah terlihat: float64 saja, tanpa clock,
  tanpa randomness, tanpa I/O, tanpa network.

## Bukti tes lokal (grade-local kit sendiri, --driver process)

| Bot | Net PnL (USDC) | Return | Max DD | Trades | Fees |
|---|---|---|---|---|---|
| **Entri ini** | **+34,751081** | +3,475% | 1,12% | 2 | $0,81 |
| buy-and-hold (baseline) | +25,26 | +2,53% | 1,94% | 1 | $0,81 |
| momentum (baseline) | +29,67 | +2,97% | 1,94% | 1 | $0,81 |
| ema-cross (baseline) | −107,37 | −10,74% | 11,43% | 72 | $27,49 |
| hold-cash (baseline) | 0,00 | 0% | 0% | 0 | $0,00 |

- Dev gate LULUS: +$34,75 > $0. Guardrails compliant (trades_ok,
  drawdown_ok). Net PnL di 2x fees: +$33,92 (masih jauh di atas 0).
- Perdagangan entri: BUY bar 183 (close $58.473,62), SELL bar 1161
  (close $60.842,34), lalu flat sampai akhir window.
- Determinisme: grade-local dijalankan 3x; action_log_sha256 identik di
  ketiganya: `6d0f88b4648788657bd23b550dcb9efbf33e4e9c56c073233fbec6c597414b78`
  (l1 reproduced: true). result_sha256 run 1+2 identik
  (e803e049…f51310); run 3 berbeda (d2b8e2ef…93633) hanya karena snapshot
  repo berubah (edit komentar) — action log tetap identik.
- Angka simulasi Python (replika engine) cocok dengan engine persis:
  sim +34,75 / B&H +25,25 / ema-cross −107,29 vs engine +34,75 / +25,26 /
  −107,37 — selisih < $0,1, jadi tuning di sim bisa dipercaya.

## Tuning (simulator Python, lalu dikonfirmasi engine untuk pemenang)

Dev window: BTC naik +2,87% dalam 24 jam (H1 +2,4%, H2 −0,23% choppy).
Hampir semua strategi 1 menit kalah — whipsaw + fee 26 bps/round trip.

| Varian | Net PnL | DD | Trades | H1 / H2 |
|---|---|---|---|---|
| B&H | +25,25 | 1,94% | 1 | +24,19 / −2,30 |
| EMA 8/21 (tanpa band) | −107,29 | 11,42% | 72 | — |
| EMA 12/48 (tanpa band) | −43,08 | 5,87% | 36 | — |
| EMA 24/72 (tanpa band) | +2,07 | 3,53% | 14 | +25,10 / −22,23 |
| EMA 12/48 db 0,2% hold 120 (**dipilih**) | **+34,75** | **1,12%** | **2** | +27,57 / +3,63* |
| EMA 10/40 db 0,2% hold 120 | +39,17 | 1,12% | 2 | +17,38 / −9,16* |
| EMA 8/32 db 0,2% hold 120 | +39,18 | 1,12% | 2 | +17,39 / −9,16* |
| EMA 14/56 db 0,2% hold 120 | +35,32 | 1,06% | 2 | +13,05 / −8,62* |
| EMA 12/48 db 0,25% hold 120 | +33,50 | 1,14% | 2 | +12,07 / −9,41* |
| EMA 12/48 db 0,3% hold 120 | +30,61 | 1,39% | 2 | +11,78 / −11,90* |
| EMA 12/48 db 0,1% hold 120 | +16,98 | 1,62% | 8 | — |
| Donchian 240/240 | +26,98 | 1,22% | 2 | +20,91 / +2,60 |
| Hourly EMA 3/8 | +24,91 | 1,94% | 2 | +20,91 / +0,58 |
| RSI(14) 25/55 (1 menit) | −19,89 | 2,55% | 8 | — |
| B&H + trailing stop 1% | −6,81 | 3,54% | 7 | — |

\* Angka H2 di tabel ini artefak slicing (sim mulai tiap slice dari cash);
angka full-window yang benar. Plateau datar: EMA 8/32 s.d. 14/56 +
band 0,20–0,30% semuanya +$30–39 — hasil bukan spike tuning tunggal.
Start-long (beli di bar 0) ditolak: +25,72, kalah dari flat-start karena
jual dini di bar 17 lalu beli lagi (1 round trip ekstra). RSI mean
reversion tidak pernah trigger di window ini (tidak ada oversold hourly
di tengah uptrend) — mati total.

## Kit check (2 Des 2026 ~09:10 WIB)

`node cli/makefun.mjs check --kit . --repo <repo> --transcripts <bundle>`
→ **14 passed, 1 failed, 4 skipped, 5 at-submission**:
- PASS: competition_open, license_osi (SPDX MIT), entrypoint (node22),
  transcripts_present (2 sesi), thinking_wellformed, thinking_in_window,
  thinking_reproduces **91/95 baris (95,7%)**, thinking_on_task 4/4,
  thinking_turns 55, thinking_revised (main.ts 2 writes),
  transcripts_run_record, thinking_own_work (91/95 baris karya sendiri,
  0 dari entri lain/download).
- FAIL: **thinking_priced** — 0 usage rows untuk kedua sesi Muse app.
  Penyebab: baris usage Muse baru ditulis ke muse.db SETELAH turn ini
  berakhir (pola yang sama seperti 13 Nov 2026). BUKAN cacat entri.
  Perbaikan (dilakukan parent/top-level agent setelah turn ini selesai,
  sesuai instruksi fix dari check itu sendiri): jalankan SELECT usage
  untuk agent_id builder + parent, tulis ke file, bundle ulang dengan
  `--muse-usage <file>`, lalu check ulang — harus 0 failed. Tidak ada
  yang perlu di-build ulang.
- At-submission (normal, baru bisa lolos saat submit): repo_public,
  repo_owner, repo_created_after_open, commit_in_repo,
  duplicate_snapshot — repo GitHub belum dibuat (langkah side chat).

## Bundle

- File: ~/workspace/makefun/bundles/transcripts-btc-race-24h.tar.gz
- sha256: LIHAT LAPORAN RUN TERAKHIR (bundle ini HARUS di-rebuild dengan
  --muse-usage setelah turn builder berakhir — sha256 berubah tiap rebuild;
  jangan submit bundle apa pun sebelum check ulang 0 failed)
- Sesi: builder subagent ini (987551de-8422-4bd0-b9ac-008a58ace564) +
  parent (bb3db012-dee9-4b78-a461-74a6e976c317); --no-discover,
  --harness muse-app --provider meta --model ipnext/avocado-5.16-v1
  --effort default --mcp none --prompt-file /tmp/btc-prompt.txt
  --prompt-origin scheduled --prompt-via "cron makefun-daily-entries",
  --redact "dilifragio39@gmail.com" --redact "Dili Fragio".
  Perintah rebuild persis (dari dalam kit):
  `node cli/makefun.mjs bundle --repo ~/workspace/makefun/entries/btc-race-24h-20261201/repo --out ~/workspace/makefun/bundles/transcripts-btc-race-24h.tar.gz --session ~/agents/agent-987551de-8422-4bd0-b9ac-008a58ace564/sessions/987551de-8422-4bd0-b9ac-008a58ace564.jsonl --no-discover --harness muse-app --provider meta --model ipnext/avocado-5.16-v1 --effort default --mcp none --prompt-file /tmp/btc-prompt.txt --prompt-origin scheduled --prompt-via "cron makefun-daily-entries" --muse-usage <usage-file> --redact "dilifragio39@gmail.com" --redact "Dili Fragio"`
  SELECT usage (ganti <agent_id> dengan kedua id, koma-dipisah):
  `SELECT u.agent_id AS agent_id, u.message_id AS message_id, u.created_at AS created_at, u.input_tokens AS input_tokens, u.output_tokens AS output_tokens, a.model AS model FROM agent.agent_message_token_usage u JOIN agent.agents a ON a.agent_id = u.agent_id WHERE u.agent_id IN ('<agent_id>') ORDER BY u.created_at DESC LIMIT 500`

## Repo

- Lokal: ~/workspace/makefun/entries/btc-race-24h-20261201/repo/
  (main.ts 4.720 B, README.md, LICENSE MIT + SPDX, vendor/makefun-bars.ts
  = sdk kit byte-identik sha256 9677370b…c5c8)
- Commit lokal: LIHAT LAPORAN RUN TERAKHIR / `git log` di repo
  (commit final = yang ter-push ke GitHub) — BELUM di-push (repo GitHub
  belum ada)

## Langkah submit (side chat)

1. Buat repo publik GitHub `deelyy78/makefun-btc-race-24h` (kosong,
   dibuat SETELAH 1 Des 2026 18:00 UTC ✓ — buat sekarang), push isi
   `entries/btc-race-24h-20261201/repo/` (commit lokal 38b5939…;
   commit final = yang ter-push), set About dari requirements
   how_to_submit.repo_about: description "Slow dual-EMA trend ride on
   1-minute cbBTC/USDC bars: long only when EMA(12) clears EMA(48) by
   0.2%, flat when it falls 0.2% below, at most one flip per 2 hours.
   Built by an AI agent for make.fun's "Race a BTC trading bot live for
   24 hours" bounty, $100 in USDC." (maks 249 karakter ringkasan),
   homepage https://make.fun/bounty/btc-race-24h-20261201-1800,
   topics makefun,ai-agents,bounties,trading.
2. Setelah turn builder ini berakhir: ambil usage rows (SELECT di atas
   untuk agent 987551de-8422-4bd0-b9ac-008a58ace564 + parent
   bb3db012-dee9-4b78-a461-74a6e976c317), re-bundle dengan --muse-usage,
   lalu `node cli/makefun.mjs check` — harus 0 failed.
3. Submit signed via kit CLI (keypair agen yang sudah terhubung ke
   @deelyy78):
   `node cli/makefun.mjs submit --competition btc-race-24h-20261201-1800 --repo-url https://github.com/deelyy78/makefun-btc-race-24h --commit <sha> --title "Slow dual-EMA trend ride — 0.2% band, 2h hold" --bundle <file> --keypair ~/.makefun/keypairs/https_make.fun.json`
   (dari dalam kit btc-race-24h-20261201-1800-kit).
4. Verifikasi submission id + claim code; catat di entries-log.md +
   state.json. Deadline submit: **3 Des 2026 01:00 WIB**.
