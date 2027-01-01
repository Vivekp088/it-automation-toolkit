# Offline troubleshooting lab

The image includes only the two walkthroughs, their checks, the Python tools they use and three synthetic snapshots. The default command runs both regression tests. It runs as a non-root user and needs no network or host mounts.

From the repository root, build once and run the examples independently.

```sh
docker build -f packaging/Dockerfile -t lab:local .
docker run --rm --network none lab:local restore_demo.py
docker run --rm --network none lab:local spooler_demo.py
```

For a published release, use the versioned image instead of building locally. The image targets Linux amd64.

```sh
docker run --rm --network none ghcr.io/vivekp088/it-automation-toolkit:v2.1.0
```

[Read the restore case](../docs/troubleshooting/restore.md) · [Read the printer case](../docs/troubleshooting/spooler.md)
