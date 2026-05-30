---
name: vertical-slice-prototype
description: >
  Guide BAs through creating thin end-to-end prototypes that look and feel like the real application.
  Produces a working vertical slice (UI + API + data) inside an app shell template so stakeholders
  can see and interact with proposed features before committing to full implementation.
  Triggers on: prototype, vertical slice, what would this look like, mock up, proof of concept,
  POC, feasibility, explore idea, build a quick version, show me how it would work, can we try.
triggers: [prototype, vertical slice, what would this look like, mock up, proof of concept, POC, feasibility, explore idea, build a quick version, show me how it would work, can we try]
---

# Vertical Slice Prototype

Create thin end-to-end prototypes for BAs to validate feature ideas. The prototype renders inside
an app shell that mimics the real NextGen application, making it look like the feature already exists.

## When This Triggers

A BA (or anyone) wants to explore whether an idea is viable and what it would look like in the app.
They don't want to write code — they want to describe what they need and see a working result.

## Workflow Overview

```
Phase 1: Brainstorming    → Conversational Q&A with the BA (plain language, no jargon)
Phase 2: Spec Generation  → Compile answers into a structured prototype spec
Phase 3: Code Generation  → Delegate to developer agent to produce the prototype
Phase 4: Delivery         → Present static HTML preview + dev server instructions
Phase 5: Iteration        → BA requests changes, re-run Phase 3 with updated spec
Phase 6: Promote          → Generate a workflow artifact for handoff to dev/QA
```

## Phase 1: Brainstorming

Guide the BA through these questions in plain language. Ask ONE at a time.

### Required Questions

1. **What are you building?**
   > "Tell me about the feature you'd like to explore. What problem does it solve?"

2. **What does the user see and do?**
   > "What information should appear on the page? What can the user enter or click?"

3. **What happens when they take action?**
   > "When the user clicks Save (or submits, or selects something), what should happen?"

4. **Example data**
   > "Can you give me an example of what a real record would look like? (e.g., a sample permit, a sample work order)"

### Configuration Questions (with defaults)

5. **Depth** (default: full)
   > "How deep should this prototype go?
   > - **Just the look** — a picture of how the page would appear (no clicking)
   > - **Look and feel** — you can click buttons and see responses, but data isn't saved
   > - **Full working version** — you can add, edit, and save data (recommended)
   >
   > I'd recommend the full version so you can really test the idea. Sound good?"

6. **Output location** (default: workflow artifact folder)
   > "Where should I save this prototype? Default is the workflow folder. Want a different location?"

7. **UI style** (default: IDS Enterprise web components)
   > "Should this use our standard application components (recommended) or simpler styled elements?"

## Phase 2: Spec Generation

Compile the BA's answers into a structured spec. This is an internal artifact — the BA doesn't need to see it unless they ask.

### Spec Template

```yaml
prototype_name: "<descriptive name>"
description: "<one-line summary>"
layers:
  - ui          # always present
  - api         # if depth is "look and feel" or "full"
  - data        # if depth is "full"
ui_framework: "ids-enterprise-wc"  # or "styled-html"
module_name: "<where this would live in the app>"
tab_name: "<tab label in the app>"

fields:
  - name: "<field_name>"
    type: "<text|number|dropdown|date|checkbox|readonly|grid>"
    label: "<display label>"
    options: []  # for dropdowns
    required: true|false

behaviors:
  - trigger: "<when this happens>"
    action: "<do this>"

sample_data:
  - { field1: "value1", field2: "value2" }
  - { field1: "value3", field2: "value4" }

data_schema:
  table_name: "<TABLE_NAME>"
  columns:
    - name: "<COLUMN_NAME>"
      type: "<VARCHAR|INT|DECIMAL|DATETIME>"
      length: <n>

output_path: "<path to save prototype>"
depth: "full|look-and-feel|look-only"
```

## Phase 3: Code Generation

Delegate to the developer agent with:
- The prototype spec (from Phase 2)
- The app shell template (from `app-shell-template.html` in this skill folder)
- Instructions to produce the following files:

### Output Structure

```
<output_path>/
├── index.html          # Static preview (Phase A output — open in browser)
├── package.json        # Dev server dependencies
├── server.js           # Express server with API routes
├── db.json             # Sample data (used by server)
├── schema.sql          # SQL schema (reference only, not executed)
├── public/
│   └── app.js          # Client-side JavaScript
└── README.md           # Instructions for the BA
```

### Developer Agent Instructions

When invoking the developer agent, include:
- "Generate a vertical slice prototype from this spec"
- "Use the app shell template for the HTML wrapper"
- "The index.html must be self-contained (inline CSS/JS, CDN imports) so it opens without a server"
- "The dev server (server.js) should serve the same UI but with working API endpoints"
- "Pre-populate db.json with the sample data from the spec"
- "Include a README.md with plain-language instructions for running the prototype"

## Phase 4: Delivery

Present the result to the BA:

> "Your prototype is ready! Here's what I created:
>
> **Quick preview:** Open `index.html` in your browser to see how it looks.
>
> **Interactive version:** To test with real data:
> 1. Open a terminal in the prototype folder
> 2. Run `npm install`
> 3. Run `npm start`
> 4. Open `http://localhost:3000` in your browser
>
> Want me to take a screenshot so you can share it with the team?"

If Chrome DevTools MCP is available, open the index.html and capture a screenshot automatically.

## Phase 5: Iteration

After the BA sees the prototype, they may request changes:
- "Can you add a status dropdown?"
- "The grid should show 5 columns instead of 3"
- "Change the calculation to include tax"

When this happens:
1. Update the spec with the requested changes
2. Re-invoke the developer agent with the updated spec
3. Present the updated prototype
4. Repeat until the BA is satisfied

## Phase 6: Promote to Workflow Artifact

When the BA says they're happy with the prototype, offer to promote:

> "Great! Would you like me to create a handoff document? This will include:
> - What the feature does (requirements)
> - What the user sees and can do (acceptance criteria)
> - What data is involved (data model)
> - A link to the working prototype
>
> Developers can use this to implement the real version, and QA can use it to write test cases."

The promotion artifact is saved as a workflow artifact with YAML frontmatter:

```yaml
---
agent: vertical-slice-prototype
workflow_id: <current workflow>
task_id: task-promote-<prototype-name>
status: completed
handoff_to: [developer, qa-engineer]
confidence: high
timestamp: <MM-DD-YYYY HH:MM>
---
```

### Promotion Document Sections

- **Feature Summary** — what it does, who it's for
- **User Stories** — derived from the brainstorming conversation
- **Acceptance Criteria** — derived from behaviors and sample data
- **Data Model** — table/column definitions from the spec
- **UI Specification** — fields, layout, interactions
- **Prototype Location** — path to the working prototype
- **Screenshot** — embedded if captured

## Constraints

- **No jargon with the BA.** Use plain language throughout. "API" becomes "the part that handles saving." "Schema" becomes "what the data looks like."
- **One question at a time.** Don't overwhelm.
- **Default to full depth.** But respect the BA's choice if they want less.
- **Always ask about output location.** Don't assume.
- **Prototype is disposable.** It's not production code. Optimize for speed and clarity, not maintainability.
- **IDS components by default.** Fall back to styled HTML only if the BA explicitly asks or IDS CDN is unavailable.

## App Shell Template

The app shell template (`app-shell-template.html`) provides the NextGen look:
- IDS header with module name
- Tab bar with configurable tab labels
- Content area where the prototype renders
- Action bar (Save/Cancel buttons)

The developer agent injects the prototype's fields and logic into the content area.

## What This Skill Does NOT Do

- Deploy prototypes to a server (local only)
- Create multi-page applications (one page per slice)
- Implement authentication or roles
- Write production-quality code (it's a prototype)
- Replace the brainstorming skill (it uses brainstorming principles but is focused on producing a tangible output)
