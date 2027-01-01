# DeskChecks

Download the ZIP for PowerShell or the wheel for Python from [the toolkit releases](https://github.com/Vivekp088/it-automation-toolkit/releases). Compare the downloaded file’s SHA-256 with the release checksums using `Get-FileHash` or `sha256sum`. Neither tool needs administrator access or a cloud account.

## PowerShell 7.2 or later

From your download folder, run:

```powershell
Expand-Archive ./DeskChecks-2.2.0.zip -DestinationPath ./tools
Import-Module ./tools/DeskChecks/DeskChecks.psd1
Format-TicketSummary -Rows @(Get-SupportSnapshot -Example)
```

The sample reports two follow-up items. Omit `-Example` to check local storage and, on Windows, the Event Log and Print Spooler services. On other systems the service check is skipped. To use your own readings:

```powershell
Get-VolumeAssessment -TotalBytes 1000 -FreeBytes 150 -WarningPercent 20
Get-ServiceAssessment -Required Spooler -Observed @{Spooler='Stopped'}
```

## Python 3.10 or later

Use a virtual environment. In the folder containing the wheel:

```sh
python -m pip install --no-index ./vivek_desk_checks-2.2.0-py3-none-any.whl
desk-verify reference.csv restored.csv
desk-policy enterprise-before.json
```

Replace the CSV paths with two distinct regular files. A match exits with 0. A mismatch exits with 1. Read errors can also return a nonzero status, so check the message. For the last command download the [synthetic snapshot](https://raw.githubusercontent.com/Vivekp088/it-automation-toolkit/v2.2.0/fixtures/enterprise-before.json) into the same folder. The storage reading is 14% and should show Review. Pass `--policy limits.json` with `{"storage_free_percent": 10}` to see it change to OK.

## Build from source

From the repository root with Python, setuptools 77+ and wheel installed, run `python packaging/tools/build.py dist` with an empty output directory.
