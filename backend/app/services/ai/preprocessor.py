import os
import cv2
import numpy as np
from typing import Tuple, Optional


class ImagePreprocessor:
    """
    Preprocesseur d images pour ameliorer la qualite OCR.

    Operations :
    1. Redressement automatique (deskewing)
    2. Amelioration du contraste (CLAHE)
    3. Reduction du bruit
    4. Binarisation adaptative
    5. Recadrage automatique du document
    """

    def preprocess(self, image_path: str, output_path: Optional[str] = None) -> str:
        img = cv2.imread(image_path)
        if img is None:
            return image_path

        img = self._resize_if_needed(img)
        img = self._correct_orientation(img)
        img = self._enhance_contrast(img)
        img = self._reduce_noise(img)
        img = self._sharpen(img)

        out_path = output_path or image_path.replace(".", "_processed.")
        cv2.imwrite(out_path, img)
        return out_path

    def preprocess_for_ocr(self, image_path: str) -> str:
        img = cv2.imread(image_path)
        if img is None:
            return image_path

        img = self._resize_if_needed(img, min_width=1200)
        img = self._correct_orientation(img)
        img = self._enhance_contrast(img)
        img = self._reduce_noise(img)
        img = self._sharpen(img)
        img = self._binarize_adaptive(img)

        out_path = image_path.rsplit(".", 1)[0] + "_ocr.png"
        cv2.imwrite(out_path, img)
        return out_path

    def _resize_if_needed(self, img: np.ndarray, min_width: int = 800) -> np.ndarray:
        h, w = img.shape[:2]
        if w < min_width:
            scale = min_width / w
            new_w = int(w * scale)
            new_h = int(h * scale)
            img = cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_CUBIC)
        if w > 3000:
            scale = 3000 / w
            new_w = int(w * scale)
            new_h = int(h * scale)
            img = cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_AREA)
        return img

    def _correct_orientation(self, img: np.ndarray) -> np.ndarray:
        try:
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            edges = cv2.Canny(gray, 50, 150, apertureSize=3)
            lines = cv2.HoughLinesP(edges, 1, np.pi/180, threshold=100, minLineLength=100, maxLineGap=10)
            if lines is None or len(lines) < 5:
                return img
            angles = []
            for line in lines:
                x1, y1, x2, y2 = line[0]
                if x2 != x1:
                    angle = np.degrees(np.arctan2(y2-y1, x2-x1))
                    if -45 < angle < 45:
                        angles.append(angle)
            if not angles:
                return img
            median_angle = np.median(angles)
            if abs(median_angle) < 0.5:
                return img
            h, w = img.shape[:2]
            center = (w // 2, h // 2)
            M = cv2.getRotationMatrix2D(center, median_angle, 1.0)
            rotated = cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
            return rotated
        except Exception:
            return img

    def _enhance_contrast(self, img: np.ndarray) -> np.ndarray:
        try:
            lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
            l, a, b = cv2.split(lab)
            clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
            l = clahe.apply(l)
            lab = cv2.merge([l, a, b])
            return cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
        except Exception:
            return img

    def _reduce_noise(self, img: np.ndarray) -> np.ndarray:
        try:
            return cv2.fastNlMeansDenoisingColored(img, None, 7, 7, 7, 21)
        except Exception:
            return img

    def _sharpen(self, img: np.ndarray) -> np.ndarray:
        try:
            kernel = np.array([[0,-1,0],[-1,5,-1],[0,-1,0]])
            return cv2.filter2D(img, -1, kernel)
        except Exception:
            return img

    def _binarize_adaptive(self, img: np.ndarray) -> np.ndarray:
        try:
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            binary = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 11, 2)
            return cv2.cvtColor(binary, cv2.COLOR_GRAY2BGR)
        except Exception:
            return img

    def detect_document_region(self, image_path: str) -> Optional[Tuple[int,int,int,int]]:
        try:
            img = cv2.imread(image_path)
            if img is None:
                return None
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            blur = cv2.GaussianBlur(gray, (5,5), 0)
            edges = cv2.Canny(blur, 50, 150)
            contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            if not contours:
                return None
            largest = max(contours, key=cv2.contourArea)
            x, y, w, h = cv2.boundingRect(largest)
            img_h, img_w = img.shape[:2]
            if w * h < 0.1 * img_w * img_h:
                return None
            return (x, y, w, h)
        except Exception:
            return None

    def get_image_quality_score(self, image_path: str) -> float:
        try:
            img = cv2.imread(image_path)
            if img is None:
                return 0.0
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
            blur_score = min(laplacian_var / 500.0, 1.0)
            h, w = img.shape[:2]
            size_score = min((w * h) / (1920 * 1080), 1.0)
            return round((blur_score * 0.7 + size_score * 0.3), 3)
        except Exception:
            return 0.5
