---
title: "Building a small agent, one tool at a time"
date: "2026-09-13"
summary: "An example post about keeping an agent simple: a clear task, a few tools, and a visible result."
draft: true
---

This is a **sample post** to preview this blog’s layout. The examples below are illustrative, not a report of a shipped project or measured results.

## Start with one useful task

An agent does not need a dozen integrations to be useful. A good first task might be: read a small codebase, find a configuration setting, and explain where it is used.

That task has a clear boundary. The agent can inspect files, search for references, and return an answer with file paths. You can check whether it found the right places.

> Start with an outcome you can verify. Add complexity when a real task needs it.

## Give it a small toolbox

For a first version, three read-only tools are enough:

- **Glob** finds files by name or pattern.
- **Grep** searches their contents.
- **Read** opens the relevant sections.

Editing files can come later, once the agent reliably understands what it is looking at.

| Tool | Example input | Useful result |
| --- | --- | --- |
| Glob | `**/*.py` | Python file paths |
| Grep | `DATABASE_URL` | Matching lines and locations |
| Read | `config.py` | The configuration source |

## Make the loop easy to follow

Here is a deliberately small Python sketch. The model and tool functions are placeholders; this shows the flow rather than a runnable SDK integration.

```python
def run_agent(task, model, tools, max_steps=8):
    history = [{"role": "user", "content": task}]

    for _ in range(max_steps):
        action = model.choose_action(history)

        if action.kind == "answer":
            return action.text

        result = tools.execute(action.name, action.arguments)
        history.append({
            "tool": action.name,
            "result": result,
        })

    return "Step limit reached. Review the tool results."
```

The step limit gives the loop a stopping point. In a working implementation, tool validation, errors, and the model’s message format need explicit handling too.

## Keep the result visible

A useful answer should tell you what was found and where. “The setting appears in `config.py` and is read by `server.py`” is much easier to check than a vague claim that the repository was analyzed.

The same idea applies to a project page: show the project’s identity, describe its purpose briefly, and provide a direct link.

![Glaz Market owl logo](../../static/img/glaz-logo.png)

*The Glaz Market logo, included here to demonstrate an image inside an article.*

## A small checklist before adding more

1. Can the agent complete the intended task?
2. Does its answer point to evidence?
3. Does it stop when it cannot make progress?
4. Can you understand a failed run from its tool results?

For another small project, I would use the same starting point: one task, a few tools, and a result that is easy to inspect.

---

You can find my projects on [GitHub](https://github.com/YSMsimon), or [return to the blog](../).
