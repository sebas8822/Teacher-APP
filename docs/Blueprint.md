These wireframes are excellent. They clarify exactly how the app needs to function: it is a **Role-Based, Modular Dashboard**. The introduction of the **Lecture Mode vs. Coordinator Mode** toggle is a brilliant way to keep the interface clean while handling two very different types of administrative loads. 

The use of localized "Drop Zones" inside specific accordions (like dropping a student CSV directly into the "Students" block) makes the UX incredibly intuitive.

Here is the fully revised **Master Project Blueprint**, incorporating your visual layout and dual-mode logic.

---

# **Master Project Blueprint: BlockFlow Local**

## **1. Project Vision & Tech Stack**
**Goal:** A local, AI-augmented management tool that uses a folder-based file system (no database) to automate administrative tasks for high-velocity (8-block) academic schedules. 
* **Backend:** Python (FastAPI/Flask) + Ollama (Llama 3/Mistral) for AI extraction.
* **Data Processing:** `Pandas` (Spreadsheets), `pdfplumber` (PDFs).
* **Frontend:** HTML5, CSS (Tailwind via CDN), Vanilla JavaScript, and `Chart.js` (for the BOE Preparation charts).
* **Storage:** Local directory hierarchy (JSON/Markdown).

---

## **2. Directory & Data Structure (The File System Database)**
The backend relies on strict folder structures, organized by Year and Block.

```text
/Teaching_Vault
  ├── /Global_Settings (Templates, User Prefs)
  └── /2026
       └── /Block_1
            └── /BISY2009
                 ├── /source (Raw PDFs, CSVs dropped via UI)
                 ├── /data
                 │    ├── schedule.json (Extracted by Ollama)
                 │    ├── outline.json (Assessments/Weekly)
                 │    ├── students.json (Lecture Mode)
                 │    ├── coordination.json (Coordinator Mode)
                 │    └── boe_stats.json (BOE Preparation)
                 └── /tasks
                      └── pending_tasks.json
```

---

## **3. The Interface Layout (4-Part Grid)**

### **A. Top Navigation Bar (Global Controls)**
* **Context Selectors:** Dropdowns for `Year` and `Block`. Changing these re-renders the Sidebar.
* **Action Buttons:** `New Block`, `Delete`, `Global Settings`.
* **Info:** Current Date display.

### **B. Left Sidebar (Subject Navigator)**
* **Upload:** `+ Add Subject` button (Opens a modal to drag-and-drop the initial PDF Outline).
* **Subject List:** Clickable list of active subjects for the selected Block/Year.

### **C. Right Sidebar (Global Task Engine)**
* **Pending Tasks:** A unified checklist of all upcoming tasks (e.g., "Week 1", "Mark A1"). 
* **Filter:** Dropdown to filter tasks by `All`, `Academic`, or `Admin`.
* **Actions:** `Mark as done` buttons for quick clearing.

### **D. Center Pane (The Core Workspace)**
* **Header:** Subject Title and the **Mode Switcher Toggle** (`Lecture Mode` | `Coordination Mode`).
* **Body:** A series of collapsible Accordion blocks that change based on the selected mode.

---

## **4. The Dual-Mode Accordion Blocks**

### **Common Blocks (Visible in Both Modes)**
1.  **Class Schedule:** * *Visual:* Editable table of Sessions, Dates, and Times. 
    * *Features:* "Edit Modal" and "Schedule in my calendar" buttons.
2.  **Subject Outline:**
    * *Visual:* Two tables extracted via Ollama from the PDF: "Assessment Details" (Weighting, Due Dates) and "Weekly Schedule" (Readings, Activities).

### **Lecture Mode (Focus: Teaching & Students)**
3.  **Students:**
    * *Visual:* A "Drop Zone" to drag in the student spreadsheet or paste text.
    * *Data:* Generates a table (First Name, Last Name, ID, Emails, Participation).
4.  **Control Assessments and Communications:**
    * *Visual:* Task list separated by `Academic` (Marking, Quizzes) and `Admin` (Welcome emails, reminders).
    * *Actions:* `Add Task` button, and automated `Send Email` buttons that merge student data with templates.

### **Coordinator Mode (Focus: Staff & Reporting)**
3.  **Coordination:**
    * *Visual:* A "Drop Zone" for staff spreadsheets/contacts.
    * *Data:* Generates a table of Lecturers, their assigned Groups, Emails, and Class Schedules.
4.  **Control Communications (Coordinator Level):**
    * *Visual:* Task list focused on staff management (e.g., "Send Moderation rules", "Remind staff of BOE deadlines").
5.  **BOE Preparation (Board of Examiners):**
    * *Visual:* "Drop Zone" for final grades spreadsheets.
    * *Data:* Uses JavaScript (Chart.js) to render grade distributions and statistics required for official BOE reports. Generates a downloadable template.

---

## **5. Execution & Development Roadmap**

To build this systematically without getting overwhelmed, we should follow this sequence:

* **Phase 1: The UI Skeleton (HTML/Tailwind/JS)**
    * Build the 4-part layout (Top, Left, Center, Right).
    * Implement the JavaScript logic for the `Lecture/Coordination` mode toggle (hiding/showing specific accordions).
* **Phase 2: The Data Parsers (Python Backend)**
    * Write the API endpoint for the "Drop Zones". 
    * Build the Pandas script for CSVs (Students, Coordination).
    * Build the Ollama prompt for PDF extraction (Subject Outline -> JSON).
* **Phase 3: Connecting the Engine**
    * Connect the UI Drop Zones to the Python backend. When a user drops a file, the Python script processes it, saves the JSON to the correct Year/Block folder, and the UI automatically populates the tables.
* **Phase 4: The Task & Comm System**
    * Build the logic that auto-generates the "Pending Tasks" on the Right Sidebar based on the dates extracted in the Subject Outline.
    * Implement the `Send Email` template merging logic.
* **Phase 5: BOE Analytics**
    * Integrate Chart.js to process the dropped grade spreadsheets and render the visual graphs.

This blueprint perfectly matches your wireframes and maintains the "Simple, Local, No-Database" requirements. 

**Are you comfortable starting with Phase 1 (building the static HTML/Tailwind skeleton for the layout and accordions), or would you prefer to build the Python PDF/Ollama extraction script first?**