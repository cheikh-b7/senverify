from typing import Tuple
from ...models.document import DocumentType

KEYWORDS = {
    DocumentType.CNI: [
        "republique du senegal", "carte nationale", "identite",
        "nationalite", "date de naissance", "lieu de naissance", "cni"
    ],
    DocumentType.PASSEPORT: [
        "passport", "passeport", "republique du senegal",
        "nationality", "travel document", "date of expiry"
    ],
    DocumentType.NINA: [
        "nina", "numero identification nationale",
        "identification nationale", "registre national"
    ],
    DocumentType.SENELEC: [
        "senelec", "electricite du senegal", "facture",
        "consommation kwh", "reference compteur", "electricite"
    ],
    DocumentType.SONES: [
        "sones", "societe nationale des eaux", "eau potable",
        "consommation eau", "compteur eau", "facture eau"
    ],
    DocumentType.ATTESTATION: [
        "attestation", "certifie", "certifions", "le soussigne",
        "attestons", "delivre", "certificat", "declaration"
    ],
}

class DocumentClassifier:
    def __init__(self):
        pass

    def classify(self, file_path: str, extracted_text: str = "") -> Tuple[DocumentType, float]:
        if not extracted_text:
            return self._classify_by_filename(file_path)
        return self._classify_by_keywords(extracted_text)

    def _classify_by_filename(self, file_path: str) -> Tuple[DocumentType, float]:
        import os
        name = os.path.basename(file_path).lower()
        for doc_type, keywords in KEYWORDS.items():
            if any(kw.replace(" ", "_") in name or kw.split()[0] in name for kw in keywords):
                return doc_type, 0.60
        return DocumentType.INCONNU, 0.0

    def _classify_by_keywords(self, text: str) -> Tuple[DocumentType, float]:
        text_lower = text.lower()
        scores = {}
        for doc_type, keywords in KEYWORDS.items():
            matches = sum(1 for kw in keywords if kw in text_lower)
            if matches > 0:
                scores[doc_type] = round(min(0.50 + (matches / len(keywords)) * 0.49, 0.99), 3)
        if not scores:
            return DocumentType.INCONNU, 0.0
        best = max(scores, key=scores.get)
        return best, scores[best]
