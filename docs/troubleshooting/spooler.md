# The print alert disappeared. Can I close the ticket?

A printer stops working. The first check says the Windows Print Spooler stopped. The next report has no warning. Did the service recover, or did the check stop collecting data?

Run this from the [toolkit root](../../README.md) with Python 3.12. It reads three simulated snapshots and works without a printer or a Windows machine.

```sh
python spooler_demo.py
```

```text
before: Review (Stopped)
missing: Unknown (Not observed)
after: OK (Running)
```

Look at the [missing sample](../../fixtures/enterprise-missing.json). The spooler value is null. If you count only rows marked Review, a lost observation can look like a fix.

## What I’d check on Windows

On the affected computer, open PowerShell and run this read-only check.

```powershell
Get-Service -Name Spooler | Select-Object Name, Status
```

If the service is running, have the user print a test page to the same printer. A job that stays in the queue gives you a different lead than a job that disappears without a page coming out. Record the printer name, time and what happened to that job before handing the ticket off.
