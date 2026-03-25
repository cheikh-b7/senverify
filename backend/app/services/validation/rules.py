import re
import hashlib
from datetime import date
from typing import Dict, Any, List
from ...models.document import DocumentType


class DocumentValidator:
    REGEX_CNI_NUM = re.compile(r"^\d[\d\s]{6,14}$")
    REGEX_NINA    = re.compile(r"^\d{15,20}$")
    REGEX_DATE_FR = re.compile(r"^\d{1,2}[/\-.]\d{1,2}[/\-.]\d{4}$")

    def validate(self, fields: Dict[str, Any], doc_type: DocumentType, raw_text: str = "", file_path: str = "") -> Dict[str, Any]:
        anomalies: List[str] = []
        checks: Dict[str, bool] = {}

        if doc_type == DocumentType.CNI:
            self._validate_cni(fields, anomalies, checks)
        elif doc_type == DocumentType.PASSEPORT:
            self._validate_passeport(fields, anomalies, checks)
        elif doc_type == DocumentType.NINA:
            self._validate_nina(fields, anomalies, checks)
        elif doc_type in (DocumentType.SENELEC, DocumentType.SONES):
            self._validate_facture(fields, doc_type, anomalies, checks)
        elif doc_type == DocumentType.ATTESTATION:
            self._validate_attestation(fields, anomalies, checks)

        self._check_expiration(fields, anomalies, checks)
        self._check_text(raw_text, anomalies, checks)
        if file_path:
            self._check_file(file_path, anomalies, checks)

        total  = len(checks)
        passed = sum(1 for v in checks.values() if v)
        score  = round(passed / total, 3) if total > 0 else 0.0

        critical = [a for a in anomalies if "CRITIQUE" in a.upper() or "EXPIRE" in a.upper()]
        if critical:
            score = max(0.0, score - 0.30)

        return {
            "is_valid": score >= 0.65 and not critical,
            "score": score,
            "anomalies": anomalies,
            "checks": checks,
        }

    def _validate_cni(self, fields, anomalies, checks):
        num = fields.get("numero_cni", "").replace(" ", "")
        checks["cni_numero"] = bool(self.REGEX_CNI_NUM.match(num)) if num else False
        if not checks["cni_numero"]:
            anomalies.append("Format du numero CNI invalide")
        checks["cni_nom"]    = bool(fields.get("nom"))
        checks["cni_prenom"] = bool(fields.get("prenom"))
        if not checks["cni_nom"]:    anomalies.append("Nom introuvable")
        if not checks["cni_prenom"]: anomalies.append("Prenom introuvable")
        dob = fields.get("date_naissance", "")
        checks["cni_date_naissance"] = bool(self.REGEX_DATE_FR.match(dob)) if dob else False
        if dob and checks["cni_date_naissance"]:
            try:
                parts = re.split(r"[/\-.]", dob)
                birth = date(int(parts[2]), int(parts[1]), int(parts[0]))
                age   = (date.today() - birth).days // 365
                checks["cni_age"] = age >= 15
                if not checks["cni_age"]:
                    anomalies.append(f"CRITIQUE — Age incoherent ({age} ans)")
            except: checks["cni_age"] = False

    def _validate_passeport(self, fields, anomalies, checks):
        checks["passeport_nom"]    = bool(fields.get("nom"))
        checks["passeport_prenom"] = bool(fields.get("prenom"))
        if not checks["passeport_nom"]: anomalies.append("Nom introuvable dans le passeport")
        num = fields.get("numero", "")
        checks["passeport_numero"] = bool(re.match(r"^[A-Z0-9]{6,9}$", num)) if num else False
        if num and not checks["passeport_numero"]:
            anomalies.append(f"Format numero passeport invalide: {num}")

    def _validate_nina(self, fields, anomalies, checks):
        nina = fields.get("nina", "").replace(" ", "")
        checks["nina_format"] = bool(self.REGEX_NINA.match(nina)) if nina else False
        if not checks["nina_format"]:
            anomalies.append("Format NINA invalide (15-20 chiffres requis)")
        checks["nina_nom"] = bool(fields.get("nom_complet"))
        if not checks["nina_nom"]: anomalies.append("Nom complet introuvable")

    def _validate_facture(self, fields, doc_type, anomalies, checks):
        label = "senelec" if doc_type == DocumentType.SENELEC else "sones"
        ref = (fields.get("ref_client") or fields.get("reference")
               or fields.get("reference_client") or fields.get("reference_abonne")
               or fields.get("numero_compteur") or "")
        checks[f"{label}_ref"] = bool(ref and len(str(ref).strip()) >= 4)
        if not checks[f"{label}_ref"]:
            anomalies.append(f"Reference client {label.upper()} introuvable")
        montant = str(fields.get("montant", "") or fields.get("montant_fcfa", "") or "").replace(" ", "")
        checks[f"{label}_montant"] = bool(re.match(r"^\d+$", montant) and int(montant) > 0) if montant else False
        if not checks[f"{label}_montant"]:
            anomalies.append(f"Montant {label.upper()} introuvable ou invalide")

    def _validate_attestation(self, fields, anomalies, checks):
        checks["att_signataire"] = bool(fields.get("signataire"))
        checks["att_date"]       = bool(fields.get("date"))
        if not checks["att_signataire"]: anomalies.append("Signataire introuvable")
        if not checks["att_date"]:       anomalies.append("Date introuvable")

    def _check_expiration(self, fields, anomalies, checks):
        exp = fields.get("date_expiration", "")
        if not exp: return
        try:
            parts = re.split(r"[/\-.]", exp)
            if len(parts) == 2:
                exp_date = date(int(parts[1]), int(parts[0]), 1)
            else:
                exp_date = date(int(parts[2]), int(parts[1]), int(parts[0]))
            checks["non_expire"] = exp_date >= date.today()
            if not checks["non_expire"]:
                anomalies.append(f"EXPIRE — Document expire depuis le {exp}")
        except: pass

    def _check_text(self, raw_text, anomalies, checks):
        checks["texte_extrait"] = bool(raw_text and len(raw_text) > 20)
        if not checks["texte_extrait"]:
            anomalies.append("Texte illisible ou image de mauvaise qualite")

    def _check_file(self, file_path, anomalies, checks):
        import os
        checks["fichier_valide"] = os.path.exists(file_path) and os.path.getsize(file_path) > 100
        if not checks["fichier_valide"]:
            anomalies.append("CRITIQUE — Fichier vide ou corrompu")
