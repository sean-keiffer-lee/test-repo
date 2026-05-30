# Vertical Slice Prototype

A skill for creating quick, working prototypes that look like they're part of the real application.

## Who Is This For?

Business Analysts who want to:
- See if a feature idea is viable before committing development resources
- Show stakeholders what a proposed feature would look like
- Test interactions and data flow without waiting for a full implementation

## How To Use

Just describe what you want to build. For example:

> "I want to prototype a permit fee calculator that shows fees based on permit type and square footage"

> "Can you show me what a new inspection scheduling page would look like?"

> "Build a quick version of a parts reorder dashboard"

The system will ask you a few questions about what you need, then generate a working prototype.

## What You Get

1. **A preview file** (`index.html`) — open it in your browser to see how the page looks inside the app
2. **A working version** — run `npm install && npm start` to test with real data saving
3. **A screenshot** — shareable image for Confluence/Slack/email
4. **A handoff document** (optional) — requirements + acceptance criteria for developers and QA

## Requirements

- Node.js installed (for the interactive version)
- A modern browser (Chrome or Edge)

## Folder Structure

Each prototype is saved in its own folder:

```
prototype-folder/
├── index.html      ← Open this to see the preview
├── package.json    ← Dependencies for the dev server
├── server.js       ← Local server with working API
├── db.json         ← Sample data
├── schema.sql      ← Database schema reference
├── public/
│   └── app.js      ← Client-side logic
└── README.md       ← Setup instructions
```

## Tips

- Start simple. You can always ask for changes after seeing the first version.
- Provide example data — it makes the prototype much more realistic.
- If you're not sure about field types or layouts, just describe what you want in plain language.
