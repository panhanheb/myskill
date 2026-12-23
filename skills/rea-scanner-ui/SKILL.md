---
name: rea-scanner-ui
description: Design, build, animate and fix the QR scanner screens in the Red Ant Express (REA) Flutter customer app (tt-redantexpress). Covers the full-screen "RED ANT Scan" deep-link scanner, the voucher scanner and any new scanner. Includes the camera overlay and pulsing frame, scan-line sweeps and success motion, the Flash and Upload Image controls, permission and error states, safe closing of the qr_code_scanner camera, returning and routing the scanned code, English and Khmer labels, reduced motion and device testing. Use when the user asks to design, restyle, animate, add or debug a scan, QR or barcode screen, or the scan button in a search bar, in this repository.
license: MIT
compatibility: The tt-redantexpress Flutter repository, which uses qr_code_scanner ^1.0.1, permission_handler ^12.0.3 and image_picker ^1.1.2. Camera scanning and motion must be tested on a real device.
metadata:
  title: "REA Scanner UI"
  version: "1.1.1"
  author: "Nheb Panha"
  category: "mobile"
  tags: "rea, flutter, dart, qr, scanner, camera, ui, animation, motion, khmer"
---

# REA scanner UI

This skill covers the app's scanner screens. For general repository rules (flavors, state management,
languages, checks), also follow the `rea-customer-app` skill. Match the code that is already there; don't bring in
a new state, routing or scanner package for a scanner change.

## What exists

| Piece | Path | Notes |
|---|---|---|
| `ScanDeepLinkScreen` | `lib/views/scan_deeplink_screen/scan_deeplink_screen.dart` | Full-screen camera with the title "RED ANT Scan", a close X, and a bottom tray holding Flash and Upload Image. It opens from the scan icon in each search bar. The file also defines `QrFrame`, `_CornerPainter` and `InvertedRoundedRectanglePainter`; everything below them is commented-out old code. |
| `ScanQrCodeVoucherScreen` | `lib/views/review_payment_submit_order_screen/apply_voucher_screen/scan_qr_code_voucher_screen.dart` | `mainAppBar` above the same scrim and `QrFrame` (imported from the deep-link screen). No Flash or Upload. Takes a `title` translation key. |
| Scan button | `CustomSearchWithScan` in `lib/utils/components/custom_search_with_scan.dart`, `LiquidGlassCustomSearch` in `lib/utils/components/liquid_glass_search/liquid_glass_custom_search.dart` | `onTapScan` callback; icon `AppSvgPath.iconscan`, placed after a 1 px divider. |
| Camera permission | `CameraPermission.ensure(context)` in `lib/utils/app_functions/camera_permission.dart` | Asks for camera access, and when it is permanently denied shows the "Camera access is off" dialog with Open Settings. Its message mentions only chat and profile photos. |
| Deep-link routing | `DeepLinkHandler` in `lib/utils/native_deeplink_service/app_deeplink_handler.dart` | Parses the `type`, `id` and `order_id` query parameters and opens product and shop pages. `_processUri` and `_parseUri` are private. |
| Native setup | `ios/Runner/Info.plist` (`NSCameraUsageDescription`), `android/app/src/<flavor>/AndroidManifest.xml` for `main`, `sit`, `uat`, `preprod`, `production` | Every manifest declares `CAMERA`. The iOS usage text mentions only chat and profile photos. |

Packages: `qr_code_scanner` (`QRView`, `QRViewController.scannedDataStream`, `toggleFlash`, `getFlashStatus`,
`pauseCamera`), `permission_handler` and `image_picker`. Ask the user before replacing the scanner package or
adding another one. A swap changes both screens and the native builds, and must be tested in every flavor.

`qr_code_scanner` 1.0.1 is maintenance-only: its own documentation is titled "Project in Maintenance Mode Only",
its iOS backend MTBBarcodeScanner has been archived since 2021, and pub.dev flags a discontinued transitive
dependency. Nothing is broken today, so don't swap it as a side effect of a UI task, but if the user asks about the
package's future, say this and name `mobile_scanner` (what `mobileapp_scanner` wraps) and `qr_code_scanner_plus`
as the two migration targets. Check pub.dev before quoting their status.

## Known gaps

Last verified against commit `e4420d37` on 2026-12-19; all of these were still true. Check each one again before
you rely on it, and re-stamp this line when you do. Fix one only when it is part of the task or the user asks, but
tell the user about any that affect what you are changing.

Gaps 7 and 8 matter for any motion work: the sections below describe behaviour this app does not have yet. Read
every table in this skill as the target, not as a description of the current code.

1. **Deep-link scan results are thrown away.** `ScanDeepLinkScreen` pops with the code, but none of its 17 call
   sites awaits `ConfigRouter.pushPageDialog` or `pushPageAnimation`. Only the voucher flow uses the result.
2. **Upload Image does nothing useful.** It stores the picked file in `pickedImagePath` and stops; no code decodes a
   QR code from the image, and `qr_code_scanner` can't decode files. Ask the user which decoder to add.
3. **Missing translation.** The key "RED ANT Scan" is missing from `lib/languages/english.dart` and `khmer.dart`.
4. **Unused animation.** `_animationController` in `ScanDeepLinkScreen` is a 2 s `repeat(reverse: true)` created in
   `initState` and disposed in `dispose`, but nothing reads it; the only frame motion is `QrFrame`'s own 1 s
   controller. It is burning a ticker every frame for nothing. Either delete it or drive the scan line with it, as
   "Motion and animation" describes.
5. **Denied camera shows a black screen.** Neither scanner uses `CameraPermission.ensure`: both call `request()`
   and ignore the result, so a user who denied access sees a black preview with no explanation. The deep-link
   screen also asks for Photos as soon as it opens, before the user taps Upload Image. For a working example of the
   helper, copy `lib/views/widgets/camera/capture_camera_screen.dart:48`, the only place that calls it.
6. **Two transitions.** Some entry points use `pushPageDialog` (full-screen dialog) and others
   `pushPageAnimation` (slides in from the right), so the scanner opens differently depending on the screen.
7. **No haptic on a found code.** `HapticFeedback` appears nowhere in either scanner. A code is accepted silently,
   so on a bright screen the user often can't tell the scan landed. Add `HapticFeedback.lightImpact()` in
   `_onQRViewCreated`, before `_closeScanner(code)`.
8. **Reduced motion is ignored.** `QrFrame` pulses unconditionally; neither screen reads
   `MediaQuery.disableAnimationsOf(context)`. Any new motion must honour it, and fixing `QrFrame` is a two-line
   change worth making while you are in the file.
9. **`_CornerPainter.shouldRepaint` returns false but the painter takes no parameters.** That is correct today, yet
   the moment you give it a color, stroke or progress field the `false` becomes a silent bug: the frame will freeze
   at its first painted state. Compare the fields you add.

## Visual spec

Keep this look unless the user asks for a redesign. `screenWidth` is the global in `lib/utils/global_use.dart`.

| Element | Current value |
|---|---|
| Camera | `QRView`, back camera, full bleed |
| Scrim | `QrScannerOverlayShape`: black at alpha 0.6, transparent border, `cutOutSize: screenWidth * 0.65` |
| Frame | `QrFrame(size: screenWidth * 0.60)`: white rounded corner brackets (stroke 5, corner radius 30, arm length 45, round caps) that pulse up to 9% larger over a 1 s loop |
| Title | centered `AppLabel`, 16 / w600 / white, top = safe-area top + 10 |
| Close | `AppIconsSVGPath.iconCloseScan`, 26 px, white, 15 from the right, 6 px padding |
| Bottom tray | 150 high, `AppColorsPath.black`, painted by `InvertedRoundedRectanglePainter(radius: 40)` so the scrim curves into it |
| Tray buttons | `screenWidth * 0.4` wide, 40 high, radius 15, `AppColorsPath.jet`; 18 px SVG icon + `AppLabel` 13 / w500 / white. Flash on turns the button `Colors.orange` |
| Voucher variant | `mainAppBar(appBarTitle: title.tr, backClick: ...)` above an `Expanded` camera with the same scrim and frame |

Design rules:

- Use `AppColorsPath` colors, `AppFontSize` sizes, `AppLabel` for text and `AppImages.assetSVG` for icons. Don't add
  more raw `Colors.*` values; the scrim black, frame white and Flash orange are the only existing ones.
  `AppColorsPath` has no orange; ask before changing the Flash color.
- Keep the cutout square, centered and a little larger than the frame (0.65 against 0.60), so the brackets sit
  inside the clear area. Size both from the same base value.
- To support tablets or landscape, size from `MediaQuery.sizeOf(context).shortestSide` and clamp the result. Keep
  the 0.65 to 0.60 ratio between cutout and frame.
- Make every tap target at least 48 x 48. The close button is currently 38 x 38 (26 px icon plus 6 px padding). Give
  icon-only buttons a `Semantics` label or a tooltip.
- Show Flash on or off with more than color: change the icon or the label as well.
- Stop the `QrFrame` pulse when `MediaQuery.disableAnimationsOf(context)` is true. See "Motion and animation".
- Khmer labels are longer than English ones (Upload Image is "ជ្រើសរើសរូបភាព"). Check both languages on a 375 px
  wide screen. If a label overflows a tray button, use `Flexible` or `FittedBox`, keeping text at 12 or larger.

## Motion and animation

The scanner is the app's most "premium" screen, so motion carries real weight here. Only the frame pulse exists
today (gaps 4, 7 and 8). Everything else below is a target to build.

### The one rule that matters

**Never animate `QRView` itself, and never let it rebuild.** It is an Android `PlatformView` / iOS `UiKitView`.
Wrapping it in `Transform`, `Opacity`, `AnimatedContainer`, `AnimatedSwitcher` or a `Hero` either costs a
full-resolution texture copy each frame or shows a black flash, and changing its position in the tree or its `key`
tears down the native camera session and restarts it. So:

- Keep `QRView` as a `const`-positioned sibling at the bottom of the `Stack` and put every animated widget above it.
- Drive motion from `AnimatedBuilder` with a `child:` argument so the subtree under the controller is built once.
- Wrap each independently animating layer in `RepaintBoundary`. The frame, the scan line and the tray all repaint
  at different rates; without boundaries they repaint each other and the scrim.
- `setState` in this screen rebuilds `QRView`'s parent. Keep per-frame values in an `Animation`, not in state.
  `setState` is for discrete flips only: `isFlashOn`, `isProcessing`, permission status.

### Motion tokens

Use these consistently; they are tuned to the 1 s pulse that is already there.

| Token | Duration | Curve | Used by |
|---|---|---|---|
| `pulse` | 1000 ms, `repeat()` | implicit sine | `QrFrame` bracket breathing, up to 9% |
| `sweep` | 2000 ms, `repeat()` | `Curves.easeInOut` | scan line travelling the cutout |
| `enter` | 320 ms | `Curves.easeOutCubic` | tray slide-up, title and close fade-in |
| `stateSwap` | 220 ms | `Curves.easeInOut` | permission / denied / scanning cross-fade |
| `control` | 180 ms | `Curves.easeOut` | Flash and Upload button colour and icon |
| `success` | 420 ms | `Curves.easeOutBack` | frame snap and tick on a found code |

### What to animate

| Moment | Motion |
|---|---|
| Screen opens | Tray slides up from the bottom and the title and close button fade in over `enter`. The camera is already live underneath; don't fade the camera. |
| Camera starting | Hold the scrim and frame at rest. No white flash, no spinner over the cutout. |
| Scanning | The `pulse` bracket breathing, plus a `sweep` scan line crossing the cutout. Drive the line from the existing idle `_animationController` instead of adding a third ticker. |
| Flash toggled | `control`: the button colour, the icon and the label all change. Colour alone fails for colour-blind users, and `AppColorsPath` has no orange, so the current `Colors.orange` is already an exception. |
| Code found | `HapticFeedback.lightImpact()`, the brackets snap inwards once over `success`, the scan line stops, then the screen closes. Fire this exactly once; the stream repeats the same code many times a second, so guard on `_isClosing`. |
| Code not recognised | Brackets flash to the error colour over `stateSwap` and settle back. The scanner stays open. |
| Permission states | Cross-fade between waiting, denied and scanning with `AnimatedSwitcher` at `stateSwap`. Give each child a `ValueKey`, or the switcher won't animate. |
| Reading a picked image | Tray buttons dim and disable while `isProcessing`, with a progress indicator inside the button rather than over the camera. |
| Screen closes | No exit animation of your own. `_closeScanner` already pauses the camera; a fade over a dead preview reads as a bug. |

### Writing the scan line

Paint it, don't position it. A `CustomPainter` fed by the controller's value repaints one layer; an
`AnimatedPositioned` relayouts the whole `Stack` every frame.

- Clip the line to the cutout square so it never draws over the scrim. Size the cutout and the line from the same
  base value as the frame, keeping the 0.65 to 0.60 ratio.
- A soft gradient reading from transparent to white and back, a few pixels tall, looks closer to the banking apps
  this screen is modelled on than a hard 2 px bar.
- Give the painter `shouldRepaint` that compares its progress value, and override `bool? hitTest(Offset) => false`.
  `RenderCustomPaint.hitTestSelf` returns true whenever a painter is set, so any `CustomPaint` stacked over the
  camera silently absorbs taps. It costs nothing today because nothing under the overlay is tappable, but it will
  break the first time a tap target goes there.

### Reduced motion

Read `MediaQuery.disableAnimationsOf(context)` once in `build` and pass it down. When it is true:

- Don't start or `repeat()` any controller; `stop()` the ones you hold and leave the frame at scale 1.0.
- Keep the scan line hidden rather than parked, so a static line isn't mistaken for a stuck scanner.
- Keep the cross-fades and the haptic. They convey state, and `AnimatedSwitcher` already collapses to an instant
  swap under this flag.
- Never gate the haptic or a snackbar behind the motion flag. Reduced motion is not reduced feedback, and it becomes
  the only remaining signal that a code landed.

### Cost

Frame-rate problems on this screen come from the camera texture, not from the painters, so the budget is tight.

- Two repeating controllers is the ceiling. Share one for the pulse and the sweep if you add a third.
- Dispose every controller in `dispose()`. Gap 4 is exactly this mistake, caught early.
- Profile in release, not debug: `flutter run --release --trace-skia` on a real low-end Android device. The scrim,
  the frame and a camera preview together already push older devices.

## States every scanner needs

Design and build all of these, not only the scanning state. Of this table only "Scanning" and "Camera starting"
exist today, so treat the rest as work to do rather than behaviour to rely on. "Motion and animation" says how each
one should move.

| State | What the user sees |
|---|---|
| Waiting for permission | dark screen with the title and close button, no frame |
| Denied or permanently denied | a short explanation and a button that calls `CameraPermission.ensure` again (it opens the Settings dialog when needed). Close still works. |
| Camera starting | scrim and frame, with no white flash |
| Scanning | pulsing frame |
| Code found | `HapticFeedback.lightImpact()`, then scanning stops and the screen closes or acts |
| Code not recognized | `AppSnackbar.error(context, '...'.tr)`; the scanner stays open |
| No torch | Flash hidden or disabled |
| Reading a picked image | tray buttons disabled while `isProcessing`, with a progress indicator |
| No code in the picked image | an error message; the scanner stays open |

## Camera lifecycle

Both screens follow this pattern. A new scanner must follow it too, because breaking it leaves the camera or torch
running after the screen closes.

- Keep the listener in `StreamSubscription<Barcode>? _scanSub` and cancel the previous one in `_onQRViewCreated`.
- Leave the screen only through `_closeScanner([String? result])`, guarded by `_isClosing`. In order, it:
  1. cancels `_scanSub`;
  2. turns the flash off if it is on;
  3. calls `pauseCamera()`;
  4. returns if the widget is no longer mounted;
  5. calls `Navigator.of(context).pop(result)`.
- Wrap the screen in `PopScope(canPop: false, onPopInvokedWithResult: (didPop, _) { if (!didPop) _closeScanner(); })`
  so the iOS swipe-back gesture and the Android back button take the same path.
- Ignore stream events while `_isClosing` is true. The stream fires many times a second for one code.
- Keep the `reassemble()` hot-reload workaround: pause the camera on Android, resume it on iOS.
- In `dispose()`, cancel the subscription and dispose the controller and every animation controller.
- Return the code with `Navigator.pop`. Don't use `Get.back()`; the old commented-out code did.

## Using the result

Callers await the push, check `context.mounted`, trim the string, then act. The `onScanQRCode` handler in
`lib/views/review_payment_submit_order_screen/apply_voucher_screen/apply_voucher_screen.dart` shows the pattern.

For the deep-link scanner:

- Treat a scanned code as untrusted input. Parse it with `Uri.tryParse`. Act only on the app's own link types, and
  never launch an arbitrary URL or scheme from a code.
- Reuse `DeepLinkHandler` instead of writing a second parser. Add a public method (for example
  `handleScannedUri(Uri)`) that reuses `_parseUri` and the product and shop branches.
- `DeepLinkHandler._navigateTo` uses `pushPageAndRemoveUntilAnimation`, which clears the back stack. That suits a
  link from outside the app; after an in-app scan, a normal push is usually right. Confirm with the user.
- Handle the result in one place, such as an `openScanner(context)` helper next to the screen, rather than in each of
  the 17 call sites. Use one transition for every entry point.

## Adding a new scanner

- Put it next to the feature that owns it, as the voucher scanner is. Reuse `QrFrame` and follow the lifecycle rules
  above.
- If it would be the third copy of the controller code, suggest moving the shared part into one widget under
  `lib/utils/components/`, and ask the user before doing it.
- Pass the title as a translation key, like `ScanQrCodeVoucherScreen(title: ...)`, and translate it with `.tr`.

## Text

Every visible string goes through `.tr`, with the same key in `lib/languages/english.dart` and
`lib/languages/khmer.dart`. Keys you can reuse: "Scan for search", "Flash", "Upload Image", "Upload QR",
"Scan QR for input a voucher", "Scanner Promo Code", "Scanner Voucher Code", "Camera access is off".
If the camera permission text should mention scanning, update the `NSCameraUsageDescription` text in `Info.plist`
and the `CameraPermission` dialog message together. The dialog text also needs both language entries.

## Working from a Figma design

If the user provides a Figma frame, take its layout, spacing and wording, but map its colors and type to the tokens
above and keep the state and lifecycle rules. Don't copy raw hex values from the design into the screen.

## Verify

- Run `flutter analyze` on the folders you changed, for example
  `flutter analyze lib/views/scan_deeplink_screen lib/views/review_payment_submit_order_screen/apply_voucher_screen`.
- Test on a real device; the iOS Simulator has no camera. Choose the entrypoint and native flavor together, as the
  `rea-customer-app` skill describes.

Device checklist:

- [ ] First open: the permission prompt appears. Allow shows the preview; Don't Allow shows the denied state, not a black screen.
- [ ] Permanently denied: Open Settings works, and turning access on and coming back starts the camera.
- [ ] A valid code gives one haptic and one close, and the caller acts once, even if the code stays in view.
- [ ] An unrecognized code shows a message and the scanner stays open.
- [ ] With Flash on, closing through the X, the Android back button and the iOS swipe each turn the torch off.
- [ ] Cancelling Upload Image changes nothing, and the buttons work again.
- [ ] In English and Khmer, on a 375 px screen and a large phone, nothing overflows and the title stays centered.
- [ ] With reduce motion on, the frame doesn't pulse, the scan line is hidden, and the haptic still fires.
- [ ] Going to the home screen and coming back resumes the preview, and the pulse and sweep restart in step rather
      than jumping to a half-finished frame.
- [ ] On a low-end Android device in release, the preview holds its frame rate with the pulse and sweep running.
- [ ] Opening the screen shows no black flash over the camera and no white flash in the cutout.
- [ ] Rotating or backgrounding the app does not restart the camera session (a sign `QRView` is being rebuilt).
- [ ] Holding one code in view gives exactly one haptic, one success animation and one close.
