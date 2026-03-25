import os
import cv2
import numpy as np
from typing import Optional


class TesseractOCR:
    """
    OCR Tesseract optimise pour les documents administratifs senegalais.
    Meilleur que PaddleOCR pour les polices standards des documents officiels.
    """

    TESSERACT_CONFIGS = [
        "--oem 3 --psm 6 -l fra+eng",
        "--oem 3 --psm 4 -l fra+eng",
        "--oem 3 --psm 3 -l fra+eng",
        "--oem 1 --psm 6 -l fra+eng",
    ]

    def __init__(self):
        self._available = None

    def is_available(self) -> bool:
        if self._available is None:
            try:
                import pytesseract
                pytesseract.get_tesseract_version()
                self._available = True
            except Exception:
                self._available = False
        return self._available

    def extract(self, image_path: str) -> str:
        if not self.is_available():
            return ""
        try:
            import pytesseract
            from PIL import Image

            img = self._load_and_enhance(image_path)
            if img is None:
                return ""

            best_text = ""
            best_score = 0

            for config in self.TESSERACT_CONFIGS:
                try:
                    text = pytesseract.image_to_string(img, config=config)
                    text = text.strip()
                    score = self._score_text(text)
                    if score > best_score:
                        best_score = score
                        best_text = text
                except Exception:
                    continue

            return best_text if best_score > 0.2 else ""

        except Exception as e:
            print(f"Tesseract erreur: {e}")
            return ""

    def _load_and_enhance(self, image_path: str):
        try:
            from PIL import Image, ImageEnhance, ImageFilter
            import cv2

            img_cv = cv2.imread(image_path)
            if img_cv is None:
                return None

            h, w = img_cv.shape[:2]
            if w < 1200:
                scale = 1200 / w
                img_cv = cv2.resize(img_cv, (int(w*scale), int(h*scale)), interpolation=cv2.INTER_CUBIC)

            gray = cv2.cvtColor(img_cv, cv2.COLOR_BGR2GRAY)
            clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
            gray = clahe.apply(gray)
            gray = cv2.GaussianBlur(gray, (1,1), 0)
            kernel = np.array([[0,-1,0],[-1,5,-1],[0,-1,0]])
            gray = cv2.filter2D(gray, -1, kernel)

            pil_img = Image.fromarray(gray)
            enhancer = ImageEnhance.Contrast(pil_img)
            pil_img = enhancer.enhance(1.5)

            return pil_img

        except Exception as e:
            print(f"Enhancement erreur: {e}")
            try:
                from PIL import Image
                return Image.open(image_path)
            except:
                return None

    def _score_text(self, text: str) -> float:
        if not text or len(text) < 10:
            return 0.0
        words = [w for w in text.split() if len(w) > 1]
        if not words:
            return 0.0
        real_words = sum(1 for w in words if len(w) >= 3 and sum(1 for c in w if c.isalpha()) >= 2)
        base = real_words / len(words)
        senegal_kw = ["senegal", "republique", "nationale", "dakar", "fcfa",
                      "nina", "senelec", "sones", "carte", "identite",
                      "passeport", "attestation", "naissance", "reference",
                      "facture", "montant", "consommation"]
        bonus = sum(0.15 for kw in senegal_kw if kw in text.lower())
        noise_chars = sum(1 for c in text if c in "~@#^*_|\<>{}[]")
        noise_penalty = min(noise_chars / max(len(text), 1) * 5, 0.5)
        score = base + bonus - noise_penalty
        return round(max(0.0, min(score, 1.0)), 3)

    def extract_pdf(self, pdf_path: str) -> str:
        try:
            import fitz
            import pytesseract
            from PIL import Image
            import io

            doc = fitz.open(pdf_path)
            all_text = []

            for page in doc:
                text = page.get_text()
                if text.strip() and len(text.strip()) > 50:
                    all_text.append(text.strip())
                    continue

                pix = page.get_pixmap(matrix=fitz.Matrix(3, 3))
                img_data = pix.tobytes("png")
                img = Image.open(io.BytesIO(img_data))

                for config in self.TESSERACT_CONFIGS[:2]:
                    try:
                        text = pytesseract.image_to_string(img, config=config).strip()
                        if len(text) > 30:
                            all_text.append(text)
                            break
                    except:
                        continue

            return "\n".join(all_text)

        except Exception as e:
            print(f"PDF Tesseract erreur: {e}")
            return ""
