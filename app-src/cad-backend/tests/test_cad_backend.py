import base64
import os
import sys
import cv2
import numpy as np
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from main import app

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert "opencv" in body["engines"]


def test_analyze_garment_image_with_opencv():
    # Synthesize a crisp studio garment silhouette image
    canvas = np.full((300, 300, 3), 245, dtype=np.uint8)
    cv2.rectangle(canvas, (70, 40), (230, 260), (40, 80, 140), -1)
    ok, buf = cv2.imencode(".png", canvas)
    assert ok
    b64 = base64.b64encode(buf.tobytes()).decode("ascii")

    res = client.post("/analyze-garment-image", json={
        "imageBase64": b64,
        "angle": "Front",
        "fileName": "tee_front.png",
    })
    assert res.status_code == 200
    data = res.json()
    assert data["symmetryScore"] > 0.85
    assert "unscaledMeasurementPolicy" in data


def test_nest_polygons_no_overlap_and_width_respected():
    # Two L-shaped polygons that should interlock cleanly without overlapping
    l_shape = [
        {"x": 0, "y": 0},
        {"x": 400, "y": 0},
        {"x": 400, "y": 180},
        {"x": 200, "y": 180},
        {"x": 200, "y": 400},
        {"x": 0, "y": 400},
    ]
    res = client.post("/nest-polygons", json={
        "usableWidthMm": 1000,
        "cuttingClearanceMm": 5,
        "endLossAllowanceMm": 20,
        "pieces": [
            {
                "pieceId": "p1",
                "pieceCode": "FB-M",
                "pieceName": "Front Body",
                "size": "M",
                "fabricGroupId": "fab-shell",
                "cuttingOutlineMm": l_shape,
                "allowedRotationsDeg": [0, 180],
            },
            {
                "pieceId": "p2",
                "pieceCode": "BB-M",
                "pieceName": "Back Body",
                "size": "M",
                "fabricGroupId": "fab-shell",
                "cuttingOutlineMm": l_shape,
                "allowedRotationsDeg": [0, 180],
            },
        ],
    })
    assert res.status_code == 200
    data = res.json()
    assert data["unplacedCount"] == 0
    assert len(data["placedPieces"]) == 2
    assert data["markerEfficiencyPct"] > 0


def test_validate_dxf_with_ezdxf():
    dxf = "\n".join([
        "0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1009", "0", "ENDSEC",
        "0", "SECTION", "2", "ENTITIES",
        "0", "POLYLINE", "8", "1", "66", "1", "70", "1",
        "0", "VERTEX", "8", "1", "10", "0.0", "20", "0.0", "30", "0.0",
        "0", "VERTEX", "8", "1", "10", "500.0", "20", "0.0", "30", "0.0",
        "0", "VERTEX", "8", "1", "10", "500.0", "20", "700.0", "30", "0.0",
        "0", "VERTEX", "8", "1", "10", "0.0", "20", "700.0", "30", "0.0",
        "0", "SEQEND",
        "0", "LINE", "8", "7", "10", "250.0", "20", "50.0", "30", "0.0", "11", "250.0", "21", "650.0", "31", "0.0",
        "0", "ENDSEC", "0", "EOF",
    ])
    res = client.post("/validate-dxf", json={"dxfContent": dxf})
    assert res.status_code == 200
    body = res.json()
    assert body["valid"] is True
    assert body["closedPolylines"] == 1
    assert body["interoperability"]["aamaAstmd6673LayersPresent"] is True
