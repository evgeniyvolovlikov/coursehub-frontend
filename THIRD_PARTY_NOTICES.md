# Third-party notices

The root MIT license applies to original CourseHub code and documentation. It does not replace
third-party licenses or grant rights to third-party trademarks.

## Geist

- Source: https://github.com/vercel/geist-font
- Copyright 2024 The Geist Project Authors.
- License: SIL Open Font License 1.1; see [public/fonts/OFL.txt](public/fonts/OFL.txt).
- The bundled WOFF2 fonts were converted and subsetted for web use.

## Gravity UI Icons

- Source: https://github.com/gravity-ui/icons
- Copyright (c) 2022 YANDEX LLC.
- License: MIT; see [public/icons/LICENSE.gravity-ui.txt](public/icons/LICENSE.gravity-ui.txt).
- The release audit matched 42 original SVG files to upstream and replaced nine additional icons
  with upstream assets. The local filenames `download.svg` and `monitor.svg` correspond to upstream
  `arrow-down-to-line.svg` and `display.svg`.

## Flag Icons

- Source: https://github.com/lipis/flag-icons
- Copyright (c) 2013 Panayiotis Lipiridis.
- License: MIT; see [public/icons/LICENSE.flag-icons.txt](public/icons/LICENSE.flag-icons.txt).
- Assets: `cn.svg`, `gb.svg`, `ru.svg` (4:3 variants).

## OAuth provider identifiers

The public release uses the Gravity UI `person.svg` asset in the three legacy `logo-github.svg`,
`logo-google.svg` and `logo-yandex.svg` paths. The original provider logo graphics are not included
in these files. Existing filenames are retained for compatibility with the icon registry.

Provider names identify supported integrations, do not imply endorsement and remain subject to
applicable trademark rules. The standalone demo uses mock accounts and does not authenticate with
external OAuth providers.

Deployers configuring real OAuth integrations are responsible for complying with the provider's
current branding and integration requirements.

## Dependencies

Dependencies retain their respective licenses. Preserve the applicable license and notice files
included in resolved packages when distributing builds.

The release audit confirmed MIT license texts for `dom-walk` and `svg-tags`, and Apache-2.0 for the
installed `@impeccable/cli-darwin-arm64` package. Check other platform-specific packages when
distributing them.

Pay particular attention to MPL-2.0 components (including lightningcss and axe-core), CC-BY-4.0 data
(caniuse-lite), and packages with combined or alternative license expressions. Comply with the
applicable terms for the actual components included in each distribution.
