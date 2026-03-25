f = open("/app/app/services/validation/rules.py", "r")
content = f.read()
f.close()

old = """    def _validate_facture(self, fields, doc_type, anomalies, checks):
        label = "senelec" if doc_type == DocumentType.SENELEC else "sones"
        checks[f"{label}_ref"] = bool(fields.get("ref_client") or fields.get("reference"))
        if not checks[f"{label}_ref"]:
            anomalies.append(f"Reference client {label.upper()} introuvable")
        montant = fields.get("montant", "").replace(" ", "")
        checks[f"{label}_montant"] = bool(re.match(r"^\\d+$", montant)) if montant else False
        if not checks[f"{label}_montant"]:
            anomalies.append(f"Montant {label.upper()} introuvable ou invalide")"""

new = """    def _validate_facture(self, fields, doc_type, anomalies, checks):
        label = "senelec" if doc_type == DocumentType.SENELEC else "sones"
        ref = (fields.get("ref_client") or fields.get("reference")
               or fields.get("reference_client") or fields.get("reference_abonne")
               or fields.get("numero_compteur") or "")
        checks[f"{label}_ref"] = bool(ref and len(str(ref).strip()) >= 4)
        if not checks[f"{label}_ref"]:
            anomalies.append(f"Reference client {label.upper()} introuvable")
        montant = str(fields.get("montant", "") or fields.get("montant_fcfa", "") or "").replace(" ", "")
        checks[f"{label}_montant"] = bool(re.match(r"^\\d+$", montant) and int(montant) > 0) if montant else False
        if not checks[f"{label}_montant"]:
            anomalies.append(f"Montant {label.upper()} introuvable ou invalide")"""

result = content.replace(old, new)
f = open("/app/app/services/validation/rules.py", "w")
f.write(result)
f.close()
print("OK" if result != content else "ECHEC")
