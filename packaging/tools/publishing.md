# Publishing DeskChecks 2.2.0

Run [Publish DeskChecks](https://github.com/Vivekp088/it-automation-toolkit/actions/workflows/publish-registries.yml) on main with `validate` first. It checks both GitHub release files against their reviewed hashes, checks the wheel metadata and exercises the PowerShell package in a temporary local registry.

* [PyPI](https://pypi.org/manage/account/publishing/) — Add a pending GitHub publisher for `vivek-desk-checks`, owner `Vivekp088`, repository `it-automation-toolkit`, workflow `publish-registries.yml`, environment `pypi`. Run with `pypi`. No PyPI token is needed.
* [PowerShell Gallery](https://www.powershellgallery.com/) — Create a short-lived key with permission to publish the new DeskChecks module. Save it directly as [an Actions secret](https://github.com/Vivekp088/it-automation-toolkit/settings/secrets/actions/new) named `PSGALLERY_API_KEY`. Run with `psgallery`. Revoke the key after use and remove the secret.

Verify each listing belongs to your account. In clean environments install with `python -m pip install vivek-desk-checks==2.2.0` and `Install-PSResource DeskChecks -Version 2.2.0 -Repository PSGallery`. Run `desk-verify --help` and `Format-TicketSummary -Rows @(Get-SupportSnapshot -Example)`.

For a new version, review the filenames, version and both hashes in a pull request before dispatching. Never overwrite a published version.
