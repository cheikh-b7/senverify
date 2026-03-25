import os
from typing import Dict, Any, Optional
from ...models.document import DocumentType


class HybridOCR:
    """
    OCR Hybride : Tesseract (prioritaire) + PaddleOCR (fallback)
    Strategie :
    1. Tesseract (meilleur pour polices standards)
    2. PaddleOCR (meilleur pour textes complexes/inclines)
    3. Simulation (mode demo)
    """

    def __init__(self):
        self._tesseract = None
        self._paddle = None

    def _get_tesseract(self):
        if self._tesseract is None:
            from .tesseract_ocr import TesseractOCR
            self._tesseract = TesseractOCR()
        return self._tesseract

    def _get_paddle(self):
        if self._paddle is None:
            try:
                from paddleocr import PaddleOCR
                self._paddle = PaddleOCR(use_angle_cls=True, lang="en", show_log=False, use_gpu=False)
            except Exception as e:
                print(f"PaddleOCR non disponible: {e}")
                self._paddle = False
        return self._paddle if self._paddle else None

    def extract_text(self, file_path: str) -> Dict[str, Any]:
        if not os.path.exists(file_path):
            return {"text": "", "engine": "none", "confidence": 0.0}

        ext = file_path.rsplit(".", 1)[-1].lower()

        if ext == "pdf":
            return self._extract_pdf(file_path)

        preprocessed = self._preprocess(file_path)

        tess = self._get_tesseract()
        if tess.is_available():
            text = tess.extract(preprocessed)
            score = tess._score_text(text)
            if score > 0.3:
                if preprocessed != file_path and os.path.exists(preprocessed):
                    try: os.remove(preprocessed)
                    except: pass
                return {"text": text, "engine": "tesseract", "confidence": score}

        paddle = self._get_paddle()
        if paddle:
            text = self._paddle_extract(paddle, preprocessed)
            score = self._score_paddle(text)
            if score > 0.2:
                if preprocessed != file_path and os.path.exists(preprocessed):
                    try: os.remove(preprocessed)
                    except: pass
                return {"text": text, "engine": "paddleocr", "confidence": score}

        if preprocessed != file_path and os.path.exists(preprocessed):
            try: os.remove(preprocessed)
            except: pass

        return {"text": "", "engine": "none", "confidence": 0.0}

    def _extract_pdf(self, file_path: str) -> Dict[str, Any]:
        tess = self._get_tesseract()
        if tess.is_available():
            text = tess.extract_pdf(file_path)
            score = tess._score_text(text)
            if score > 0.2:
                return {"text": text, "engine": "tesseract_pdf", "confidence": score}

        try:
            import fitz
            doc = fitz.open(file_path)
            all_text = []
            for page in doc:
                t = page.get_text()
                if t.strip():
                    all_text.append(t.strip())
            text = "\n".join(all_text)
            if text.strip():
                return {"text": text, "engine": "pymupdf", "confidence": 0.8}
        except Exception as e:
            print(f"PyMuPDF erreur: {e}")

        return {"text": "", "engine": "none", "confidence": 0.0}

    def _preprocess(self, file_path: str) -> str:
        try:
            from .preprocessor import ImagePreprocessor
            ext = file_path.rsplit(".", 1)[-1].lower()
            if ext in ["jpg", "jpeg", "png", "webp", "bmp"]:
                pre = ImagePreprocessor()
                return pre.preprocess_for_ocr(file_path)
        except Exception as e:
            print(f"Preprocessing erreur: {e}")
        return file_path

    def _paddle_extract(self, ocr, file_path: str) -> str:
        try:
            result = ocr.ocr(file_path, cls=True)
            if not result or not result[0]:
                return ""
            lines = []
            for line in result[0]:
                if line and len(line) > 1:
                    text, conf = line[1]
                    if conf > 0.4:
                        lines.append(text)
            return "\n".join(lines)
        except Exception as e:
            print(f"PaddleOCR erreur: {e}")
            return ""

    def _score_paddle(self, text: str) -> float:
        if not text or len(text) < 10:
            return 0.0
        words = text.split()
        if not words:
            return 0.0
        alpha = sum(1 for w in words if any(c.isalpha() for c in w))
        return round(min(alpha / len(words), 0.99), 3)
