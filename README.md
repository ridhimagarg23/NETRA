# NETRA React + FastAPI starter

## Requirements
Install Node.js 20+ and Python 3.10+.

## Start backend (PowerShell window 1)
```powershell
cd backend
py -m venv .venv
.venv\Scripts\activate
python -m pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
API docs: http://localhost:8000/docs

## Start frontend (PowerShell window 2)
```powershell
cd frontend
npm install
npm run dev
```
Open http://localhost:5173

The starter includes Overview, Case Management, Video Analysis, Candidate Review,
Movement Timeline, Evidence Register and CSV export. Demo records are synthetic.
The upload endpoint stores a video but does NOT run detection yet. Connect your
YOLO + ByteTrack Python pipeline in backend/main.py before claiming analysis works.
Similarity scores are illustrative, not identity probabilities. Human review is required.
