# Changelog

All notable changes to this skill are documented here.

## [1.1.1] - 2026-12-23

- Renamed the skill from `red-ant-express-scanner-ui` to `rea-scanner-ui`, and its cross-reference from
  `red-ant-express` to `rea-customer-app`. The content is unchanged.

## [1.1.0] - 2026-12-19

- Added a "Motion and animation" section: the rule against animating or rebuilding `QRView`, six motion tokens, a
  table of what to animate at each moment, how to paint the scan line, reduced-motion behaviour and a cost budget.
- Verified every claim against commit `e4420d37`. All six known gaps still hold; the file paths, package list and
  visual spec are accurate.
- Added gaps 7, 8 and 9: no haptic on a found code, reduced motion ignored, and the `shouldRepaint` trap in
  `_CornerPainter`. The first two were previously stated in the "States" and design-rule tables as though they
  already existed.
- Noted that `qr_code_scanner` 1.0.1 is maintenance-only with an archived iOS backend, and named the two migration
  targets, without recommending a swap during UI work.
- Pointed gap 5 at `capture_camera_screen.dart:48`, the only working `CameraPermission.ensure` caller.
- Described the dead `_animationController` precisely (2 s, `reverse: true`, distinct from `QrFrame`'s 1 s loop) and
  suggested reusing it for the scan line.
- Marked the "States" table as a target rather than a description, and added six motion items to the device
  checklist.

## [1.0.0] - 2026-12-19

- First release: what the scanner code contains, known gaps, visual spec, required states, camera lifecycle,
  result handling, translations and a device checklist.
