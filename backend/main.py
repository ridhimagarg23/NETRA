from reportlab.platypus import Image
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak
)
import json
from detector import detect_people
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, FileResponse
from pathlib import Path
from datetime import date, datetime
import csv, io

app = FastAPI(title="NETRA API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "https://netra-one-lac.vercel.app"
    ],
    allow_methods=["*"],
    allow_headers=["*"]
)
cases = [
 {"id":"NET-024","title":"North entrance review","status":"Under review","updated":"Today, 10:42","owner":"Demo Investigator","reference":"REF-018"},
 {"id":"NET-023","title":"Parking area footage","status":"Completed","updated":"Yesterday, 16:20","owner":"Demo Investigator","reference":"REF-014"},
 {"id":"NET-022","title":"Building B corridor","status":"Processing","updated":"Yesterday, 12:05","owner":"Demo Investigator","reference":"REF-011"}]
cameras = [
 {"id":"CAM-01","name":"Main Gate","location":"North entrance","status":"Available"},
 {"id":"CAM-02","name":"Parking Area","location":"West block","status":"Available"},
 {"id":"CAM-03","name":"Building B","location":"Ground floor corridor","status":"Offline"},
 {"id":"CAM-04","name":"Library Walkway","location":"Library exterior","status":"Available"}]
detections = [
 {"id":"DET-001","case_id":"NET-024","camera_id":"CAM-01","timestamp":"00:02:18","track_id":"TRK-001","label":"Person detected","review":"Pending"},
 {"id":"DET-002","case_id":"NET-024","camera_id":"CAM-01","timestamp":"00:04:52","track_id":"TRK-003","label":"Person detected","review":"Reviewed"}]
candidates = [
 {"id":"OBS-018","case_id":"NET-024","camera_id":"CAM-01","timestamp":"00:02:18","track_id":"TRK-001","features":["Appearance","Body proportions"],"quality":"Moderate","similarity":0.78,"review":"Pending"},
 {"id":"OBS-021","case_id":"NET-024","camera_id":"CAM-04","timestamp":"00:06:11","track_id":"TRK-009","features":["Appearance"],"quality":"Low","similarity":0.61,"review":"Needs review"}]
evidence = [
 {"id":"EVD-001","case_id":"NET-024","source":"CAM-01_sample.mp4","camera_id":"CAM-01","timestamp":"00:02:18","type":"Detection frame","review":"Pending"},
 {"id":"EVD-002","case_id":"NET-023","source":"Parking_sample.mp4","camera_id":"CAM-02","timestamp":"00:01:42","type":"Video source","review":"Reviewed"}]

@app.get("/api/health")
def health(): return {"status":"ok","mode":"demonstration"}

@app.get("/api/overview")
def overview():
 return {"active_cases":sum(c["status"]!="Completed" for c in cases),
 "total_cases":len(cases),"available_cameras":sum(c["status"]=="Available" for c in cameras),
 "pending_reviews":sum(x["review"] in ("Pending","Needs review") for x in evidence+candidates),
 "recent_activity":[{"time":"10:42","text":"Detection record added to NET-024","kind":"Detection"},
 {"time":"09:15","text":"Evidence reviewed in NET-023","kind":"Review"},
 {"time":"Yesterday","text":"Video source added to NET-022","kind":"Upload"}]}

@app.get("/api/cases")
def get_cases(): return cases

@app.post("/api/cases")
def create_case(payload: dict):
 title=(payload.get("title") or "").strip()
 if len(title)<3: raise HTTPException(400,"Enter a case title with at least 3 characters.")
 number=max(int(c["id"].split("-")[1]) for c in cases)+1
 item={"id":f"NET-{number:03d}","title":title,"status":"Under review","updated":"Just now",
 "owner":payload.get("owner") or "Demo Investigator","reference":payload.get("reference") or "Not assigned",
 "description":payload.get("description",""),"created":str(date.today())}
 cases.insert(0,item)
 return item

@app.get("/api/cameras")
def get_cameras(): return cameras
@app.get("/api/detections")
def get_detections(): return detections
@app.get("/api/candidates")
def get_candidates(): return candidates
@app.get("/api/evidence")
def get_evidence(): return evidence


@app.get("/api/evidence/frames")
def get_evidence_frames(video: str):
    if (
        not video.startswith("uploaded_")
        or not video.removeprefix("uploaded_").isdigit()
        or Path(video).name != video
    ):
        raise HTTPException(400, "Invalid video ID.")

    folder = Path("data/detections") / video

    if not folder.exists():
        return {"video": video, "frames": []}

    frames = []

    for image_path in sorted(folder.glob("frame_*.jpg")):
        try:
            frame_number = int(image_path.stem.replace("frame_", ""))
        except ValueError:
            continue

        frames.append({
            "filename": image_path.name,
            "frame_number": frame_number,
            "image_url": f"/api/evidence/frames/{video}/{image_path.name}"
        })

    return {"video": video, "frames": frames}


@app.get("/api/evidence/frames/{video}/{filename}")
def get_evidence_frame(video: str, filename: str):
    if (
        not video.startswith("uploaded_")
        or not video.removeprefix("uploaded_").isdigit()
        or Path(video).name != video
        or not filename.startswith("frame_")
        or not filename.endswith(".jpg")
        or Path(filename).name != filename
    ):
        raise HTTPException(400, "Invalid evidence path.")

    image_path = Path("data/detections") / video / filename

    if not image_path.is_file():
        raise HTTPException(404, "Evidence frame not found.")

    return FileResponse(image_path, media_type="image/jpeg")


@app.post("/api/analyze")
async def analyze(
    video: UploadFile = File(...),
    case_id: str = Form(...),
    camera_id: str = Form(...)
):
    suffix = Path(video.filename or "clip.mp4").suffix.lower()

    if suffix not in {".mp4", ".mov", ".avi", ".mkv", ".webm"}:
        raise HTTPException(400, "Unsupported video type.")

    folder = Path("data/uploads")
    folder.mkdir(parents=True, exist_ok=True)

    content = await video.read()

    if len(content) > 500 * 1024 * 1024:
        raise HTTPException(413, "Video exceeds 500 MB.")

    if not content:
        raise HTTPException(400, "Uploaded video is empty.")

    target = folder / f"uploaded_{len(list(folder.iterdir())) + 1}{suffix}"
    target.write_bytes(content)

    try:
        evidence_dir = Path("data/detections") / target.stem
        evidence_dir.mkdir(parents=True, exist_ok=True)

        result = detect_people(
        str(target),
        output_dir=str(evidence_dir)
        )
        with open(evidence_dir / "detection_results.json", "w") as f:
         json.dump(
        {
            "stored_as": target.name,
            "evidence_id": target.stem,
            "case_id": case_id,
            "camera_id": camera_id,
            **result
        },
        f,
        indent=2
    )
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Video detection failed: {str(exc)}"
        )

    return {
        "message": "Video processing completed.",
        "stored_as": target.name,
        "evidence_id": target.stem,
        "case_id": case_id,
        "camera_id": camera_id,
        "mode": "yolo-person-detection",
        **result
    }

@app.get("/api/evidence/export")
def export():
 out=io.StringIO(); fields=["id","case_id","source","camera_id","timestamp","type","review"]
 writer=csv.DictWriter(out,fieldnames=fields); writer.writeheader(); writer.writerows(evidence); out.seek(0)
 return StreamingResponse(iter([out.getvalue()]),media_type="text/csv",
 headers={"Content-Disposition":"attachment; filename=netra_evidence_register.csv"})

@app.get("/api/evidence/detections/export")
def export_detection_report(video: str, track_id: str = "all"):

    if (
        not video.startswith("uploaded_")
        or not video.removeprefix("uploaded_").isdigit()
        or Path(video).name != video
    ):
        raise HTTPException(400, "Invalid video ID.")

    result_file = (
        Path("data/detections") / video / "detection_results.json"
    )

    if not result_file.is_file():
        raise HTTPException(404, "Detection report not found.")

    with open(result_file, "r") as f:
        report = json.load(f)

    out = io.StringIO()

    fields = [
        "evidence_id",
        "stored_as",
        "case_id",
        "camera_id",
        "timestamp",
        "frame_number",
        "track_id",
        "class",
        "confidence",
        "bbox_x1",
        "bbox_y1",
        "bbox_x2",
        "bbox_y2"
    ]

    writer = csv.DictWriter(out, fieldnames=fields)
    writer.writeheader()

    for detection in report.get("detections", []):
         if (
        track_id != "all"
        and str(detection.get("track_id")) != track_id
    ):
                 continue
        
         bbox = detection.get("bbox", [None, None, None, None])

         writer.writerow({
            "evidence_id": report.get("evidence_id"),
            "stored_as": report.get("stored_as"),
            "case_id": report.get("case_id"),
            "camera_id": report.get("camera_id"),
            "timestamp": detection.get("timestamp"),
            "frame_number": detection.get("frame_number"),
            "track_id": detection.get("track_id"),
            "class": detection.get("class"),
            "confidence": detection.get("confidence"),
            "bbox_x1": bbox[0] if len(bbox) > 0 else None,
            "bbox_y1": bbox[1] if len(bbox) > 1 else None,
            "bbox_x2": bbox[2] if len(bbox) > 2 else None,
            "bbox_y2": bbox[3] if len(bbox) > 3 else None
        })

    out.seek(0)

    return StreamingResponse(
        iter([out.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition":
                f'attachment; filename="NETRA_{video}_detection_report.csv"'
        }
    )

@app.get("/api/evidence/report/pdf")
def export_investigation_pdf(video: str, track_id: str = "all"):

    if (
        not video.startswith("uploaded_")
        or not video.removeprefix("uploaded_").isdigit()
        or Path(video).name != video
    ):
        raise HTTPException(400, "Invalid video ID.")

    if track_id != "all" and not track_id.isdigit():
        raise HTTPException(400, "Invalid tracking ID.")

    result_file = (
        Path("data/detections") / video / "detection_results.json"
    )

    if not result_file.is_file():
        raise HTTPException(404, "Detection report not found.")

    with open(result_file, "r") as f:
        report = json.load(f)

    detections = report.get("detections", [])

    if track_id != "all":
        detections = [
            d for d in detections
            if str(d.get("track_id")) == track_id
        ]

    buffer = io.BytesIO()

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm
    )

    styles = getSampleStyleSheet()
    story = []

    story.append(Spacer(1, 8))

    story.append(Paragraph(
        "INVESTIGATION REPORT",
        ParagraphStyle(
                "ReportTitle",
                parent=styles["Title"],
                fontName="Helvetica-Bold",
                fontSize=20,
                textColor=colors.HexColor("#172554"),
                spaceAfter=6
        )
        ))

    story.append(Paragraph(
        f"Generated on {datetime.now().strftime('%d %B %Y, %I:%M %p')}",
        styles["Normal"]
        ))
    story.append(Spacer(1, 12))

    story.append(Paragraph(
        "CASE AND SOURCE INFORMATION",
        styles["Heading2"]
    ))

    case_data = [
        ["Case ID", str(report.get("case_id", "N/A"))],
        ["Camera ID", str(report.get("camera_id", "N/A"))],
        ["Source Video", str(report.get("stored_as", "N/A"))],
        ["Evidence ID", str(report.get("evidence_id", "N/A"))],
        ["Review Scope", "All Tracking IDs" if track_id == "all"
         else f"Person ID {track_id}"]
    ]

    story.append(Table(case_data, colWidths=[45 * mm, 115 * mm]))
    story.append(Spacer(1, 18))

    story.append(Paragraph(
        "DETECTION SUMMARY",
        styles["Heading2"]
    ))

    unique_ids = sorted({
        str(d["track_id"])
        for d in detections
        if d.get("track_id") is not None
    })

    average_confidence = (
        sum(float(d.get("confidence", 0)) for d in detections)
        / len(detections)
        if detections else 0
    )

    summary_data = [
        ["Metric", "Result"],
        ["Detection observations", str(len(detections))],
        ["Unique temporary tracking IDs", str(len(unique_ids))],
        ["Average detection confidence",
         f"{average_confidence * 100:.2f}%"]
    ]

    summary_table = Table(
        summary_data,
        colWidths=[80 * mm, 80 * mm],
        repeatRows=1
    )

    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#172554")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("PADDING", (0, 0), (-1, -1), 7)
    ]))

    story.append(summary_table)
    story.append(Spacer(1, 18))

    story.append(Paragraph(
        "TRACKING ID BREAKDOWN",
        styles["Heading2"]
    ))

    tracking_data = [["Tracking ID", "Observations"]]

    for tid in unique_ids:
        count = sum(
            1 for d in detections
            if str(d.get("track_id")) == tid
        )
        tracking_data.append([f"Person ID {tid}", str(count)])

    tracking_table = Table(
        tracking_data,
        colWidths=[80 * mm, 80 * mm],
        repeatRows=1
    )

    tracking_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#172554")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("PADDING", (0, 0), (-1, -1), 7)
    ]))

    story.append(tracking_table)
    story.append(Spacer(1, 18))

    story.append(Paragraph(
        "CHRONOLOGICAL DETECTION TIMELINE",
        styles["Heading2"]
    ))

    timeline_data = [[
        "Timestamp", "Frame", "Tracking ID", "Confidence"
    ]]

    for d in sorted(
        detections,
        key=lambda item: item.get("frame_number", 0)
    ):
        timeline_data.append([
            str(d.get("timestamp", "N/A")),
            str(d.get("frame_number", "N/A")),
            str(d.get("track_id", "Unassigned")),
            f"{float(d.get('confidence', 0)) * 100:.1f}%"
        ])

    timeline_table = Table(
        timeline_data,
        colWidths=[38 * mm, 30 * mm, 42 * mm, 45 * mm],
        repeatRows=1
    )

    timeline_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#172554")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("PADDING", (0, 0), (-1, -1), 6)
    ]))

    story.append(timeline_table)
    story.append(Spacer(1, 18))

    story.append(Paragraph(
        "EVIDENCE FRAME REFERENCES",
        styles["Heading2"]
    ))

    evidence_folder = Path("data/detections") / video
    frame_numbers = {
        d.get("frame_number") for d in detections
    }

    frame_files = sorted(
        evidence_folder.glob("frame_*.jpg")
    )

    matching_frames = [
        p.name for p in frame_files
        if int(p.stem.replace("frame_", "")) in frame_numbers
    ]

    if matching_frames:
         for filename in matching_frames[:12]:
                image_path = evidence_folder / filename

                story.append(Paragraph(
                f"Evidence: {filename}",
                styles["BodyText"]
                ))

                evidence_image = Image(
                str(image_path),
                width=100 * mm,
                height=56 * mm
                )
                evidence_image.hAlign = "LEFT"

                story.append(evidence_image)
                story.append(Spacer(1, 10))
    else:
        story.append(Paragraph(
            "No matching annotated evidence frames found.",
            styles["BodyText"]
        ))

    story.append(Spacer(1, 18))

    story.append(Paragraph(
        "REVIEW AND INTERPRETATION NOTICE",
        styles["Heading2"]
    ))

    story.append(Paragraph(
        "This report contains automated person-detection observations "
        "generated using YOLO11s and temporary tracking associations "
        "provided by ByteTrack. Detection confidence is not identity "
        "confidence. Tracking IDs do not establish a verified person's "
        "identity or cross-camera identity. All findings require "
        "independent human review and verification.",
        styles["BodyText"]
    ))
    doc.build(
        story,
        onFirstPage=add_page_design,
        onLaterPages=add_page_design
    )

    buffer.seek(0)

    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="application/pdf",
        headers={
            "Content-Disposition":
                f'attachment; filename="NETRA_{video}_investigation_report.pdf"'
        }
    )

def add_page_design(canvas, doc):
    canvas.saveState()

    page_width, page_height = A4

    # Header
    canvas.setFillColor(colors.HexColor("#172554"))
    canvas.rect(
        0,
        page_height - 18 * mm,
        page_width,
        18 * mm,
        fill=1,
        stroke=0
    )

    canvas.setFillColor(colors.white)
    canvas.setFont("Helvetica-Bold", 13)
    canvas.drawString(18 * mm, page_height - 11 * mm, "NETRA")

    canvas.setFont("Helvetica", 8)
    canvas.drawRightString(
        page_width - 18 * mm,
        page_height - 11 * mm,
        "INVESTIGATION & EVIDENCE REPORT"
    )

    # Footer
    canvas.setStrokeColor(colors.HexColor("#CBD5E1"))
    canvas.line(
        18 * mm,
        14 * mm,
        page_width - 18 * mm,
        14 * mm
    )

    canvas.setFillColor(colors.HexColor("#64748B"))
    canvas.setFont("Helvetica", 8)
    canvas.drawString(
        18 * mm,
        9 * mm,
        f"Generated: {datetime.now().strftime('%d %b %Y, %I:%M %p')}"
    )

    canvas.drawRightString(
        page_width - 18 * mm,
        9 * mm,
        f"Page {doc.page}"
    )

    canvas.restoreState()


