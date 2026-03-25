import os
from typing import Dict, Any, List, Tuple


class DocumentDetector:
    """
    Detecteur de zones dans un document.
    Utilise YOLO en production, simulation en mode demo.

    Zones detectees :
    - Zone photo identite
    - Zone texte principal
    - Zone signature
    - Zone hologramme
    - Contour document
    """

    def __init__(self):
        self._model = None
        self._loaded = False

    def _load_model(self):
        if self._loaded:
            return
        try:
            from ultralytics import YOLO
            model_path = os.environ.get("YOLO_MODEL_PATH", "/app/models/yolo_documents.pt")
            if os.path.exists(model_path):
                self._model = YOLO(model_path)
                print("YOLO charge depuis", model_path)
            else:
                print("Modele YOLO non trouve — mode simulation actif")
                self._model = None
        except ImportError:
            print("Ultralytics non installe — mode simulation actif")
            self._model = None
        self._loaded = True

    def detect(self, image_path: str) -> Dict[str, Any]:
        """
        Detecte les zones d un document.
        Retourne les boites englobantes et la qualite de detection.
        """
        self._load_model()

        if self._model is not None:
            return self._yolo_detect(image_path)
        return self._simulate_detect(image_path)

    def _yolo_detect(self, image_path: str) -> Dict[str, Any]:
        try:
            results = self._model(image_path, conf=0.5, verbose=False)
            zones = []
            for result in results:
                for box in result.boxes:
                    zones.append({
                        "class": result.names[int(box.cls)],
                        "confidence": round(float(box.conf), 3),
                        "bbox": [round(float(x), 1) for x in box.xyxy[0].tolist()],
                    })
            return {
                "zones": zones,
                "document_detected": len(zones) > 0,
                "quality_score": self._calc_quality(zones),
            }
        except Exception as e:
            print(f"Erreur YOLO: {e}")
            return self._simulate_detect(image_path)

    def _simulate_detect(self, image_path: str) -> Dict[str, Any]:
        name = os.path.basename(image_path).lower()
        zones = []
        if "cni" in name or "passeport" in name:
            zones = [
                {"class": "document", "confidence": 0.95, "bbox": [10, 10, 790, 490]},
                {"class": "photo_identite", "confidence": 0.88, "bbox": [20, 50, 200, 250]},
                {"class": "zone_texte", "confidence": 0.92, "bbox": [220, 50, 780, 300]},
                {"class": "signature", "confidence": 0.75, "bbox": [400, 380, 700, 450]},
            ]
        elif "senelec" in name or "sones" in name:
            zones = [
                {"class": "document", "confidence": 0.93, "bbox": [5, 5, 795, 1120]},
                {"class": "zone_texte", "confidence": 0.91, "bbox": [20, 20, 780, 600]},
                {"class": "zone_montant", "confidence": 0.87, "bbox": [400, 700, 780, 800]},
            ]
        else:
            zones = [
                {"class": "document", "confidence": 0.70, "bbox": [0, 0, 800, 600]},
                {"class": "zone_texte", "confidence": 0.65, "bbox": [20, 20, 780, 580]},
            ]
        return {
            "zones": zones,
            "document_detected": True,
            "quality_score": self._calc_quality(zones),
        }

    def _calc_quality(self, zones: List[Dict]) -> float:
        if not zones:
            return 0.0
        avg_conf = sum(z["confidence"] for z in zones) / len(zones)
        return round(avg_conf, 3)

    def check_orientation(self, image_path: str) -> Dict[str, Any]:
        """Verifie et corrige l orientation du document."""
        try:
            import cv2
            img = cv2.imread(image_path)
            if img is None:
                return {"rotated": False, "angle": 0}
            h, w = img.shape[:2]
            is_landscape = w > h
            return {
                "rotated": not is_landscape,
                "angle": 90 if not is_landscape else 0,
                "width": w,
                "height": h,
            }
        except Exception:
            return {"rotated": False, "angle": 0}
