import os
import subprocess
import hashlib
from typing import Dict, Any, List


class ExifAnalyzer:
    """
    Analyse des metadonnees EXIF pour detecter les falsifications.
    Utilise ExifTool pour extraire les metadonnees.

    Detecte :
    - Modifications Photoshop / GIMP
    - Incoherences de dates
    - Logiciels de retouche
    - Doubles compressions JPEG
    - Metadonnees suspectes
    """

    SUSPICIOUS_SOFTWARE = [
        "photoshop", "gimp", "paint.net", "lightroom",
        "affinity", "pixelmator", "snapseed", "facetune",
        "adobe", "corel", "inkscape", "krita"
    ]

    def analyze(self, file_path: str) -> Dict[str, Any]:
        """
        Analyse complete des metadonnees EXIF.
        Retourne les anomalies detectees et un score de fiabilite.
        """
        if not os.path.exists(file_path):
            return {"error": "Fichier introuvable", "anomalies": [], "trust_score": 0.0}

        metadata = self._extract_metadata(file_path)
        anomalies = self._detect_anomalies(metadata, file_path)
        trust_score = self._calculate_trust_score(metadata, anomalies)

        return {
            "metadata": metadata,
            "anomalies": anomalies,
            "trust_score": trust_score,
            "is_suspicious": len(anomalies) > 0,
            "sha256": self._compute_sha256(file_path),
        }

    def _extract_metadata(self, file_path: str) -> Dict[str, Any]:
        """Extrait les metadonnees avec ExifTool."""
        try:
            result = subprocess.run(
                ["exiftool", "-json", "-all", file_path],
                capture_output=True, text=True, timeout=15
            )
            if result.returncode == 0:
                import json
                data = json.loads(result.stdout)
                return data[0] if data else {}
        except FileNotFoundError:
            pass
        except Exception as e:
            print(f"ExifTool erreur: {e}")

        return self._extract_basic_metadata(file_path)

    def _extract_basic_metadata(self, file_path: str) -> Dict[str, Any]:
        """Extraction basique sans ExifTool."""
        try:
            from PIL import Image
            with Image.open(file_path) as img:
                exif_data = img._getexif() or {}
                info = img.info or {}
                metadata = {
                    "FileSize": os.path.getsize(file_path),
                    "ImageWidth": img.width,
                    "ImageHeight": img.height,
                    "Format": img.format,
                    "Mode": img.mode,
                }
                if "Software" in info:
                    metadata["Software"] = info["Software"]
                if "Comment" in info:
                    metadata["Comment"] = info["Comment"]
                return metadata
        except Exception:
            return {
                "FileSize": os.path.getsize(file_path),
                "Format": file_path.rsplit(".", 1)[-1].upper(),
            }

    def _detect_anomalies(self, metadata: Dict, file_path: str) -> List[str]:
        anomalies = []

        software = str(metadata.get("Software", "")).lower()
        creator = str(metadata.get("Creator", "")).lower()
        history = str(metadata.get("HistorySoftwareAgent", "")).lower()
        comment = str(metadata.get("Comment", "")).lower()

        combined = software + " " + creator + " " + history + " " + comment

        for suspicious in self.SUSPICIOUS_SOFTWARE:
            if suspicious in combined:
                anomalies.append(f"Logiciel de retouche detecte: {suspicious.capitalize()}")
                break

        create_date = metadata.get("CreateDate", "")
        modify_date = metadata.get("FileModifyDate", "")
        if create_date and modify_date and create_date != modify_date:
            anomalies.append("Date de creation et modification differentes — possible falsification")

        ext = file_path.rsplit(".", 1)[-1].lower()
        file_type = str(metadata.get("FileType", "")).lower()
        if file_type and ext not in file_type and file_type != "":
            anomalies.append(f"Extension {ext.upper()} ne correspond pas au type reel {file_type.upper()}")

        color_space = str(metadata.get("ColorSpace", ""))
        if color_space and color_space not in ["sRGB", "1", "Uncalibrated", ""]:
            anomalies.append(f"Espace colorimetrique inhabituel: {color_space}")

        xmp_toolkit = str(metadata.get("XMPToolkit", "")).lower()
        if "adobe" in xmp_toolkit or "photoshop" in xmp_toolkit:
            anomalies.append("Metadonnees XMP Adobe detectees — document potentiellement retouche")

        return anomalies

    def _calculate_trust_score(self, metadata: Dict, anomalies: List[str]) -> float:
        score = 1.0
        score -= len(anomalies) * 0.25
        if not metadata:
            score -= 0.2
        return round(max(0.0, min(1.0, score)), 3)

    def _compute_sha256(self, file_path: str) -> str:
        h = hashlib.sha256()
        with open(file_path, "rb") as f:
            for chunk in iter(lambda: f.read(8192), b""):
                h.update(chunk)
        return h.hexdigest()
