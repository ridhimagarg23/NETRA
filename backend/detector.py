
from ultralytics import YOLO
import cv2
from pathlib import Path
from collections import Counter

# NETRA: CPU-based person detection and tracking
MODEL_NAME = "yolo11s.pt"
PERSON_CLASS_ID = 0
CONFIDENCE_THRESHOLD = 0.25

model = YOLO(MODEL_NAME)


def detect_people(video_path: str, output_dir: str = "data/detections"):
    video_path = Path(video_path)

    if not video_path.exists():
        raise FileNotFoundError(f"Video not found: {video_path}")

    output_path = Path(output_dir)
    output_path.mkdir(parents=True, exist_ok=True)

    cap = cv2.VideoCapture(str(video_path))

    if not cap.isOpened():
        raise ValueError("Could not open video file.")

    fps = cap.get(cv2.CAP_PROP_FPS) or 25
    frame_number = 0
    detections = []

    while True:
        success, frame = cap.read()

        if not success:
            break

        # Process approximately two frames per second.
        if frame_number % max(1, round(fps / 2)) == 0:

            results = model.track(
                source=frame,
                classes=[PERSON_CLASS_ID],
                conf=CONFIDENCE_THRESHOLD,
                imgsz=960,
                device="cpu",
                tracker="bytetrack.yaml",
                persist=True,
                verbose=False
            )

            annotated = results[0].plot()

            timestamp = frame_number / fps
            seconds = int(timestamp)
            timestamp_text = (
                f"{seconds // 3600:02d}:"
                f"{(seconds % 3600) // 60:02d}:"
                f"{seconds % 60:02d}"
            )

            for box in results[0].boxes:
                track_id = None

                if box.id is not None:
                    track_id = int(box.id[0].item())

                detections.append({
                    "timestamp": timestamp_text,
                    "frame_number": frame_number,
                    "class": "Person",
                    "track_id": track_id,
                    "confidence": round(float(box.conf[0]), 3),
                    "bbox": [
                        round(float(x), 1)
                        for x in box.xyxy[0].tolist()
                    ]
                })

            if len(results[0].boxes) > 0:
                filename = f"frame_{frame_number:06d}.jpg"
                cv2.imwrite(str(output_path / filename), annotated)

        frame_number += 1

    cap.release()

    # Count observations for each tracking ID.
    observation_counts = Counter(
        detection["track_id"]
        for detection in detections
        if detection["track_id"] is not None
    )

    tracking_summary = [
        {
            "track_id": track_id,
            "observations": count
        }
        for track_id, count in sorted(observation_counts.items())
    ]

    return {
        "processed_frames": frame_number,
        "person_detections": len(detections),
        "unique_tracking_ids": len(observation_counts),
        "tracking_summary": tracking_summary,
        "detections": detections,
        "evidence_folder": str(output_path)
    }
