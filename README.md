# CrimeGPT - AI-Powered Indian Investigation Assistant

CrimeGPT is a cutting-edge case management system and legal intelligence portal designed for Indian Law Enforcement, Station House Officers (SHOs), and legal investigators. It utilizes Gemini AI to summarize incident reports, recommend procedural investigation actions, and map crimes to the new Indian criminal codes (**BNS**, **BNSS**, and **BSA**).

## Tech Stack

- **Backend**: FastAPI, SQLAlchemy, SQLite (default dev DB) / PostgreSQL, Pydantic, PyJWT, Passlib (bcrypt)
- **AI & OCR**: Gemini API (`google-generativeai`), Pytesseract (Tesseract OCR), PyPDF (digital PDF extraction)
- **Doc Gen**: `python-docx` & `reportlab` (PDF and Word templates)
- **Frontend**: React (Vite + TypeScript), Tailwind CSS (v4), Recharts (data visualizations), Axios, Lucide React

---

## Key Modules Included

### 1. AI Legal Intelligence Module (`BNS / BNSS / BSA`)
- Prompts are designed exclusively around the new **Bharatiya Nyaya Sanhita (BNS, 2023)**, **Bharatiya Nagarik Suraksha Sanhita (BNSS, 2023)**, and **Bharatiya Sakshya Adhiniyam (BSA, 2023)**.
- Automatically generates chronological incident summaries, procedural recommendations, and suggested legal sections with confidence levels.
- *Legal Disclaimer*: All AI suggestions are marked clearly in the UI and exports as: *"AI-assisted recommendations. Requires verification by competent legal counsel."*

### 2. Document Generation Module (PDF & DOCX)
- Generates four mandatory legal templates pre-populated with case details:
  1. **Chargesheet Draft** (BNS Sec 230 / BNSS Sec 193)
  2. **Police Remand Request** (BNSS Sec 187)
  3. **Medical Requisition Letter** (BNSS Sec 51/52)
  4. **Seizure Memo / Receipt** (BNSS Sec 185)
- Supports exporting to non-modifiable **PDF** and editable **DOCX** formats.

### 3. OCR Evidence Analysis Module
- Drag and drop evidence files (Images/PDFs).
- Run optical character recognition (OCR) on files using Tesseract OCR.
- Extracts text dynamically and allows adding the extracted text directly to the evidence logs with a single click.
- *Soft Fallback*: If Tesseract is not installed on the system path, the backend catches the error gracefully and details how to install it, while digital PDF text parsing continues to work without dependencies.

### 4. Interactive Dashboard Analytics
- Glassmorphic panels visualizing active cases, crime category breakdowns, priority distributions, and a live stream of investigation dairy updates.

---

## Setup & Running Locally

### 1. Backend Setup
1. Open a terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   .\venv\Scripts\Activate.ps1
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure environment variables in `backend/.env`:
   - Add your `GEMINI_API_KEY` to enable the live Gemini assistant (if empty, CrimeGPT uses a local mock legal database for testing).
5. Start the FastAPI server:
   ```bash
   uvicorn app.main:app --reload
   ```
   *The server runs on http://localhost:8000. API docs are available at http://localhost:8000/docs.*

### 2. Frontend Setup
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *The client app runs on http://localhost:5173.*

---

## Testing Credentials

For quick evaluation, the database auto-seeds a default Investigating Officer account on first startup:
- **Email**: `investigator@crimegpt.in`
- **Password**: `admin123`
