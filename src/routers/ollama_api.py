from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from src.services.ollama_parser import parse_staff_text

router = APIRouter()

class StaffParseRequest(BaseModel):
    text: str
    model: str = "qwen3:8b"

@router.post("/parse-staff")
async def parse_staff(request: StaffParseRequest):
    if not request.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty.")
        
    try:
        # Pass the model from the request (could be "qwen3:8b" if the user has that alias)
        result = parse_staff_text(request.text, request.model)
        
        # If the model fails or returns nothing, we return the parsed empty list
        return {"status": "success", "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
