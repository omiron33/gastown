# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| latest  | :white_check_mark: |

## Reporting a Vulnerability

If you discover a security vulnerability in Gas Town, please report it responsibly:

1. **Do not** open a public issue
2. Email security concerns to: omiron@omiron.dev
3. Include:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Any suggested fixes

## Response Timeline

- **Initial response**: Within 48 hours
- **Status update**: Within 7 days
- **Fix timeline**: Depends on severity

## Security Considerations

### For Users Running Gas Town

- **API Keys**: Gas Town reads API keys from environment variables (e.g., `OPENAI_API_KEY`). Never commit API keys to version control.
- **Database**: Local SQLite database stores issue tracking data. No sensitive credentials are stored.
- **Worktrees**: Git worktrees are created locally and contain your code. Ensure proper file permissions.
- **Agent Communication**: Inter-agent mail is stored locally in JSONL files.

### Data Privacy

- No telemetry or data collection
- All data stays on your local machine
- No network requests except those you explicitly configure (git remotes, API calls)

## Security Best Practices

1. Keep your system and dependencies updated
2. Review worktree contents before committing
3. Use `.gitignore` patterns to exclude sensitive files
4. Set appropriate file permissions on configuration files
