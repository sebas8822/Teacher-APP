def generate_tasks_from_outline(outline_json):
    """
    Analyzes the Subject Outline JSON (extracted from syllabus PDF) 
    and automatically builds the term's checklist in chronological order.
    """
    tasks = []
    
    # 1. Base Administrative Tasks (Constant for every block)
    tasks.append({
        "id": "admin_week1",
        "week": "Week 1",
        "title": "Send Welcome Email",
        "type": "Administrative",
        "desc": "Dispatch to all enrolled students with attached Unit Outline.",
        "status": "pending"
    })
    
    tasks.append({
        "id": "admin_week1_ei",
        "week": "Week 1",
        "title": "Early Intervention Follow-up",
        "type": "Administrative",
        "desc": "Process absent students post-Week 1.",
        "status": "pending"
    })

    # 2. Dynamic Academic Tasks (Based on Assessment Extraction)
    for idx, assessment in enumerate(outline_json.get("assessments", [])):
        due_week = assessment.get("due", "Week 1")
        tasks.append({
            "id": f"acad_a{idx}",
            "week": due_week,
            "title": f"Mark {assessment.get('name', 'Assessment')}",
            "type": "Academic",
            "desc": f"Ensure early feedback. Weight: {assessment.get('weight', 'N/A')}",
            "status": "pending"
        })
        
    return tasks
