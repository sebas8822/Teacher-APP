import pdfplumber
import requests
import json
import re

EMAIL_RE = re.compile(r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b", re.IGNORECASE)
PHONE_RE = re.compile(r"\(?\b0\d{3}\)?[\s-]?\d{3}[\s-]?\d{3,4}\b")
GROUP_RE = re.compile(r"(?i)\b(group(?!s\b)\s*[A-Za-z0-9]+(?:\s+[A-Za-z0-9]+)*)\s*:")
STAFF_LIST_KEYS = ("staff", "lecturers", "teachers", "assignments", "records", "data")

def extract_outline_pdf(file_path: str):
    text = ""
    try:
        with pdfplumber.open(file_path) as pdf:
            for page in pdf.pages:
                text += page.extract_text() + "\n"
                
        # Ollama logic placeholder for Llama 3 / Mistral
        # Uses standard extract formatting
        extracted_json = {
            "assessments": [
                {"name": "Assessment 1", "weight": "20%", "due": "Week 3"},
                {"name": "Assessment 2", "weight": "30%", "due": "Week 6"}
            ],
            "weekly_schedule": [
                {"week": 1, "topic": "Introduction"},
                {"week": 2, "topic": "Advanced Topics"}
            ]
        }
        return extracted_json
    except Exception as e:
        print(f"PDF extraction error: {e}")
        return {}


def _normalize_text(text: str) -> str:
    replacements = {
        "\r\n": "\n",
        "\r": "\n",
        "\u2013": " - ",
        "\u2014": " - ",
        "\u2212": " - ",
        "\xa0": " ",
    }
    for old, new in replacements.items():
        text = text.replace(old, new)
    return text


def _clean_value(value) -> str:
    if value is None:
        return ""
    cleaned = re.sub(r"\s+", " ", str(value)).strip(" \t-,:;")
    return cleaned


def _clean_phone(value) -> str:
    cleaned = _clean_value(value).strip("()")
    return cleaned


def _split_staff_entries(text: str) -> list[str]:
    lines = [_clean_value(line) for line in _normalize_text(text).split("\n")]
    lines = [line for line in lines if line]

    entries = []
    buffer = ""
    for line in lines:
        starts_new_entry = "@" in line and (
            PHONE_RE.search(line) or re.match(r"(?i)(dr|mr|ms|mrs|prof|associate professor|lecturer)\b", line)
        )
        if starts_new_entry:
            if buffer:
                entries.append(buffer)
            buffer = line
        elif buffer:
            buffer = f"{buffer} {line}"
        else:
            buffer = line

    if buffer:
        entries.append(buffer)

    return [entry for entry in entries if "@" in entry or PHONE_RE.search(entry)]


def _extract_group_assignments(section: str) -> list[tuple[str, str]]:
    section = _clean_value(section)
    if not section:
        return []

    matches = list(GROUP_RE.finditer(section))
    if matches:
        assignments = []
        for index, match in enumerate(matches):
            group = _clean_value(re.sub(r"(?i)^group", "Group", match.group(1)))
            start = match.end()
            end = matches[index + 1].start() if index + 1 < len(matches) else len(section)
            schedule = _clean_value(section[start:end])
            assignments.append((group, schedule))
        return assignments

    single_group_match = re.search(r"(?i)\b(group\s*[A-Za-z0-9]+)\b(.*)$", section)
    if single_group_match:
        group = _clean_value(re.sub(r"(?i)^group", "Group", single_group_match.group(1)))
        schedule = _clean_value(single_group_match.group(2))
        return [(group, schedule)]

    return []


def _parse_staff_entry(entry: str) -> list[dict]:
    entry = _clean_value(entry)
    if not entry:
        return []

    email_match = EMAIL_RE.search(entry)
    phone_match = PHONE_RE.search(entry)
    if not email_match and not phone_match:
        return []

    cutoff_positions = [match.start() for match in (phone_match, email_match) if match]
    name_end = min(cutoff_positions) if cutoff_positions else len(entry)
    name = _clean_value(entry[:name_end].rstrip("(-"))
    phone = _clean_phone(phone_match.group(0)) if phone_match else ""
    email = _clean_value(email_match.group(0)) if email_match else ""

    last_known_end = max(
        phone_match.end() if phone_match else 0,
        email_match.end() if email_match else 0,
    )
    trailing_details = _clean_value(entry[last_known_end:]) if last_known_end else entry
    assignments = _extract_group_assignments(trailing_details)

    records = []
    if assignments:
        for group, schedule in assignments:
            records.append(
                {
                    "name": name,
                    "group": group,
                    "schedule": schedule,
                    "phone": phone,
                    "email": email,
                    "notes": "",
                }
            )
        return records

    notes = ""
    if last_known_end:
        notes = trailing_details

    return [
        {
            "name": name,
            "group": "",
            "schedule": "",
            "phone": phone,
            "email": email,
            "notes": notes,
        }
    ]


def _dedupe_staff_records(records: list[dict]) -> list[dict]:
    deduped = []
    seen = set()

    for record in records:
        normalized = {
            "name": _clean_value(record.get("name")),
            "group": _clean_value(record.get("group")),
            "schedule": _clean_value(record.get("schedule")),
            "phone": _clean_phone(record.get("phone")),
            "email": _clean_value(record.get("email")),
            "notes": _clean_value(record.get("notes")),
        }
        if not any(normalized.values()):
            continue

        key = (
            normalized["name"].lower(),
            normalized["group"].lower(),
            normalized["schedule"].lower(),
            normalized["phone"],
            normalized["email"].lower(),
            normalized["notes"].lower(),
        )
        if key in seen:
            continue

        seen.add(key)
        deduped.append(normalized)

    return deduped


def _parse_staff_text_rule_based(text: str) -> list[dict]:
    records = []
    for entry in _split_staff_entries(text):
        records.extend(_parse_staff_entry(entry))
    return _dedupe_staff_records(records)


def _normalize_ollama_records(parsed) -> list[dict]:
    if isinstance(parsed, dict):
        for key in STAFF_LIST_KEYS:
            value = parsed.get(key)
            if isinstance(value, list):
                parsed = value
                break
        else:
            parsed = [parsed]

    if not isinstance(parsed, list):
        return []

    normalized_records = []
    for item in parsed:
        if not isinstance(item, dict):
            continue

        group = item.get("group") or item.get("groups") or ""
        schedule = item.get("schedule") or item.get("class_schedule") or item.get("time") or ""
        notes = item.get("notes") or item.get("note") or ""

        if isinstance(group, list):
            group = ", ".join(_clean_value(part) for part in group if part)
        if isinstance(schedule, list):
            schedule = ", ".join(_clean_value(part) for part in schedule if part)

        normalized_records.append(
            {
                "name": item.get("name") or item.get("lecturer") or item.get("teacher") or "",
                "group": group,
                "schedule": schedule,
                "phone": item.get("phone") or item.get("mobile") or "",
                "email": item.get("email") or "",
                "notes": notes,
            }
        )

    return _dedupe_staff_records(normalized_records)

def parse_staff_text(text: str, model: str = "qwen3:8b") -> list:
    """Uses Ollama to extract structured staff information from pasted text."""
    rule_based_result = _parse_staff_text_rule_based(text)
    if rule_based_result:
        return rule_based_result

    prompt = f"""
    You are an AI assistant that extracts lecturer assignment data.
    CRITICAL INSTRUCTION: You MUST extract EVERY SINGLE PERSON mentioned in the text. Return a JSON array.

    Example Input:
    Dr John Doe (0411 111 111) – j.doe@aih.edu.au – Groups: Group 1: Mon 8:30AM SYD
    Ms Jane Smith (0422 222 222) – j.smith@aih.edu.au – Groups: Group 2: Tue 1:00PM MEL

    Example Output:
    [
      {{"name": "Dr John Doe", "group": "Group 1", "schedule": "Mon 8:30AM SYD", "phone": "0411 111 111", "email": "j.doe@aih.edu.au", "notes": ""}},
      {{"name": "Ms Jane Smith", "group": "Group 2", "schedule": "Tue 1:00PM MEL", "phone": "0422 222 222", "email": "j.smith@aih.edu.au", "notes": ""}}
    ]

    Now process this TEXT and output ONLY the JSON array:
    {text}
    """
    
    try:
        response = requests.post("http://localhost:11434/api/generate", json={
            "model": model,
            "prompt": prompt,
            "stream": False,
            "format": "json"
        }, timeout=60)
        
        if response.status_code == 200:
            data = response.json()
            response_text = data.get("response", "[]").strip()
            
            # Clean up potential markdown formatting
            if response_text.startswith("```json"):
                response_text = response_text[7:]
            if response_text.endswith("```"):
                response_text = response_text[:-3]
                
            parsed = json.loads(response_text)
            return _normalize_ollama_records(parsed)
        else:
            print(f"Ollama API Error: {response.status_code}")
            # Fallback to a mock for now if the model fails
            pass
            
    except requests.exceptions.RequestException as e:
        print(f"Error connecting to local Ollama API: {e}")
        
    # Return empty list if parsing failed
    return []
