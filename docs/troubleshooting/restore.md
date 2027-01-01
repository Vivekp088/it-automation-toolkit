# The file size matches. Why is the order wrong?

Imagine restoring a folder of orders. Every file is there and the sizes match. Then someone spots an order for 12 units that should have been 18. Both numbers take up two bytes in the CSV.

From the [toolkit root](../../README.md), run this with Python 3.12. The example creates two temporary files and removes them when it finishes.

```sh
python restore_demo.py
```

```text
Expected 18, restored 12
MISMATCH: investigate backup
Expected 18, restored 18
MATCH: content and size
```

The first mismatch is intentional. [The verifier](../../verify_backup.py) reads both files and compares their sizes and SHA-256 digests. The second run changes just one digit in the restored copy.

## Checking a real restore

Pick a trusted reference from the backup date. A newer copy from today could flag a perfectly good restore as wrong. Restore to a separate folder, then substitute your own paths here.

```sh
python verify_backup.py "reference/orders.csv" "restored/orders.csv"
```

If the files differ, keep both copies and check which backup version you selected. A match covers this file only. For a folder, compare the relative paths against an inventory from backup time too. A missing file never gets a chance to fail a content check.
