import os
import hashlib
import uuid
import time
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List
from ...core.database import get_db
from ...core.config import settings
from ...models.document import Document, VerificationStatus
from ...models.user import User, UserRole
from ...schemas.document import DocumentResponse, DocumentUpdate
from ...api.dependencies.auth import get_current_user

router = APIRouter(prefix='/documents', tags=['Documents'])


def compute_sha256(file_path: str) -> str:
    h = hashlib.sha256()
    with open(file_path, 'rb') as f:
        for chunk in iter(lambda: f.read(8192), b''):
            h.update(chunk)
    return h.hexdigest()


def run_pipeline(document_id: str):
    from ...core.database import SessionLocal
    from ...services.ai.preprocessor import ImagePreprocessor
    from ...services.ai.detector import DocumentDetector
    from ...services.ai.efficientnet import EfficientNetClassifier
    from ...services.ai.ocr import OCRExtractor
    from ...services.ai.exif_analyzer import ExifAnalyzer
    from ...services.validation.rules import DocumentValidator

    db = SessionLocal()
    doc = None
    try:
        doc = db.query(Document).filter(Document.id == document_id).first()
        if not doc:
            return
        doc.status = VerificationStatus.EN_COURS
        db.commit()

        start = time.time()
        validation_details = {}
        all_anomalies = []

        pre = ImagePreprocessor()
        quality_score = pre.get_image_quality_score(doc.file_path)
        validation_details['qualite_image'] = quality_score
        if quality_score < 0.2:
            all_anomalies.append('Image de mauvaise qualite — resultat OCR peut etre inexact')

        detector = DocumentDetector()
        detection = detector.detect(doc.file_path)
        validation_details['yolo_detection'] = detection.get('document_detected', False)
        validation_details['zones_detectees'] = len(detection.get('zones', []))
        validation_details['qualite_detection'] = detection.get('quality_score', 0)
        if not detection.get('document_detected'):
            all_anomalies.append('Aucun document detecte dans l image')

        from ...services.ai.hybrid_ocr import HybridOCR
        hybrid = HybridOCR()
        ocr_result = hybrid.extract_text(doc.file_path)
        raw_text = ocr_result.get("text", "")
        validation_details["ocr_engine"] = ocr_result.get("engine", "none")
        validation_details["ocr_confidence"] = ocr_result.get("confidence", 0)
        validation_details["texte_extrait"] = bool(raw_text and len(raw_text) > 20)
        if not raw_text or len(raw_text) < 20:
            all_anomalies.append("Image illisible - utilisez scan ou photo nette")

        classifier = EfficientNetClassifier()
        doc_type, confidence = classifier.classify(doc.file_path, raw_text)
        doc.document_type = doc_type
        doc.classification_confidence = confidence
        validation_details['classification'] = doc_type.value
        validation_details['classification_confidence'] = confidence

        from ...services.ai.ocr import OCRExtractor as _OCR
        _ocr2 = _OCR()
        ocr_structured = _ocr2.extract(doc.file_path, doc_type)
        extracted_fields = ocr_structured.get('fields', {})

        exif = ExifAnalyzer()
        exif_result = exif.analyze(doc.file_path)
        validation_details['exif_trust_score'] = exif_result.get('trust_score', 1.0)
        validation_details['exif_suspicious'] = exif_result.get('is_suspicious', False)
        if exif_result.get('anomalies'):
            all_anomalies.extend(exif_result['anomalies'])

        validator = DocumentValidator()
        validation = validator.validate(
            fields=extracted_fields, doc_type=doc_type,
            raw_text=raw_text, file_path=doc.file_path,
        )
        all_anomalies.extend(validation.get('anomalies', []))
        validation_details.update(validation.get('checks', {}))

        base_score   = validation.get('score', 0.0)
        exif_penalty = 0.25 if exif_result.get('is_suspicious') else 0.0
        det_bonus    = 0.05 if detection.get('document_detected') else -0.10
        qual_bonus   = 0.05 if quality_score > 0.6 else 0.0
        final_score  = round(max(0.0, min(1.0, base_score - exif_penalty + det_bonus + qual_bonus)), 3)

        elapsed_ms = (time.time() - start) * 1000
        doc.extracted_data     = extracted_fields if extracted_fields else None
        doc.validation_details = validation_details
        doc.anomalies          = all_anomalies if all_anomalies else None
        doc.verification_score = final_score
        doc.processing_time_ms = round(elapsed_ms, 1)

        critical = [a for a in all_anomalies if 'CRITIQUE' in a.upper()]
        if final_score >= 0.65 and not critical:
            doc.status = VerificationStatus.VALIDE
        elif critical or exif_result.get('is_suspicious'):
            doc.status = VerificationStatus.INVALIDE
        elif all_anomalies:
            doc.status = VerificationStatus.SUSPECT
        else:
            doc.status = VerificationStatus.INVALIDE

        db.commit()
        print(f'Pipeline OK: {doc_type.value} score={final_score} temps={elapsed_ms:.0f}ms')

    except Exception as e:
        print(f'Erreur pipeline: {e}')
        import traceback; traceback.print_exc()
        if doc:
            doc.status = VerificationStatus.ERREUR
            db.commit()
    finally:
        db.close()


@router.post('/upload', response_model=DocumentResponse, status_code=201)
async def upload_document(
    file: UploadFile = File(...),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    allowed = settings.get_allowed_extensions()
    ext = file.filename.rsplit('.', 1)[-1].lower() if '.' in file.filename else ''
    if ext not in allowed:
        raise HTTPException(status_code=400, detail=f'Format non supporte: .{ext}')
    content = await file.read()
    if len(content) > settings.MAX_FILE_SIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail='Fichier trop volumineux')
    upload_dir = settings.UPLOAD_DIR
    os.makedirs(upload_dir, exist_ok=True)
    unique_name = f'{uuid.uuid4()}.{ext}'
    file_path = os.path.join(upload_dir, unique_name)
    with open(file_path, 'wb') as f:
        f.write(content)
    sha256 = compute_sha256(file_path)
    doc = Document(
        filename=unique_name, original_filename=file.filename,
        file_path=file_path, file_size=round(len(content)/1024, 2),
        mime_type=file.content_type, sha256_hash=sha256,
        uploaded_by_id=current_user.id, status=VerificationStatus.EN_ATTENTE,
    )
    db.add(doc); db.commit(); db.refresh(doc)
    background_tasks.add_task(run_pipeline, str(doc.id))
    return doc


@router.get('/', response_model=List[DocumentResponse])
def list_documents(skip: int=0, limit: int=100, db: Session=Depends(get_db), current_user: User=Depends(get_current_user)):
    query = db.query(Document)
    is_admin = current_user.is_superuser or current_user.role == UserRole.ADMIN
    is_agent = current_user.role == UserRole.AGENT
    if not (is_admin or is_agent):
        query = query.filter(Document.uploaded_by_id == current_user.id)
    return query.order_by(Document.created_at.desc()).offset(skip).limit(limit).all()


@router.get('/{document_id}', response_model=DocumentResponse)
def get_document(document_id: str, db: Session=Depends(get_db), current_user: User=Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc: raise HTTPException(status_code=404, detail='Document introuvable')
    is_admin = current_user.is_superuser or current_user.role == UserRole.ADMIN
    is_agent = current_user.role == UserRole.AGENT
    is_owner = str(doc.uploaded_by_id) == str(current_user.id)
    if not (is_admin or is_agent or is_owner):
        raise HTTPException(status_code=403, detail='Acces refuse')
    return doc


@router.patch('/{document_id}', response_model=DocumentResponse)
def update_document(document_id: str, update: DocumentUpdate, db: Session=Depends(get_db), current_user: User=Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc: raise HTTPException(status_code=404, detail='Document introuvable')
    is_admin = current_user.is_superuser or current_user.role == UserRole.ADMIN
    is_agent = current_user.role == UserRole.AGENT
    if not (is_admin or is_agent):
        raise HTTPException(status_code=403, detail='Action reservee aux agents et admins')
    for field, value in update.model_dump(exclude_none=True).items():
        setattr(doc, field, value)
    db.commit(); db.refresh(doc)
    return doc


@router.delete('/{document_id}', status_code=204)
def delete_document(document_id: str, db: Session=Depends(get_db), current_user: User=Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc: raise HTTPException(status_code=404, detail='Document introuvable')
    is_admin = current_user.is_superuser or current_user.role == UserRole.ADMIN
    is_owner = str(doc.uploaded_by_id) == str(current_user.id)
    if not (is_admin or is_owner):
        raise HTTPException(status_code=403, detail='Acces refuse')
    if os.path.exists(doc.file_path): os.remove(doc.file_path)
    db.delete(doc); db.commit()


def check_image_quality(file_path: str) -> dict:
    try:
        import cv2
        img = cv2.imread(file_path)
        if img is None:
            return {'ok': False, 'reason': 'Image illisible'}
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        lap = cv2.Laplacian(gray, cv2.CV_64F).var()
        h, w = img.shape[:2]
        edges = cv2.Canny(gray, 50, 150)
        edge_density = edges.sum() / (255 * edges.size)
        if lap < 100:
            return {'ok': False, 'reason': 'Image trop floue - prenez une photo plus nette'}
        if w < 400 or h < 200:
            return {'ok': False, 'reason': 'Image trop petite - utilisez une resolution plus haute'}
        return {'ok': True, 'sharpness': round(lap, 1), 'edge_density': round(edge_density, 4)}
    except Exception:
        return {'ok': True}
