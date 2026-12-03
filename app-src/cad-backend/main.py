"""
Arina Global Sourcing Co. — Python FastAPI CAD Geometry, Vision & Nesting Service
Open-source stack: FastAPI, OpenCV, Shapely (GEOS), ezdxf, openpyxl, pypdf.
Internal coordinate unit: millimetres (mm).
"""

from __future__ import annotations

import base64
import io
import math
from typing import Any, Dict, List, Optional

import cv2
import ezdxf
import numpy as np
import openpyxl
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from pypdf import PdfReader
from shapely import affinity
from shapely.geometry import Polygon

app = FastAPI(
    title="Arina Universal Apparel CAD Geometry Service",
    version="1.0.0",
    description="Deterministic OpenCV garment diagnostics, multi-sheet/page measurement parsing, Shapely polygon marker nesting, and ezdxf AAMA/ASTM validation.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class PointMm(BaseModel):
    x: float
    y: float


class NestPieceRequest(BaseModel):
    pieceId: str
    pieceCode: str
    pieceName: str
    size: str
    fabricGroupId: str
    mirroredRule: str = "Single"
    cuttingOutlineMm: List[PointMm]
    allowedRotationsDeg: List[int] = Field(default_factory=lambda: [0, 180])
    allowFlipX: bool = False


class NestRequest(BaseModel):
    usableWidthMm: float
    cuttingClearanceMm: float = 5.0
    endLossAllowanceMm: float = 25.0
    stripeRepeatMm: float = 0.0
    checkRepeatMm: float = 0.0
    pieces: List[NestPieceRequest]


class ImageAnalyzeRequest(BaseModel):
    imageBase64: str
    angle: str = "Front"
    fileName: str = "garment.png"


class DxfValidateRequest(BaseModel):
    dxfContent: str


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "service": "arina-cad-fastapi",
        "engines": {
            "opencv": cv2.__version__,
            "ezdxf": ezdxf.__version__,
            "shapely": "geos",
        },
        "licenses": {
            "fastapi": "MIT",
            "opencv": "Apache-2.0",
            "shapely": "BSD-3-Clause",
            "ezdxf": "MIT",
            "openpyxl": "MIT",
            "pypdf": "BSD-3-Clause",
            "sewformer": "Research-Only (non-commercial unless separate licence obtained)",
        },
    }


@app.post("/analyze-garment-image")
def analyze_garment_image(req: ImageAnalyzeRequest) -> Dict[str, Any]:
    """
    Deterministic OpenCV garment image analysis:
    - Extracts silhouette bounding ratio, edge/seam density, left-right symmetry, and contrast color zones.
    - Never invents exact physical measurements from an unscaled image.
    """
    raw = req.imageBase64
    if "," in raw:
        raw = raw.split(",", 1)[1]
    try:
        img_bytes = base64.b64decode(raw)
        np_arr = np.frombuffer(img_bytes, dtype=np.uint8)
        img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid image payload: {exc}")

    if img is None:
        raise HTTPException(status_code=400, detail="Could not decode image bytes via OpenCV")

    h, w = img.shape[:2]
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    edges = cv2.Canny(blurred, 50, 150)

    # Foreground mask via adaptive Otsu threshold assuming studio/flatlay background contrast
    _, thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    if contours:
        largest = max(contours, key=cv2.contourArea)
        bx, by, bw, bh = cv2.boundingRect(largest)
        aspect_ratio = round(float(bh) / max(1.0, float(bw)), 3)
        roi_edges = edges[by : by + bh, bx : bx + bw]
        roi_fg = thresh[by : by + bh, bx : bx + bw]
    else:
        aspect_ratio = round(float(h) / max(1.0, float(w)), 3)
        roi_edges = edges
        roi_fg = thresh

    edge_density = round(float(np.count_nonzero(roi_edges)) / max(1.0, float(roi_edges.size)), 4)

    # Horizontal symmetry check
    if roi_fg.size > 0 and roi_fg.shape[1] >= 4:
        flipped = cv2.flip(roi_fg, 1)
        overlap = np.logical_and(roi_fg > 0, flipped > 0).sum()
        union = np.logical_or(roi_fg > 0, flipped > 0).sum()
        symmetry = round(float(overlap) / max(1.0, float(union)), 3)
    else:
        symmetry = 0.5

    # Contrast color zones via quantized HSV hue-value variance
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    hist = cv2.calcHist([hsv], [0], None, [12], [0, 180]).flatten()
    hist_norm = hist / max(1.0, float(hist.sum()))
    contrast_zones = int(np.sum(hist_norm > 0.08))

    # Coarse visual silhouette cues (explicitly probabilistic, never production-approved alone)
    if aspect_ratio > 1.35:
        silhouette_hint = "Elongated / Lower-Body or Dress Silhouette"
    elif aspect_ratio < 0.95:
        silhouette_hint = "Boxy / Wide-Shoulder Upper-Body Silhouette"
    else:
        silhouette_hint = "Balanced Standard Upper-Body Silhouette"

    return {
        "fileName": req.fileName,
        "angle": req.angle,
        "dimensionsPx": {"width": int(w), "height": int(h)},
        "aspectRatio": aspect_ratio,
        "edgeDensityScore": edge_density,
        "symmetryScore": symmetry,
        "contrastZonesDetected": contrast_zones,
        "silhouetteHint": silhouette_hint,
        "unscaledMeasurementPolicy": "Unscaled image pixels cannot produce verified physical cm/mm dimensions; customer measurement chart required.",
    }


@app.post("/extract-measurements")
async def extract_measurements(file: UploadFile = File(...)) -> Dict[str, Any]:
    """
    Extracts raw tables/lines from all Excel worksheets (.xlsx) or all PDF pages (.pdf)
    without discarding any rows or sheets.
    """
    filename = file.filename or "upload"
    lower = filename.lower()
    content = await file.read()

    if lower.endswith(".xlsx") or lower.endswith(".xlsm"):
        wb = openpyxl.load_workbook(io.BytesIO(content), data_only=True)
        sheets = []
        for name in wb.sheetnames:
            ws = wb[name]
            rows = []
            for row in ws.iter_rows(values_only=True):
                cells = ["" if v is None else str(v).strip() for v in row]
                if any(cells):
                    rows.append(cells)
            sheets.append({"sheetName": name, "rows": rows})
        return {"format": "XLSX", "fileName": filename, "sheets": sheets}

    if lower.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(content))
        pages = []
        for idx, page in enumerate(reader.pages):
            text = page.extract_text() or ""
            pages.append({"pageNumber": idx + 1, "text": text})
        return {"format": "PDF", "fileName": filename, "pages": pages}

    raise HTTPException(status_code=400, detail=f"Unsupported format for FastAPI extractor: {filename}")


def _to_shapely_poly(pts: List[PointMm]) -> Polygon:
    coords = [(p.x, p.y) for p in pts]
    if len(coords) < 3:
        raise ValueError("Polygon must have at least 3 points")
    poly = Polygon(coords)
    if not poly.is_valid:
        poly = poly.buffer(0)
    return poly


def _normalize_poly_origin(poly: Polygon) -> Polygon:
    minx, miny, _, _ = poly.bounds
    return affinity.translate(poly, xoff=-minx, yoff=-miny)


@app.post("/nest-polygons")
def nest_polygons(req: NestRequest) -> Dict[str, Any]:
    """
    Irregular polygon bottom-left marker nesting with multi-candidate ordering
    using Shapely (GEOS) exact polygon collision & clearance checking.
    """
    usable_w = max(100.0, req.usableWidthMm)
    clearance = max(0.0, req.cuttingClearanceMm)
    end_loss = max(0.0, req.endLossAllowanceMm)
    repeat_x = max(0.0, req.stripeRepeatMm)

    # Prepare normalized piece geometries
    prepared_items = []
    for item in req.pieces:
        base_poly = _to_shapely_poly(item.cuttingOutlineMm)
        prepared_items.append((item, base_poly))

    strategies = [
        ("Area-Descending", lambda x: -x[1].area),
        ("Height-Descending", lambda x: -(x[1].bounds[3] - x[1].bounds[1])),
        ("Width-Descending", lambda x: -(x[1].bounds[2] - x[1].bounds[0])),
    ]

    best_result: Optional[Dict[str, Any]] = None

    for strategy_name, key_fn in strategies:
        ordered = sorted(prepared_items, key=key_fn)
        placed_polys: List[Polygon] = []
        placed_records: List[Dict[str, Any]] = []
        unplaced: List[Dict[str, Any]] = []

        for idx, (item, base_poly) in enumerate(ordered):
            best_pos = None
            best_x = float("inf")

            cand_xs = sorted({0.0, *[p.bounds[2] + clearance for p in placed_polys]})
            cand_ys = sorted({0.0, *[p.bounds[3] + clearance for p in placed_polys]})

            flips = [False, True] if item.allowFlipX else [False]
            for flip_x in flips:
                work_poly = affinity.scale(base_poly, xfact=-1.0 if flip_x else 1.0, yfact=1.0, origin=(0, 0))
                for rot in item.allowedRotationsDeg:
                    rot_poly = _normalize_poly_origin(affinity.rotate(work_poly, rot, origin=(0, 0)))
                    _, _, pw, ph = rot_poly.bounds
                    if ph > usable_w + 0.01:
                        continue
                    buffered_rot = rot_poly.buffer(clearance * 0.49, join_style=2)

                    for cx in cand_xs:
                        if repeat_x > 0:
                            cx = math.ceil(cx / repeat_x) * repeat_x
                        if cx >= best_x:
                            break
                        for cy in cand_ys:
                            if cy + ph > usable_w + 0.01:
                                continue
                            candidate = affinity.translate(buffered_rot, xoff=cx, yoff=cy)
                            # Exact polygon collision check
                            collides = any(candidate.intersects(pp) for pp in placed_polys)
                            if not collides:
                                placed_exact = affinity.translate(rot_poly, xoff=cx, yoff=cy)
                                best_x = cx
                                best_pos = (cx, cy, pw, ph, rot, flip_x, placed_exact)
                                break

            if best_pos is None:
                _, _, bw, bh = _normalize_poly_origin(base_poly).bounds
                unplaced.append({
                    "pieceCode": item.pieceCode,
                    "pieceName": item.pieceName,
                    "size": item.size,
                    "reason": f"Height {round(bh, 1)}mm cannot fit usable width {round(usable_w, 1)}mm",
                })
            else:
                cx, cy, pw, ph, rot, flip_x, placed_exact = best_pos
                placed_polys.append(placed_exact)
                ext_coords = [{"x": round(px, 2), "y": round(py, 2)} for px, py in list(placed_exact.exterior.coords)[:-1]]
                placed_records.append({
                    "instanceId": f"{item.pieceId}-{idx}",
                    "pieceId": item.pieceId,
                    "pieceCode": item.pieceCode,
                    "pieceName": item.pieceName,
                    "size": item.size,
                    "fabricGroupId": item.fabricGroupId,
                    "xMm": round(cx, 2),
                    "yMm": round(cy, 2),
                    "widthMm": round(pw, 2),
                    "heightMm": round(ph, 2),
                    "rotationDeg": rot,
                    "flippedX": flip_x,
                    "cuttingOutlineMm": ext_coords,
                    "cuttingAreaSqM": round(placed_exact.area / 1_000_000.0, 6),
                })

        max_x = max((p.bounds[2] for p in placed_polys), default=0.0)
        marker_len_mm = round(max_x + end_loss * 2.0, 2)
        total_area_sqm = sum(r["cuttingAreaSqM"] for r in placed_records)
        marker_area_sqm = (marker_len_mm / 1000.0) * (usable_w / 1000.0)
        eff_pct = round((total_area_sqm / marker_area_sqm) * 100.0, 2) if marker_area_sqm > 0 else 0.0

        candidate_summary = {
            "strategyName": strategy_name,
            "markerLengthMm": marker_len_mm,
            "markerEfficiencyPct": eff_pct,
            "unplacedCount": len(unplaced),
            "placedPieces": placed_records,
            "unplacedPieces": unplaced,
        }

        if best_result is None or (
            len(unplaced) < len(best_result["unplacedPieces"])
            or (len(unplaced) == len(best_result["unplacedPieces"]) and marker_len_mm < best_result["markerLengthMm"])
        ):
            best_result = candidate_summary

    return best_result or {
        "strategyName": "Empty",
        "markerLengthMm": 0.0,
        "markerEfficiencyPct": 0.0,
        "unplacedCount": 0,
        "placedPieces": [],
        "unplacedPieces": [],
    }


@app.post("/validate-dxf")
def validate_dxf(req: DxfValidateRequest) -> Dict[str, Any]:
    """
    Validates AAMA / ASTM D6673 DXF interoperability using ezdxf parser.
    Verifies readable ENTITIES, closed pattern outlines, layers, and grainlines.
    """
    try:
        doc = ezdxf.read(io.StringIO(req.dxfContent))
    except Exception as exc:
        return {"valid": False, "error": str(exc), "entityCount": 0, "layers": []}

    msp = doc.modelspace()
    entities = list(msp)
    layers = sorted({e.dxf.layer for e in entities if hasattr(e.dxf, "layer")})
    closed_polylines = 0
    for e in entities:
        if e.dxftype() in ("POLYLINE", "LWPOLYLINE") and getattr(e, "is_closed", False):
            closed_polylines += 1

    return {
        "valid": len(entities) > 0 and closed_polylines > 0,
        "dxfVersion": doc.dxfversion,
        "entityCount": len(entities),
        "closedPolylines": closed_polylines,
        "layers": layers,
        "interoperability": {
            "aamaAstmd6673LayersPresent": "1" in layers or "PATTERN_OUTLINE" in layers,
            "grainlineLayerPresent": "7" in layers or "GRAINLINE" in layers,
            "notchLayerPresent": "4" in layers or "NOTCHES" in layers,
        },
    }
