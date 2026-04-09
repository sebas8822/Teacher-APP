import json
import os

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from src.services.boe_parser import analyze_boe_files

router = APIRouter()

BASE_DIR = "Teaching_Vault"


def _subject_data_dir(year: str, block: str, subject_code: str) -> str:
    block_dir = block.replace(" ", "_")
    return os.path.join(BASE_DIR, year, block_dir, subject_code, "data")


def _boe_uploads_dir(year: str, block: str, subject_code: str) -> str:
    return os.path.join(_subject_data_dir(year, block, subject_code), "boe_uploads")


def _fallback_upload_path(filename: str) -> str | None:
    if not filename:
        return None

    candidates = [
        os.path.join(os.getcwd(), filename),
        os.path.join("data", filename),
        os.path.join("Teaching_Vault", filename),
    ]
    for candidate in candidates:
        if os.path.exists(candidate):
            return candidate
    return None


@router.get("/")
async def get_boe_stats(year: str = "2026", block: str = "Block_1", subject_code: str = ""):
    if not subject_code:
        return {"overall": None, "groups": [], "files": []}

    file_path = os.path.join(_subject_data_dir(year, block, subject_code), "boe_stats.json")
    if not os.path.exists(file_path):
        return {"overall": None, "groups": [], "files": []}

    try:
        with open(file_path, "r", encoding="utf-8") as saved_file:
            return json.load(saved_file)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/analyze")
async def analyze_boe_uploads(
    files: list[UploadFile] | None = File(default=None),
    assignments: str = Form(...),
    year: str = Form("2026"),
    block: str = Form("Block_1"),
    subject_code: str = Form(""),
):
    try:
        parsed_assignments = json.loads(assignments)
        if not isinstance(parsed_assignments, list):
            raise ValueError("Assignments payload must be a list.")

        file_payloads = []
        uploads_dir = _boe_uploads_dir(year, block, subject_code) if subject_code else ""
        if uploads_dir:
            os.makedirs(uploads_dir, exist_ok=True)

        for upload in files or []:
            content = await upload.read()
            file_payloads.append({"filename": upload.filename, "content": content})
            if uploads_dir and upload.filename:
                with open(os.path.join(uploads_dir, upload.filename), "wb") as saved_upload:
                    saved_upload.write(content)

        normalized_assignments = []
        for item in parsed_assignments:
            filename = item.get("filename", "")
            assignment_label = item.get("assignment_label") or item.get("group") or ""
            if filename and assignment_label:
                normalized_assignments.append(
                    {
                        "filename": filename,
                        "assignment_label": assignment_label,
                    }
                )

        if not normalized_assignments:
            raise ValueError("No BOE file assignments were provided.")

        if uploads_dir:
            for assignment in normalized_assignments:
                filename = assignment["filename"]
                if any(item["filename"] == filename for item in file_payloads):
                    continue
                saved_path = os.path.join(uploads_dir, filename)
                if os.path.exists(saved_path):
                    with open(saved_path, "rb") as saved_upload:
                        file_payloads.append({"filename": filename, "content": saved_upload.read()})
                else:
                    fallback_path = _fallback_upload_path(filename)
                    if fallback_path:
                        with open(fallback_path, "rb") as fallback_upload:
                            content = fallback_upload.read()
                        file_payloads.append({"filename": filename, "content": content})
                        with open(saved_path, "wb") as saved_upload:
                            saved_upload.write(content)

        available_filenames = {item["filename"] for item in file_payloads}
        missing_filenames = [item["filename"] for item in normalized_assignments if item["filename"] not in available_filenames]
        if missing_filenames:
            raise ValueError(f"Missing uploaded BOE files: {', '.join(missing_filenames)}")

        analysis = analyze_boe_files(normalized_assignments, file_payloads)

        if subject_code:
            data_dir = _subject_data_dir(year, block, subject_code)
            os.makedirs(data_dir, exist_ok=True)
            file_path = os.path.join(data_dir, "boe_stats.json")
            with open(file_path, "w", encoding="utf-8") as saved_file:
                json.dump(analysis, saved_file, indent=4)

        return analysis
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
