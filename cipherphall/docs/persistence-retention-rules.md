# Retention Rules (Event Logs & Scan History)

## Event Logs
- Retain full agent lifecycle logs for 30 days.
- Keep summarized aggregates (counts, success/failure) indefinitely.
- Allow manual purge via future admin command.

## Scan History
- Retain latest snapshot per repo by default.
- Keep up to 10 historical snapshots per repo (rolling window).
- Older snapshots are pruned on new scan insert.

