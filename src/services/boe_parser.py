import io
import os
import re
import zipfile
import xml.etree.ElementTree as ET

GRADE_LABELS = ["HD (>85%)", "D (75-84%)", "C (65-74%)", "P (50-64%)", "Fail (<50%)"]
ASSESSMENT_REAL_RE = re.compile(r"assessment\s*\d+.*\(real\)", re.IGNORECASE)
TOTAL_HEADER_RE = re.compile(r"(rounded\s+total|final\s+mark|total\s+mark|overall\s+mark)", re.IGNORECASE)

ODS_NS = {
    "office": "urn:oasis:names:tc:opendocument:xmlns:office:1.0",
    "table": "urn:oasis:names:tc:opendocument:xmlns:table:1.0",
    "text": "urn:oasis:names:tc:opendocument:xmlns:text:1.0",
}
XLSX_NS = {
    "main": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}

ODS_COL_REPEAT = "{urn:oasis:names:tc:opendocument:xmlns:table:1.0}number-columns-repeated"
ODS_ROW_REPEAT = "{urn:oasis:names:tc:opendocument:xmlns:table:1.0}number-rows-repeated"


def _trim_row(row: list[str]) -> list[str]:
    trimmed = [str(value).strip() for value in row]
    while trimmed and trimmed[-1] == "":
        trimmed.pop()
    return trimmed


def _to_float(value):
    text = str(value or "").strip()
    if not text:
        return None
    if text.upper() == "DNS":
        return 0.0
    if text.upper() in {"WF", "AW", "GP", "FNS", "FNE"}:
        return None
    text = text.replace(",", "")
    try:
        return float(text)
    except ValueError:
        return None


def _bucket_label(mark: float) -> str:
    if mark >= 85:
        return GRADE_LABELS[0]
    if mark >= 75:
        return GRADE_LABELS[1]
    if mark >= 65:
        return GRADE_LABELS[2]
    if mark >= 50:
        return GRADE_LABELS[3]
    return GRADE_LABELS[4]


def _find_header_row(rows: list[list[str]]):
    best_index = None
    best_score = -1

    for index, row in enumerate(rows):
        row_text = " | ".join(row).lower()
        score = 0
        if "id number" in row_text:
            score += 3
        if "first name" in row_text:
            score += 2
        if "email address" in row_text:
            score += 1
        score += sum(1 for cell in row if ASSESSMENT_REAL_RE.search(cell))

        if score > best_score:
            best_score = score
            best_index = index

    return best_index if best_score >= 3 else None


def _sheet_rows_from_ods(file_bytes: bytes) -> list[list[str]]:
    with zipfile.ZipFile(io.BytesIO(file_bytes)) as archive:
        root = ET.fromstring(archive.read("content.xml"))

    spreadsheet = root.find("office:body/office:spreadsheet", ODS_NS)
    if spreadsheet is None:
        return []

    for table in spreadsheet.findall("table:table", ODS_NS):
        rows = []
        for row in table.findall("table:table-row", ODS_NS):
            repeat_rows = int(row.attrib.get(ODS_ROW_REPEAT, "1"))
            values = []
            for cell in row.findall("table:table-cell", ODS_NS):
                repeat_cols = int(cell.attrib.get(ODS_COL_REPEAT, "1"))
                text_parts = ["".join(paragraph.itertext()) for paragraph in cell.findall("text:p", ODS_NS)]
                cell_text = "\n".join(part.strip() for part in text_parts if part.strip())
                values.extend([cell_text] * repeat_cols)

            values = _trim_row(values)
            if values:
                rows.append(values)
            if repeat_rows > 1 and values:
                for _ in range(repeat_rows - 1):
                    rows.append(values[:])

        if rows:
            return rows

    return []


def _col_to_index(ref: str) -> int:
    index = 0
    for char in ref:
        if char.isalpha():
            index = index * 26 + (ord(char.upper()) - 64)
    return max(index - 1, 0)


def _sheet_rows_from_xlsx(file_bytes: bytes) -> list[list[str]]:
    with zipfile.ZipFile(io.BytesIO(file_bytes)) as archive:
        shared_strings = []
        if "xl/sharedStrings.xml" in archive.namelist():
            shared_root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
            for item in shared_root.findall("main:si", XLSX_NS):
                shared_strings.append("".join(item.itertext()))

        workbook = ET.fromstring(archive.read("xl/workbook.xml"))
        rels = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        rel_map = {rel.attrib["Id"]: f"xl/{rel.attrib['Target'].lstrip('/')}" for rel in rels}

        all_sheets = []
        for sheet in workbook.find("main:sheets", XLSX_NS):
            target = rel_map.get(sheet.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"])
            if not target or target not in archive.namelist():
                continue

            root = ET.fromstring(archive.read(target))
            sheet_rows = []
            for row in root.findall(".//main:sheetData/main:row", XLSX_NS):
                values = {}
                for cell in row.findall("main:c", XLSX_NS):
                    reference = cell.attrib.get("r", "")
                    col_index = _col_to_index(reference)
                    value_node = cell.find("main:v", XLSX_NS)
                    if value_node is None:
                        value = ""
                    else:
                        value = value_node.text or ""
                        if cell.attrib.get("t") == "s":
                            value = shared_strings[int(value)]
                    values[col_index] = value

                if not values:
                    continue

                max_index = max(values)
                ordered = [values.get(index, "") for index in range(max_index + 1)]
                ordered = _trim_row(ordered)
                if ordered:
                    sheet_rows.append(ordered)

            if sheet_rows:
                all_sheets.append(sheet_rows)

    best_sheet = []
    best_score = -1
    for rows in all_sheets:
        header_index = _find_header_row(rows)
        if header_index is None:
            continue
        score = sum(1 for cell in rows[header_index] if ASSESSMENT_REAL_RE.search(cell))
        if score > best_score:
            best_sheet = rows
            best_score = score

    return best_sheet


def _rows_from_spreadsheet(filename: str, file_bytes: bytes) -> list[list[str]]:
    extension = os.path.splitext(filename.lower())[1]
    if extension == ".ods":
        return _sheet_rows_from_ods(file_bytes)
    if extension in {".xlsx", ".xlsm"}:
        return _sheet_rows_from_xlsx(file_bytes)
    raise ValueError(f"Unsupported spreadsheet type: {extension}")


def _parse_students(rows: list[list[str]]) -> tuple[list[dict], list[dict]]:
    header_index = _find_header_row(rows)
    if header_index is None:
        raise ValueError("Unable to locate a gradebook header row.")

    headers = rows[header_index]
    assessment_columns = []
    total_column = None

    for index, header in enumerate(headers):
        if ASSESSMENT_REAL_RE.search(header):
            match = re.search(r"assessment\s*(\d+)", header, re.IGNORECASE)
            short_label = f"A{match.group(1)}" if match else header
            assessment_columns.append((index, short_label, header))
        elif total_column is None and TOTAL_HEADER_RE.search(header):
            total_column = index

    if not assessment_columns and total_column is None:
        raise ValueError("No assessment total columns were found.")

    students = []
    assessment_totals = {short_label: [] for _, short_label, _ in assessment_columns}

    for row in rows[header_index + 1:]:
        if not any(str(cell).strip() for cell in row):
            continue

        values = row + [""] * (len(headers) - len(row))
        first_name = values[headers.index("First name")] if "First name" in headers else ""
        last_name = values[headers.index("Last name")] if "Last name" in headers else ""
        student_id = values[headers.index("ID number")] if "ID number" in headers else ""
        campus = values[headers.index("Institution")] if "Institution" in headers else ""
        email = values[headers.index("Email address")] if "Email address" in headers else ""

        assessment_marks = []
        assessment_breakdown = []
        for column_index, short_label, _ in assessment_columns:
            raw_value = values[column_index] if column_index < len(values) else ""
            numeric_value = _to_float(raw_value)
            if numeric_value is not None:
                assessment_marks.append(numeric_value)
                assessment_totals[short_label].append(numeric_value)
            assessment_breakdown.append({"label": short_label, "value": numeric_value})

        if total_column is not None and total_column < len(values):
            total_mark = _to_float(values[total_column])
        else:
            total_mark = sum(assessment_marks) if assessment_marks else None

        if total_mark is None:
            continue

        full_name = f"{str(first_name).strip()} {str(last_name).strip()}".strip()
        students.append(
            {
                "name": full_name or str(student_id).strip() or "Unknown Student",
                "student_id": str(student_id).strip(),
                "campus": str(campus).strip(),
                "email": str(email).strip(),
                "total_mark": round(total_mark, 2),
                "grade_band": _bucket_label(total_mark),
                "assessment_breakdown": assessment_breakdown,
            }
        )

    assessment_averages = []
    for short_label, values in assessment_totals.items():
        if not values:
            continue
        assessment_averages.append({"label": short_label, "average": round(sum(values) / len(values), 2)})

    return students, assessment_averages


def _build_distribution(students: list[dict]) -> dict:
    counts = {label: 0 for label in GRADE_LABELS}
    totals = []

    for student in students:
        counts[student["grade_band"]] += 1
        totals.append(student["total_mark"])

    if totals:
        average_mark = round(sum(totals) / len(totals), 2)
        highest_mark = round(max(totals), 2)
        lowest_mark = round(min(totals), 2)
    else:
        average_mark = 0.0
        highest_mark = 0.0
        lowest_mark = 0.0

    pass_count = sum(counts[label] for label in GRADE_LABELS[:4])
    fail_count = counts[GRADE_LABELS[4]]
    student_count = len(students)

    return {
        "labels": GRADE_LABELS,
        "data": [counts[label] for label in GRADE_LABELS],
        "student_count": student_count,
        "average_mark": average_mark,
        "highest_mark": highest_mark,
        "lowest_mark": lowest_mark,
        "pass_rate": round((pass_count / student_count) * 100, 1) if student_count else 0.0,
        "fail_rate": round((fail_count / student_count) * 100, 1) if student_count else 0.0,
    }


def analyze_boe_files(assignments: list[dict], file_payloads: list[dict]) -> dict:
    file_map = {item["filename"]: item["content"] for item in file_payloads}

    groups = []
    all_students = []
    for assignment in assignments:
        filename = assignment["filename"]
        label = assignment["assignment_label"]
        content = file_map.get(filename)
        if content is None:
            continue

        rows = _rows_from_spreadsheet(filename, content)
        students, assessment_averages = _parse_students(rows)
        summary = _build_distribution(students)
        summary.update(
            {
                "filename": filename,
                "assignment_label": label,
                "assessment_averages": assessment_averages,
                "students": students,
            }
        )
        groups.append(summary)
        all_students.extend(students)

    overall = _build_distribution(all_students)
    return {
        "overall": overall,
        "groups": groups,
        "files": [{"filename": group["filename"], "assignment_label": group["assignment_label"]} for group in groups],
    }
