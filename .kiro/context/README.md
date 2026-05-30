# Context Folder

Drop files here to provide additional context to the orchestrator and agents.

## Purpose

This folder is for **user-supplied reference material** — anything that helps agents understand your project, domain, or current task better.

## What to put here

- Requirements documents, specs, or briefs
- Architecture diagrams or design notes
- API schemas (OpenAPI, GraphQL, Protobuf)
- Log files or error outputs for investigation
- Screenshots or recordings (referenced by path)
- Domain-specific reference material
- Configuration files relevant to a task

## How it works

- The orchestrator scans this folder at session start and when routing tasks
- Files are attached as context to agents when relevant (keyword/filename matching)
- Subfolders are supported for organization (e.g., `context/logs/`, `context/specs/`)
- Files here are **never modified or deleted** by agents — this is your space

## Naming tips

Use descriptive filenames so agents can match them to tasks:
- `gis-sync-error-log-2026-05-20.txt` → picked up for GIS-related investigations
- `batch-manager-architecture.md` → picked up for batch processing tasks
- `api-spec-v2.yaml` → picked up for implementation tasks

## vs `.kiro/workflow/`

| | `context/` | `workflow/` |
|---|---|---|
| **Owner** | You (the user) | Agents (orchestrator) |
| **Purpose** | Input reference material | Task tracking & output artifacts |
| **Modified by agents** | Never | Yes (manifests, findings, handoffs) |
| **Lifecycle** | Persistent until you remove it | Auto-cleaned after TTL |
