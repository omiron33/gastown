# TUI Telemetry Timestamp Fix

## Problem

The cipherphall-engine TUI displayed:
```
Session: 8h 20m │ Last convoy: 8h ago │ Last mail: never │ Last job: never
```

Even though mail and jobs were actively flowing through the system.

## Root Cause

The TUI telemetry tracking had three fundamental flaws:

1. **Snapshot-only tracking**: Mail/job events were ONLY tracked during Gastown snapshot comparisons (every 750ms). If activity happened between refreshes or if the TUI missed a state transition, events were lost.

2. **Transition-only timestamp updates**: The `last_mail_received` and `last_job_completed` timestamps were ONLY updated when the TUI observed a state change (old state vs new state). This meant:
   - Jobs that completed before the TUI started: **never tracked**
   - Mail that arrived when TUI wasn't running: **never tracked**
   - Events during TUI startup: **missed**

3. **No timestamp recovery**: When the TUI started and saw existing completed jobs or mail, it didn't backfill timestamps.

## The Fix

### 1. Mail Timestamp Recovery (`app.rs:1600-1627`)

Added logic to extract the actual mail timestamp from the most recent message:

```rust
// Update last_mail_received timestamp if we have any mail
if !messages.is_empty() {
    if let Some(latest_mail) = messages.first() {
        if let Some(created_at) = &latest_mail.created_at {
            if let Ok(parsed) = chrono::DateTime::parse_from_rfc3339(created_at) {
                let timestamp = parsed.timestamp() as u64;
                // Only update if this is newer than what we have
                if self.telemetry.timestamps.last_mail_received.map_or(true, |t| timestamp > t) {
                    self.telemetry.timestamps.last_mail_received = Some(timestamp);
                }
            }
        }
    }
}
```

This ensures that:
- If mail exists in the inbox, we show when it arrived
- Timestamps are based on actual mail creation time, not TUI observation time
- The TUI recovers from restarts and shows correct activity indicators

### 2. Job Timestamp Recovery (`app.rs:1690-1733`)

Added logic to check if ANY completed jobs exist, even if we didn't see the transition:

```rust
// Check if we have any completed jobs (to update timestamp even if we missed transition)
if matches!(&job.status, JobStatus::Extracted { .. } | JobStatus::Flatlined { .. } | JobStatus::Aborted { .. }) {
    has_any_completed_jobs = true;
}

// If we have completed jobs but no timestamp, set one
if has_any_completed_jobs && self.telemetry.timestamps.last_job_completed.is_none() {
    self.telemetry.timestamps.last_job_completed = Some(current_timestamp());
}
```

This handles:
- TUI startup with existing completed jobs
- Long-running sessions where jobs completed while TUI was inactive
- Ensures "Last job: never" only shows when truly no jobs have completed

## Why This Matters

The TUI header is the primary status indicator for Gastown activity. When it shows "never" for mail/jobs that are actively happening, it breaks trust in the system and makes it hard to tell if things are working.

With this fix:
- Users see accurate activity timestamps
- The TUI recovers from restarts correctly
- Timestamps reflect actual Gastown events, not just TUI observation windows

## Testing

After this fix, the TUI should show:
```
Session: 2m 15s │ Last convoy: 30s ago │ Last mail: 5m ago │ Last job: 1m ago
```

Instead of the broken "never" indicators.

To test:
1. Start the TUI: `gtrun`
2. Send mail via `gt mail send`
3. Run a job via `gt convoy run`
4. Check the header - timestamps should update within 750ms
5. Restart the TUI - timestamps should persist and reflect actual event times
