import os
import re

def get_email_templates():
    """
    Parses the Markdown file containing all the email templates and returns them as a structured dictionary list.
    """
    template_path = "docs/Email_templates.md"
    if not os.path.exists(template_path):
        return []
        
    with open(template_path, "r", encoding="utf-8") as f:
        content = f.read()
        
    templates = []
    # Split markdown by H2 Headers (which denote individual email templates according to your markdown schema)
    sections = re.split(r'\n##\s+', content)
    
    for section in sections[1:]: # Skip the first matched item which is usually the title '# 💼Admin Email'
        lines = section.split('\n')
        if not lines:
            continue
            
        title = lines[0].strip()
        body = '\n'.join(lines[1:]).strip()
        
        # Categorize loosely
        category = "Administrative"
        if "Marking" in title or "Quiz" in title or "Moderation" in title:
            category = "Academic"
            
        templates.append({
            "title": title,
            "body": body,
            "category": category
        })
        
    return templates
