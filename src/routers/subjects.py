import os
import json
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter()

BASE_DIR = "Teaching_Vault"

class SubjectCreate(BaseModel):
    code: str
    name: str
    year: str = "2026"
    block: str = "Block_1"


class CoordinationPayload(BaseModel):
    year: str = "2026"
    block: str = "Block_1"
    staff: list[dict] = []
    paste_text: str = ""
    input_collapsed: bool = False


def _subject_path(year: str, block: str, subject_code: str) -> str:
    block_dir = block.replace(" ", "_")
    return os.path.join(BASE_DIR, year, block_dir, subject_code)

@router.get("/")
async def get_subjects(year: str = "2026", block: str = "Block_1"):
    path = os.path.join(BASE_DIR, year, block)
    if not os.path.exists(path):
        return {"subjects": []}
    
    subjects = []
    for item in os.listdir(path):
        subject_path = os.path.join(path, item)
        if os.path.isdir(subject_path):
            code = item
            name = item
            # Look for metadata file
            meta_path = os.path.join(subject_path, "metadata.json")
            if os.path.exists(meta_path):
                with open(meta_path, "r", encoding="utf-8") as f:
                    try:
                        data = json.load(f)
                        name = data.get("name", item)
                    except:
                        pass
            subjects.append({"code": code, "name": name})
    return {"subjects": sorted(subjects, key=lambda x: x['code'])}

@router.post("/")
async def create_subject(subject: SubjectCreate):
    # Ensure block format matches (e.g., 'Block 1' -> 'Block_1')
    path = _subject_path(subject.year, subject.block, subject.code)
    
    try:
        os.makedirs(os.path.join(path, "source"), exist_ok=True)
        os.makedirs(os.path.join(path, "data"), exist_ok=True)
        os.makedirs(os.path.join(path, "tasks"), exist_ok=True)
        
        # Save metadata
        meta_path = os.path.join(path, "metadata.json")
        with open(meta_path, "w", encoding="utf-8") as f:
            json.dump({"code": subject.code, "name": subject.name}, f, indent=4)
            
        return {"status": "success", "message": f"Subject {subject.code} created.", "data": {"code": subject.code, "name": subject.name}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{subject_code}/coordination")
async def get_coordination(subject_code: str, year: str = "2026", block: str = "Block_1"):
    path = _subject_path(year, block, subject_code)
    file_path = os.path.join(path, "data", "coordination.json")

    if not os.path.exists(file_path):
        return {"staff": [], "paste_text": "", "input_collapsed": False}

    try:
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        return {
            "staff": data.get("staff", []),
            "paste_text": data.get("paste_text", ""),
            "input_collapsed": bool(data.get("input_collapsed", False)),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{subject_code}/coordination")
async def save_coordination(subject_code: str, payload: CoordinationPayload):
    path = _subject_path(payload.year, payload.block, subject_code)
    data_dir = os.path.join(path, "data")
    file_path = os.path.join(data_dir, "coordination.json")

    try:
        os.makedirs(data_dir, exist_ok=True)
        with open(file_path, "w", encoding="utf-8") as f:
            json.dump(
                {
                    "staff": payload.staff,
                    "paste_text": payload.paste_text,
                    "input_collapsed": payload.input_collapsed,
                },
                f,
                indent=4,
            )
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
