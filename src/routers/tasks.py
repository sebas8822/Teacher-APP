from fastapi import APIRouter
from src.services.task_engine import generate_tasks_from_outline

router = APIRouter()

@router.get("/")
async def get_tasks():
    # In a full run, we would dynamically open:
    # `data/Teaching_Vault/2026/Block_1/BISY2009/data/outline.json`
    
    mock_outline = {
        "assessments": [
            {"name": "Assessment 1 (Portfolios)", "weight": "20%", "due": "Week 2"},
            {"name": "A2 Quiz", "weight": "30%", "due": "Week 3"},
            {"name": "A3 Report", "weight": "50%", "due": "Week 4"}
        ]
    }
    tasks = generate_tasks_from_outline(mock_outline)
    return {"tasks": tasks}
