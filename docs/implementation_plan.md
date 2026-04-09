# Teacher App (BlockFlow Local) Implementation Plan

## Goal Description
To develop a local, AI-augmented management tool using a folder-based file system (no database) to automate administrative tasks for high-velocity academic schedules. The app uses a FastAPI backend, localized storage (`Teaching_Vault`), and a split UI between "Lecture Mode" and "Coordinator Mode".

## Architecture Compliance with User Rules
The repository structure will rigorously follow the `user_global` rules:
```text
/Teacher APP
  ├── docs/                        # Architecture, plans, templates (Blueprint.md, Email_templates.md)
  ├── src/                         # Python FastAPI backend + HTML/JS/CSS frontend templates
  ├── data/                        # [IGNORED] Datasets, massive logs, models. /Teaching_Vault will reside here or be explicitly ignored at root.
  ├── scripts/experiments/         # Ollama/Pandas playground scripts
  ├── README.md                    # Dual-environment run instructions
  ├── requirements.txt             # Project dependencies
  └── .gitignore                   # Ignore data/, .venv/, etc.
```

## Proposed Changes

### [Phase 0] Project Scaffolding
- **[NEW] `.gitignore`**: Ensure `data/`, `.venv`, and `Teaching_Vault/` (if placed out of data) are ignored.
- **[NEW] `README.md`**: Contains Windows/Linux instructions and project synthesis.
- **[NEW] `requirements.txt`**: fastapi, uvicorn, pandas, pdfplumber, jinja2.

### [Phase 1] The UI Skeleton (Frontend)
- **[NEW] `src/static/index.html`**: The 4-part grid layout with Tailwind CSS.
- **[NEW] `src/static/app.js`**: Vanilla JS for Mode Toggling, Tab/Accordion interactions, Drop Zone rendering.
- **[NEW] `src/static/style.css`**: Supporting custom styling (glassmorphism/premium modern design per web-app constraints).

### [Phase 2] Data Parsers (Backend)
- **[NEW] `src/main.py`**: FastAPI entry point routing for UI and APIs.
- **[NEW] `src/routers/upload.py`**: API for receiving files.
- **[NEW] `src/services/ollama_parser.py`**: Extractor utilizing local Ollama models.
- **[NEW] `src/services/csv_parser.py`**: Pandas logic.

## Verification Plan
1. **Directory constraints**: `find . -type f -size +50M` and verify Git ignores `data/`.
2. **Setup functionality**: Verify `uv venv` and running `uvicorn src.main:app` successfully serves the frontend layout matching the dual-mode design requirements.
3. **Manual Verification**: Evaluate the index.html layout based on the 4-part structure, drop zones interactability, and context modes (Lecture vs Coordinator).
