from fastapi import APIRouter, UploadFile, File
import shutil
import os
from src.services.csv_parser import parse_students_csv, parse_coordination_csv
from src.services.ollama_parser import extract_outline_pdf

router = APIRouter()

# Base storage Vault
VAULT_DIR = "data/Teaching_Vault/2026/Block_1/BISY2009/source"
os.makedirs(VAULT_DIR, exist_ok=True)

@router.post("/upload/students")
async def upload_students_csv(file: UploadFile = File(...)):
    file_path = os.path.join(VAULT_DIR, file.filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Process
    with open(file_path, "rb") as f:
        data = parse_students_csv(f.read())
        
    return {"status": "success", "filename": file.filename, "records": len(data), "message": "Students processed"}

@router.post("/upload/outline")
async def upload_subject_outline(file: UploadFile = File(...)):
    file_path = os.path.join(VAULT_DIR, file.filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    extracted_data = extract_outline_pdf(file_path)
    return {"status": "success", "filename": file.filename, "data": extracted_data, "message": "Outline parsed details"}

@router.post("/upload/coordination")
async def upload_coordination_csv(file: UploadFile = File(...)):
    file_path = os.path.join(VAULT_DIR, file.filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    with open(file_path, "rb") as f:
        data = parse_coordination_csv(f.read())
        
    return {"status": "success", "filename": file.filename, "records": len(data), "message": "Coordination data processed"}

@router.post("/upload/boe")
async def upload_boe_grades(file: UploadFile = File(...)):
    file_path = os.path.join(VAULT_DIR, file.filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # In full version, process grades to return chart stats
    return {"status": "success", "filename": file.filename, "message": "Grades extracted"}
