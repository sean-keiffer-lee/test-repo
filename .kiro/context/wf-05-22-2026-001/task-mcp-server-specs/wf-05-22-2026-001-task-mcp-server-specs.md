---
agent: solution-architect
workflow_id: wf-05-22-2026-001
task_id: task-mcp-server-specs
status: completed
confidence: high
timestamp: 05-26-2026 19:00
---

# MCP Server Specifications — GitLab and SumoLogic

## Summary

Specifications for two new MCP servers required to satisfy HPS-140554: GitLab (for repo/PR/pipeline integration) and SumoLogic (for log analysis). These specs define the tools each server should expose, authentication requirements, and integration with the workflow.

---

## GitLab MCP Server

### Purpose

Enables agents to interact with GitLab repositories, merge requests, and CI pipelines. Critical for the developer agent (PR creation), security-reviewer (PR review automation), and orchestrator (pipeline status checks).

### Authentication

- **Method:** Personal Access Token (PAT) or OAuth
- **Scopes Required:** `read_repository`, `write_repository`, `api`, `read_user`
- **Storage:** Environment variable (`GITLAB_TOKEN`), never committed
- **Per-instance:** Workspace-level config in `.kiro/settings/mcp.json`

### Required Tools

#### Repository Operations

| Tool | Purpose | Inputs | Outputs |
|------|---------|--------|---------|
| `get_repo_info` | Fetch repo metadata | `project_id` or `path_with_namespace` | Description, default branch, languages |
| `list_branches` | List branches | `project_id`, optional filter | Branch names + last commit info |
| `get_file_content` | Read a file at a specific ref | `project_id`, `file_path`, `ref` | File content + metadata |
| `search_code` | Search across repo | `project_id`, `query`, `scope` | Matching files with line context |
| `get_commit` | Fetch commit details | `project_id`, `sha` | Commit message, author, diff stats |

#### Merge Request Operations

| Tool | Purpose | Inputs | Outputs |
|------|---------|--------|---------|
| `create_merge_request` | Create MR draft | `project_id`, `source_branch`, `target_branch`, `title`, `description` | MR ID, URL |
| `get_merge_request` | Fetch MR details | `project_id`, `mr_iid` | Title, description, status, diff |
| `list_merge_requests` | List MRs | `project_id`, optional state filter | List of MRs with metadata |
| `add_mr_comment` | Add review comment | `project_id`, `mr_iid`, `body`, optional `file`+`line` | Comment ID |
| `get_mr_changes` | Get the diff | `project_id`, `mr_iid` | List of changed files + diffs |

#### Pipeline Operations

| Tool | Purpose | Inputs | Outputs |
|------|---------|--------|---------|
| `get_pipeline_status` | Latest pipeline state | `project_id`, `ref` | Status (success/failed/running), URL |
| `get_pipeline_jobs` | Job list for a pipeline | `project_id`, `pipeline_id` | Job names, statuses, durations |
| `get_job_log` | Fetch job log | `project_id`, `job_id` | Log content (truncated if large) |
| `trigger_pipeline` | Manually trigger pipeline | `project_id`, `ref`, optional variables | Pipeline ID, URL |

#### Issue Operations (optional — Jira is primary)

| Tool | Purpose | Inputs | Outputs |
|------|---------|--------|---------|
| `list_issues` | GitLab native issues | `project_id`, optional filters | Issue list |

### Integration with Workflow

**Orchestrator pre-fetch pattern:**
```
1. mcp_gitlab_get_repo_info(project_id)
2. For PR-related tasks: mcp_gitlab_get_mr_changes(project_id, mr_iid)
3. Pass results to developer/security-reviewer in sub-agent prompt
```

**Skills that use this MCP:**
- `code-fix-generation` (developer) — uses `create_merge_request` after generating fixes
- `comprehensive-review` (security-reviewer) — uses `get_mr_changes` and `add_mr_comment`

### Status Check

The server should expose a `Status` tool that returns `OK` when authenticated and reachable. Used by orchestrator to gracefully skip GitLab operations when unavailable.

---

## SumoLogic MCP Server

### Purpose

Enables the log-analyst agent to query SumoLogic logs, identify error patterns, and correlate runtime issues with code modules.

### Authentication

- **Method:** SumoLogic Access ID + Access Key
- **Storage:** Environment variables (`SUMOLOGIC_ACCESS_ID`, `SUMOLOGIC_ACCESS_KEY`)
- **Per-instance:** Workspace-level config

### Required Tools

#### Query Operations

| Tool | Purpose | Inputs | Outputs |
|------|---------|--------|---------|
| `search_logs` | Run a SumoLogic search query | `query` (SumoLogic search syntax), `from`, `to`, optional `limit` | Log records matching the query |
| `get_query_status` | Check async query progress | `job_id` | Status, % complete, results URL |
| `get_query_results` | Fetch results from completed job | `job_id`, optional `offset`, `limit` | Page of results |

#### Aggregation Operations

| Tool | Purpose | Inputs | Outputs |
|------|---------|--------|---------|
| `count_by_field` | Group and count | `query`, `from`, `to`, `group_by_field` | Counts per field value |
| `time_series` | Errors over time | `query`, `from`, `to`, `interval` | Time-bucketed counts |
| `top_errors` | Top error messages | `from`, `to`, optional service filter | Ranked list of error messages with counts |

#### Pattern Detection

| Tool | Purpose | Inputs | Outputs |
|------|---------|--------|---------|
| `detect_anomalies` | Find error rate spikes | `query`, `from`, `to`, baseline period | Anomaly windows with severity |
| `correlate_with_deployment` | Match errors to deploys | `from`, `to`, optional service | Errors mapped to deploy events |

#### Metadata Operations

| Tool | Purpose | Inputs | Outputs |
|------|---------|--------|---------|
| `list_collectors` | Available log sources | none | List of collectors/sources |
| `list_indices` | Available indices | none | List of partition names |

### Integration with Workflow

**Orchestrator pre-fetch pattern:**
```
1. User asks: "What's causing the 500 errors in prod?"
2. mcp_sumologic_top_errors(from=24h ago, to=now, service=prod)
3. mcp_sumologic_time_series(query="error", from=7d ago, to=now, interval=1h) → identify spike
4. mcp_sumologic_correlate_with_deployment(from=spike start, to=now)
5. Pass results to log-analyst in sub-agent prompt
```

**Agent that uses this MCP:** log-analyst (primary)

**Skill suggestions for log-analyst:**
- `error-pattern-detection` — common error pattern recognition
- `deployment-correlation` — workflow for matching errors to deploys
- `code-module-mapping` — map stack traces to source files

### Query Examples

```
# Top errors in last hour
_sourceCategory=prod
| where _level = "ERROR"
| count by _message
| sort by _count desc
| limit 20

# Error rate over last 7 days, hourly
_sourceCategory=prod _level=ERROR
| timeslice 1h
| count by _timeslice

# Errors specific to a tenant
_sourceCategory=prod tenantId="abc123" _level=ERROR
```

### Status Check

Expose a `Status` tool. Returns `OK` when authenticated and queries can be issued. Used by orchestrator for graceful degradation.

---

## Implementation Considerations

### Both Servers

- **Rate limiting:** GitLab and SumoLogic have rate limits. The MCP server should respect them (queue requests, expose limits in errors).
- **Pagination:** Both APIs paginate. The MCP should handle paging transparently for small result sets, expose pagination tokens for large ones.
- **Error handling:** Don't crash on auth failures — return structured errors the orchestrator can interpret.
- **Caching:** Repo metadata, pipeline status can be cached briefly (1-5 min TTL) to reduce API calls.
- **Logging:** MCP server logs should NOT include access tokens or PII.

### GitLab-Specific

- Support both `gitlab.com` and self-hosted GitLab instances (configurable base URL)
- Support both PAT and OAuth (OAuth for shared team setups, PAT for individual)
- File operations should work with binary files (return base64 if needed)

### SumoLogic-Specific

- Query timeouts can be long (30s+). Use async query pattern with `get_query_status` polling.
- Result sets can be huge — always default to a reasonable limit (1000 records)
- Time ranges should support relative (`-24h`) and absolute (`2026-05-26T00:00:00`) formats

---

## Configuration

### `.kiro/settings/mcp.json` (workspace)

```json
{
  "mcpServers": {
    "gitlab": {
      "command": "uvx",
      "args": ["mcp-server-gitlab"],
      "env": {
        "GITLAB_URL": "https://gitlab.example.com",
        "GITLAB_TOKEN": "${env:GITLAB_TOKEN}"
      },
      "disabled": false,
      "autoApprove": [
        "get_repo_info",
        "list_branches",
        "get_file_content",
        "search_code",
        "get_pipeline_status",
        "get_mr_changes"
      ]
    },
    "sumologic": {
      "command": "uvx",
      "args": ["mcp-server-sumologic"],
      "env": {
        "SUMOLOGIC_ACCESS_ID": "${env:SUMOLOGIC_ACCESS_ID}",
        "SUMOLOGIC_ACCESS_KEY": "${env:SUMOLOGIC_ACCESS_KEY}"
      },
      "disabled": false,
      "autoApprove": [
        "search_logs",
        "count_by_field",
        "time_series",
        "top_errors"
      ]
    }
  }
}
```

Write operations (create_merge_request, add_mr_comment, trigger_pipeline) should NOT be in autoApprove — require user confirmation.

---

## Open Questions

1. **Build vs. adopt:** Are there existing GitLab/SumoLogic MCP servers to use, or do we build them?
2. **Hosting:** If we build them, do they run locally (per-developer) or as a shared service?
3. **Auth strategy:** Per-developer PATs (simple but high-touch) or shared service account (centralized but riskier)?
4. **Write operation safety:** Should we require human confirmation in the workflow even when MCP autoApproves a write tool?

These should be resolved before implementation begins.

---

## Recommendations

1. **Start with read-only operations.** Build/configure read tools first, validate with the log-analyst agent, then add write tools.
2. **Test with a single project.** Don't roll out org-wide until the integration is proven on one repo and one log source.
3. **Document escape hatches.** When MCP fails, the workflow should still work via file system tools and Jira MCP. Document the degraded-mode operation.
4. **Plan for evolution.** New tools will be needed (e.g., metrics, alerts) — design the MCP server interface to be extensible.
