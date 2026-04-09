# Teacher App: BlockFlow Local

## Project Synthesis
BlockFlow Local is an AI-augmented management tool using a folder-based file system (no database) to automate administrative tasks for high-velocity academic schedules (8-block models). The application offers a clean dual-mode interface (Lecture Mode vs. Coordinator Mode) to intuitively direct and manage class schedules, student management workflows, and official BOE preparations.

## Maintenance
If you import a new package anywhere in the source code, you MUST update the `requirements.txt` immediately. Do not leave this README outdated; if the run commands change, adapt them accordingly in the same commit.

## Dual-Environment Instructions

**Important:** Ensure your terminal is at the project root (`Teacher APP`) before running these commands.

### 🪟 Windows (PowerShell)
1. **Create Environment:** `uv venv`
2. **Activate:** `.\.venv\Scripts\activate`
3. **Install Dependencies:** `uv pip install -r requirements.txt`
4. **Run Server:** `uvicorn src.main:app --reload`
5. **Open App:** Navigate to [http://127.0.0.1:8000](http://127.0.0.1:8000) in your browser.

### 🐧 Linux (WSL/Bash)
1. **Create Environment:** `uv venv`
2. **Activate:** `source .venv/bin/activate`
3. **Install Dependencies:** `uv pip install -r requirements.txt`
4. **Run Server:** `uvicorn src.main:app --reload`
5. **Open App:** Navigate to [http://127.0.0.1:8000](http://127.0.0.1:8000) in your browser.

## Dependencies
- `fastapi`: Web framework.
- `uvicorn`: ASGI server.
- `pandas`: Data extraction from CSV/Spreadsheets.
- `pdfplumber`: PDF parsing to extract texts.
- `jinja2`: Template engine for the UI and Email construction.
- `python-multipart`: Form data processing for FastAPI.
