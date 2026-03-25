# ============================================================
# FICHIER 1 : backend/app/api/routes/public.py
# Route de vérification publique (sans authentification)
# ============================================================

from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.responses import JSONResponse
import os, uuid, hashlib, time, json

router = APIRouter(prefix="/public", tags=["Verification publique"])

UPLOAD_DIR = "./uploads/public"
MAX_SIZE_MB = 10
ALLOWED_EXT = ["jpg", "jpeg", "png", "pdf", "webp"]


def compute_sha256(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(8192), b""):
            h.update(chunk)
    return h.hexdigest()


def run_public_pipeline(file_path: str, doc_id: str) -> dict:
    from app.services.ai.efficientnet import EfficientNetClassifier
    from app.services.ai.ocr import OCRExtractor
    from app.services.validation.rules import DocumentValidator
    from app.services.ai.exif_analyzer import ExifAnalyzer

    results = {
        "id": doc_id,
        "status": "traitement",
        "document_type": "inconnu",
        "confidence": 0.0,
        "score": 0.0,
        "extracted_data": {},
        "anomalies": [],
        "sha256": compute_sha256(file_path),
        "processing_time_ms": None,
    }

    try:
        start = time.time()

        # OCR
        ocr = OCRExtractor()
        ocr_res = ocr.extract(file_path)
        raw_text = ocr_res.get("raw_text", "")

        # Classification
        classifier = EfficientNetClassifier()
        doc_type, conf = classifier.classify(file_path, raw_text)
        results["document_type"] = doc_type.value
        results["confidence"] = conf

        # Extraction champs
        ocr_struct = ocr.extract(file_path, doc_type)
        results["extracted_data"] = ocr_struct.get("fields", {}) or {}

        # Analyse EXIF (falsification)
        exif = ExifAnalyzer()
        exif_res = exif.analyze(file_path)
        if exif_res.get("anomalies"):
            results["anomalies"].extend(exif_res["anomalies"])

        # Validation règles métier
        validator = DocumentValidator()
        val = validator.validate(
            fields=results["extracted_data"],
            doc_type=doc_type,
            raw_text=raw_text,
            file_path=file_path,
        )
        results["anomalies"].extend(val.get("anomalies", []))
        base_score = val.get("score", 0.0)

        # Score final
        exif_penalty = 0.3 if exif_res.get("is_suspicious") else 0.0
        final = round(max(0.0, min(1.0, base_score - exif_penalty)), 3)
        results["score"] = final

        # Statut final
        critical = [a for a in results["anomalies"] if "CRITIQUE" in a.upper()]
        if final >= 0.65 and not critical:
            results["status"] = "valide"
        elif critical or exif_res.get("is_suspicious"):
            results["status"] = "invalide"
        elif results["anomalies"]:
            results["status"] = "suspect"
        else:
            results["status"] = "invalide"

        results["processing_time_ms"] = round((time.time() - start) * 1000, 1)

    except Exception as e:
        results["status"] = "erreur"
        results["anomalies"].append(f"Erreur de traitement: {str(e)}")

    # Sauvegarder résultat temporaire (nettoyé après 1h par cron)
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    result_path = os.path.join(UPLOAD_DIR, f"{doc_id}_result.json")
    with open(result_path, "w") as f:
        json.dump(results, f, ensure_ascii=False)

    # Supprimer le fichier uploadé immédiatement après traitement
    try:
        if os.path.exists(file_path):
            os.remove(file_path)
    except Exception:
        pass

    return results


@router.post("/verify")
async def public_verify(file: UploadFile = File(...)):
    """
    Vérification publique d'un document sans authentification.
    Le fichier est traité et supprimé immédiatement.
    Aucune donnée n'est conservée en base de données.
    """
    # Validation extension
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_EXT:
        raise HTTPException(
            status_code=400,
            detail=f"Format non supporté: .{ext}. Formats acceptés: {', '.join(ALLOWED_EXT)}"
        )

    # Lecture et validation taille
    content = await file.read()
    if len(content) > MAX_SIZE_MB * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail=f"Fichier trop volumineux (max {MAX_SIZE_MB} Mo)"
        )

    # Sauvegarde temporaire
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    doc_id = str(uuid.uuid4())
    file_path = os.path.join(UPLOAD_DIR, f"{doc_id}.{ext}")

    with open(file_path, "wb") as f:
        f.write(content)

    # Traitement synchrone (résultat immédiat pour la landing page)
    results = run_public_pipeline(file_path, doc_id)

    return JSONResponse(content=results)


@router.get("/verify/{doc_id}")
async def get_public_result(doc_id: str):
    """Récupère un résultat de vérification publique par son ID."""
    result_path = os.path.join(UPLOAD_DIR, f"{doc_id}_result.json")
    if not os.path.exists(result_path):
        raise HTTPException(status_code=404, detail="Résultat introuvable ou expiré")
    with open(result_path) as f:
        return json.load(f)


# ============================================================
# INSTRUCTIONS D'INTÉGRATION COMPLÈTES
# ============================================================
#
# ── ÉTAPE 1 : Enregistrer la route dans main.py ─────────────
#
#   Dans backend/app/main.py, ajouter APRÈS les imports existants :
#
#     from .api.routes import auth, documents, reports, admin, public
#
#   Puis ajouter APRÈS les autres app.include_router(...) :
#
#     app.include_router(public.router, prefix=PREFIX)
#
# ── ÉTAPE 2 : Créer les dossiers frontend ───────────────────
#
#   mkdir frontend/src/components/landing
#
# ── ÉTAPE 3 : Copier les fichiers frontend ──────────────────
#
#   Copier LandingVerifySection.jsx dans :
#     frontend/src/components/landing/LandingVerifySection.jsx
#
#   Copier LandingVerifySection.module.css dans :
#     frontend/src/components/landing/LandingVerifySection.module.css
#
# ── ÉTAPE 4 : Intégrer dans LandingPage.jsx ─────────────────
#
#   Dans frontend/src/pages/LandingPage.jsx :
#
#   1. Ajouter l'import en haut du fichier :
#
#      import { LandingVerifySection } from
#        "../components/landing/LandingVerifySection"
#
#   2. Ajouter le composant APRÈS la section .hero et AVANT .logoBand :
#
#      {/* === SECTION VÉRIFICATION === */}
#      <LandingVerifySection />
#
#      Exemple de placement dans LandingPage.jsx :
#
#        ...
#        </section>  {/* fin section hero */}
#
#        <LandingVerifySection />
#
#        <section className={styles.logoBand}>
#        ...
#
# ── ÉTAPE 5 : Rebuild le frontend ───────────────────────────
#
#   PowerShell :
#
#     docker-compose up -d --build backend
#     docker-compose build --no-cache frontend
#     docker-compose up -d frontend
#
# ── ÉTAPE 6 : Tester ────────────────────────────────────────
#
#   Ouvrir http://localhost:3000
#   La section de vérification apparaît entre le Hero et la bande logos
#   Tester avec un fichier JPG quelconque
#
# ============================================================
