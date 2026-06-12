# Prompt 05 — Import Company Bank

Add import tools for the company bank.

Build:

1. CSV importer for companies.
2. Obsidian `.canvas` JSON importer that can detect text cards and extract company names.
3. Duplicate detection by normalized company name.
4. Category mapper with these lanes:
   - Brokerage / Investment Sales
   - Industrial
   - Development
   - Private Equity
   - Capital Markets
   - Multifamily
   - Retail / Net Lease
   - Office
   - Data Centers
   - Hospitality
   - SFR / BTR
   - Land / Master-Planned
   - CRE Tech
   - Construction / Owner's Rep
   - Family Office / Private Owner
5. Bulk priority assignment: A, B, C, Watchlist.
6. Import preview screen before committing to the database.

Acceptance:

I can import an Obsidian `.canvas` file or CSV, preview rows, remove bad rows, dedupe, assign categories, and save into SQLite.

Do not add job board scraping.
Do not auto-apply to jobs.
Do not send data to cloud services.
