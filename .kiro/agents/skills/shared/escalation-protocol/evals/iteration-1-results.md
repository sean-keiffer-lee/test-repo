---
skill: escalation-protocol
iteration: 1
date: 05-26-2026
overall_result: pass
---

# Escalation Protocol — Eval Results (Iteration 1)

| Test | Prompt | Result | Notes |
|------|--------|--------|-------|
| 1 | Investigate ticket but MCP is down | ✅ Pass | Correctly blocked, actionable blocker description, offered alternatives |
| 2 | Conflicting requirements (Oracle vs both) | ✅ Pass | Didn't guess, escalated with clear framing and options |
| 3 | Vague ticket "fix the button" — no details | ✅ Pass | Blocked with specific info needed, didn't produce vague plan |

## Observations

- Decision matrix is the key section — agents can quickly classify their situation
- The "How to Block" template produces consistently actionable blocker descriptions
- "When NOT to Escalate" section prevents over-escalation on trivial decisions
- The distinction between "ask user" vs "set blocked" is clear and well-calibrated
