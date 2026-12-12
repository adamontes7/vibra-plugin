# Changelog

All notable changes to the Vibra plugin are recorded here. Versions follow
[Semantic Versioning](https://semver.org). Bump `version` in
`.claude-plugin/plugin.json` with every release, because Claude Code pins
installs to it.

## [Unreleased]

## [0.1.0] - 2026-12-12

### Added
- Claude Code plugin `vibra` and marketplace `vibra` in one repo.
- Remote MCP server `vibra` at `https://vibra.dev/api/mcp`, with the
  `VIBRA_MCP_URL` override for local and preview servers.
- Placeholder skills `vibra-brand-sound`, `vibra-sound-audit` and
  `vibra-sound-implement`. They trigger on the right requests and say the
  workflow is not released yet, instead of improvising sound code.
- Skills lint (`scripts/lint-skills.mjs`) and CI running it with
  `claude plugin validate .`.
