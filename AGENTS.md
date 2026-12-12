# AGENTS.md - Neon Maze

Read [README.md](README.md) before changing the project. Preserve its architecture, backend security boundaries, and acceptance criteria. This update only defines the execution workflow.

## Windows and server execution (Hil's decision, 2026-10-28)

- This decision supersedes earlier PowerShell recommendations, including examples in related documents.
- Do not execute commands, scripts, diagnostics, or changes through PowerShell. Its only permitted use in this workflow is opening an interactive SSH session, without an appended remote command.
- After connecting, execute server commands inside that session's Linux shell, in short, readable, verifiable steps, subject to project approvals.
- Do not initiate server operations from Windows through `ssh host "command"`, command chains, pipelines, wrapper scripts, or encoded payloads (for example, Base64 followed by `exec`). Another local interpreter does not bypass this rule.
- Read and edit local files through direct file tools, without PowerShell. Present any specific need for local Windows execution separately to Hil before executing.
- Tool or environment failures do not authorize replacing this workflow with Windows-initiated remote execution. Report the limitation and preserve existing protections.
