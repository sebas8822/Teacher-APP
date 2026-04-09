from fastapi import APIRouter
from src.services.email_engine import get_email_templates

router = APIRouter()

@router.get("/")
async def get_emails():
    templates = get_email_templates()
    return {"templates": templates}
