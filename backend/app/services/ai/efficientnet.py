import os
from typing import Tuple, List
from ...models.document import DocumentType


class EfficientNetClassifier:
    """
    Classification par EfficientNet/ResNet.
    Identifie le type de document avec un reseau de neurones.

    En production : charger un modele fine-tune sur les documents senegalais.
    En demo : classification par analyse visuelle simulee + mots-cles.
    """

    CLASSES = [
        DocumentType.CNI,
        DocumentType.PASSEPORT,
        DocumentType.NINA,
        DocumentType.SENELEC,
        DocumentType.SONES,
        DocumentType.ATTESTATION,
    ]

    def __init__(self):
        self._model = None
        self._loaded = False

    def _load_model(self):
        if self._loaded:
            return
        try:
            model_path = os.environ.get("EFFICIENTNET_MODEL_PATH", "/app/models/efficientnet_docs.pt")
            if os.path.exists(model_path):
                import torch
                import torchvision.models as models
                self._model = models.efficientnet_b0(weights=None)
                num_classes = len(self.CLASSES)
                self._model.classifier[1] = torch.nn.Linear(1280, num_classes)
                self._model.load_state_dict(torch.load(model_path, map_location="cpu"))
                self._model.eval()
                print("EfficientNet charge depuis", model_path)
            else:
                print("Modele EfficientNet non trouve — mode simulation actif")
                self._model = None
        except ImportError:
            print("PyTorch non installe — mode simulation actif")
            self._model = None
        self._loaded = True

    def classify(self, image_path: str, ocr_text: str = "") -> Tuple[DocumentType, float]:
        """
        Classifie un document.
        Retourne (type_document, score_confiance).
        """
        self._load_model()

        if self._model is not None:
            return self._efficientnet_classify(image_path)

        return self._keyword_classify(ocr_text, image_path)

    def _efficientnet_classify(self, image_path: str) -> Tuple[DocumentType, float]:
        try:
            import torch
            from PIL import Image
            import torchvision.transforms as T

            transform = T.Compose([
                T.Resize((224, 224)),
                T.ToTensor(),
                T.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
            ])

            img = Image.open(image_path).convert("RGB")
            x = transform(img).unsqueeze(0)

            with torch.no_grad():
                logits = self._model(x)
                probs = torch.softmax(logits, dim=1)
                conf, idx = probs.max(1)

            return self.CLASSES[idx.item()], round(conf.item(), 3)
        except Exception as e:
            print(f"Erreur EfficientNet: {e}")
            return self._keyword_classify("", image_path)

    def _keyword_classify(self, text: str, image_path: str = "") -> Tuple[DocumentType, float]:
        KEYWORDS = {
            DocumentType.CNI: ["republique du senegal", "carte nationale", "identite", "cni", "date de naissance"],
            DocumentType.PASSEPORT: ["passport", "passeport", "nationality", "date of expiry", "mrz"],
            DocumentType.NINA: ["nina", "numero identification nationale", "identification nationale"],
            DocumentType.SENELEC: ["senelec", "electricite", "kwh", "consommation", "compteur"],
            DocumentType.SONES: ["sones", "eaux du senegal", "eau potable", "m3"],
            DocumentType.ATTESTATION: ["attestation", "certifie", "soussigne", "certifions"],
        }

        text_lower = text.lower() if text else ""
        fname = os.path.basename(image_path).lower() if image_path else ""
        combined = text_lower + " " + fname

        scores = {}
        for doc_type, keywords in KEYWORDS.items():
            matches = sum(1 for kw in keywords if kw in combined)
            if matches > 0:
                scores[doc_type] = round(min(0.50 + (matches / len(keywords)) * 0.49, 0.99), 3)

        if not scores:
            return DocumentType.INCONNU, 0.0

        best = max(scores, key=scores.get)
        return best, scores[best]

    def get_top3(self, image_path: str, ocr_text: str = "") -> List[Tuple[DocumentType, float]]:
        """Retourne les 3 meilleurs types avec leurs scores."""
        KEYWORDS = {
            DocumentType.CNI: ["republique du senegal", "carte nationale", "identite", "cni"],
            DocumentType.PASSEPORT: ["passport", "passeport", "nationality", "date of expiry"],
            DocumentType.NINA: ["nina", "numero identification nationale"],
            DocumentType.SENELEC: ["senelec", "electricite", "kwh"],
            DocumentType.SONES: ["sones", "eaux du senegal", "eau potable"],
            DocumentType.ATTESTATION: ["attestation", "certifie", "soussigne"],
        }
        combined = ocr_text.lower() + " " + os.path.basename(image_path).lower()
        scores = {}
        for doc_type, keywords in KEYWORDS.items():
            matches = sum(1 for kw in keywords if kw in combined)
            if matches > 0:
                scores[doc_type] = round(min(0.50 + (matches / len(keywords)) * 0.49, 0.99), 3)

        sorted_scores = sorted(scores.items(), key=lambda x: x[1], reverse=True)
        return sorted_scores[:3]
