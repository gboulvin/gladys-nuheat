# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-13

### Added

- First version of the NuHeat integration: NuHeat Signature underfloor heating thermostats through the NuHeat cloud (MyNuHeat account): temperature, target temperature, mode (schedule, temporary or permanent hold) and heating state.
- Scene triggers (thermostat offline, heating started or stopped), scene actions (set the target, resume the schedule, refresh) and a dashboard widget.
- Manifest texts and documentation in English, French, German and Spanish; cover image.

### Changed

- Updated `@gladysassistant/integration-sdk` to its latest version (0.16.1, already the one of the template).

### Removed

- The demo devices, weather provider, scene entries and widget of the template.

[Unreleased]: https://github.com/gboulvin/gladys-nuheat/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-nuheat/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-nuheat/releases/tag/v1.1.0
