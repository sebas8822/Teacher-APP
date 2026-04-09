from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import os
from src.routers import upload, tasks, emails, boe, subjects, ollama_api

app = FastAPI(title="Teacher App: BlockFlow Local")

# Ensure static directory exists
os.makedirs("src/static", exist_ok=True)

# Mount static files correctly
app.mount("/static", StaticFiles(directory="src/static"), name="static")

# Include routers
app.include_router(upload.router, prefix="/api", tags=["Uploads"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["Tasks"])
app.include_router(emails.router, prefix="/api/emails", tags=["Emails"])
app.include_router(boe.router, prefix="/api/boe", tags=["BOE"])
app.include_router(subjects.router, prefix="/api/subjects", tags=["Subjects"])
app.include_router(ollama_api.router, prefix="/api/ollama", tags=["Ollama AI"])

@app.get("/")
async def root():
    return FileResponse("src/static/index.html")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("src.main:app", host="127.0.0.1", port=8000, reload=True)
