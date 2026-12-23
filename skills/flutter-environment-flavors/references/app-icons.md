# App icons per flavor

Give each non-production flavor a visibly different icon, for example the production artwork with a coloured corner band and the environment label. Testers then can't confuse the builds on a home screen.

Keep source artwork in the repository (for example `assets/icons/icon_sit.png`, 1024x1024, no transparency for iOS).

## Option A: flutter_launcher_icons

1. Add the dev dependency:

   ```bash
   flutter pub add dev:flutter_launcher_icons
   ```

2. Create one config file per flavor at the project root, named `flutter_launcher_icons-<flavor>.yaml`:

   ```yaml
   # flutter_launcher_icons-sit.yaml
   flutter_launcher_icons:
     image_path: "assets/icons/icon_sit.png"
     android: true
     ios: true
     remove_alpha_ios: true
   ```

   Repeat for `uat`, `preprod` and `prod`. The package also documents adaptive icon fields (`adaptive_icon_background`, `adaptive_icon_foreground`, `adaptive_icon_monochrome`).

3. Generate the icons:

   ```bash
   dart run flutter_launcher_icons
   ```

4. Run `git status` to see what it wrote. Then make sure each iOS configuration's **Primary App Icon Set Name** names the icon set generated for its flavor; see [ios.md](ios.md#3-bundle-id-display-name-and-icon).

## Option B: by hand

- **Android:** put the launcher icons in `android/app/src/<flavor>/res/mipmap-*/`, using the same file names as in `main`, usually `ic_launcher.png`. If `main` has adaptive icons (`mipmap-anydpi-v26/ic_launcher.xml` and its layers), override them in each flavor as well.
- **iOS:** in `Runner/Assets.xcassets`, add one App Icon set per flavor (`AppIcon-sit`, `AppIcon-uat`, `AppIcon-preprod`, `AppIcon-prod`). Set **Primary App Icon Set Name** (`ASSETCATALOG_COMPILER_APPICON_NAME`) to the matching set in each flavor's three configurations.

## Check

Install all four flavors on one device. Four icons with four names should appear side by side. If one flavor shows the default Flutter icon, its source set or icon-set setting is missing.
