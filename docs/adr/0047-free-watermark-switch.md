# 0047: A free watermark switch

Status: Accepted

Related: Amends [0037](0037-watermark-in-render.md) and [0038](0038-identification-and-evidence.md).

## Context

The MIT licence allows anyone to modify the software ([0034](0034-mit-licence.md)), so nobody can be forbidden to remove the mark. A signature check would enforce nothing and would cost code and a key ceremony in every release.

## Decision

- The mark is on by default. `watermark: false` in the render options, `pnyx build --no-watermark` or the config key `watermark` switches it off. No key, no file, no agreement.
- The mark sits in the bottom right corner.
- `pnx-data` records `watermark` (true or false) and `generator` (`name`, `version`). `<meta name="generator">` stays.
- The scoper and sanitizer rules that keep author CSS off the mark stay as a layout safeguard. A user may style or hide their own mark.
- Supporting the project is voluntary, see [support pnyx](../how-to/support-pnyx.md).

## Consequences

- Nobody needs a key. Nothing is verified, monitored or sent anywhere.
- The mark is a courtesy and a default, not a lock.
