# Windows automatic printing pilot

Only the Windows POS wrapper enables silent printing; the same site in a regular
browser retains the previous behavior. Print 1, 2 and 3 each produce a separate
ticket on the same kitchen printer; Print 4 is bar-only and starts in parallel.
The driver must be set to cut at the end of a job. Paid/final receipts are
outside this change. Do not reuse the older executable for grouped printing.

1. Merge/deploy only after server CI and the pilot plan are approved.
2. Download the Windows pilot artifact from the build workflow and extract the
   zip. This first build is unsigned; do not bypass Windows or organization
   security warnings. Configure the exact, distinct Windows printer queue names
   in printers.json next to NineteenPleats.exe. Do not change default printers.
3. Use Windows test pages to verify kitchen and bar before opening the executable.
   Sign in to the POS through the wrapper (separate browser session).
4. Verify a mixed fixture on a test table, bar-only addition, Georgian text,
   paper size and cutter, and one unavailable queue. Do not use a real sale for
   acceptance testing. Windows queue submission is not confirmation of paper.
5. If either print outcome is unknown, do not re-send the order. Check the
   physical printer and its Windows queue first. An unresolved ticket is kept in
   the user's local app data. Keep the existing system available until verified.
6. Rollback: close the wrapper and use the existing browser or Optimo.
