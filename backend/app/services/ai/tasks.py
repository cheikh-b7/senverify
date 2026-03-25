import time
from ...core.celery_app import celery_app
from ...core.database import SessionLocal
from ...models.document import Document, VerificationStatus
from .classifier import DocumentClassifier
from .ocr import OCRExtractor
from ..validation.rules import DocumentValidator


@celery_app.task(bind=True, max_retries=3)
def process_document(self, document_id: str):
    db = SessionLocal()
    doc = None
    try:
        doc = db.query(Document).filter(Document.id == document_id).first()
        if not doc:
            return {"error": "Document introuvable"}

        doc.status = VerificationStatus.EN_COURS
        db.commit()

        start = time.time()

        ocr = OCRExtractor()
        ocr_result = ocr.extract(doc.file_path)
        raw_text = ocr_result.get("raw_text", "")

        classifier = DocumentClassifier()
        doc_type, confidence = classifier.classify(doc.file_path, raw_text)

        doc.document_type = doc_type
        doc.classification_confidence = confidence

        ocr_structured = ocr.extract(doc.file_path, doc_type)
        extracted_fields = ocr_structured.get("fields", {})

        validator = DocumentValidator()
        validation = validator.validate(
            fields=extracted_fields,
            doc_type=doc_type,
            raw_text=raw_text,
            file_path=doc.file_path,
        )

        elapsed_ms = (time.time() - start) * 1000

        doc.extracted_data     = extracted_fields if extracted_fields else None
        doc.validation_details = validation.get("checks")
        doc.anomalies          = validation.get("anomalies") or None
        doc.verification_score = validation.get("score")
        doc.processing_time_ms = round(elapsed_ms, 1)

        critical = [a for a in (validation.get("anomalies") or []) if "CRITIQUE" in a.upper()]

        if validation["is_valid"]:
            doc.status = VerificationStatus.VALIDE
        elif critical:
            doc.status = VerificationStatus.INVALIDE
        elif validation.get("anomalies"):
            doc.status = VerificationStatus.SUSPECT
        else:
            doc.status = VerificationStatus.INVALIDE

        db.commit()
        return {"status": doc.status.value, "score": doc.verification_score}

    except Exception as e:
        if doc:
            doc.status = VerificationStatus.ERREUR
            db.commit()
        raise self.retry(exc=e, countdown=5)
    finally:
        db.close()
