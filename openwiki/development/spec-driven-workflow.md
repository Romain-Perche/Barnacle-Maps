---
type: workflow
title: Spec-driven development workflow
description: How features of Barnacle Maps are specified, planned, tested and built by the AI software factory, the Claude Code skills in the repo, and where each feature's artifacts live.
tags: [workflow, factory, claude-code, process]
verified:
  - by: openwiki/0.9.0
    at: 2026-11-16T15:57:49.174Z
sources: []
generated: { by: "claude-code", at: "2026-11-16T15:57:49.174Z" }
---

# Spec-driven development workflow

Features are built by the AI software factory, which runs outside this repo: one Linear issue per feature, on a branch named after the issue (for example `factory/sf-91-beautiful-mouse`). The factory writes each feature's design documents in `specs/<branch name after its last "/">/`, and its agents use the skills in `.claude/skills/`. The repo has no Spec Kit setup.

## Steps

1. **Specify** writes `spec.md`: user stories with acceptance scenarios, edge cases, functional requirements (`FR-…`), success criteria (`SC-…`) and the answers people gave to its questions. When the look of a change is open, it shows UI design options (`design-options.html`).
2. **Plan** writes `plan.md` and `tasks.md`, and `dependencies.json` (the new dependencies the feature adds). A person approves the plan, unless the task is easy.
3. **Build** writes the code and the tests, then the factory runs lint, the tests and the security scanners.
4. **AI review** checks every scenario of the spec in the running app and reviews the code. A **security review** follows.
5. **Update docs** refreshes this wiki, the data flow diagram and the SBOM before the pull request.

## Skills (`.claude/skills/`)

| Skill | What it does |
| --- | --- |
| `visual-briefing` | Presents findings, plans or summaries for fast reading. |
| `ponytail` | Pushes toward the simplest solution that works. |
| `test-recipe` | Left from an earlier factory version: the factory now keeps these test environment rules in its own prompts. |

## Feature artifacts (`specs/<branch>/`)

- `spec.md`: what the feature changes for users and why (see Steps).
- `plan.md`: how to build it. `tasks.md`: the ordered task list Build follows, including its tests.
- `dependencies.json`: new dependencies the feature adds (an empty list when there are none).
- `design-options.html`: UI design options shown to the human, when there were any.
- Older features may also have `research.md`, `data-model.md`, `contracts/`, `quickstart.md` and `checklists/requirements.md`, written by earlier versions of the factory.

The tests a feature brings land in `test/` (Node unit tests) and `tests/ai/` (AI-run browser scenarios, one file per user story). See [Testing](../testing/testing.md).
