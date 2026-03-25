import re

content = open("/app/app/services/ai/ocr.py").read()

new_func = """    def _extract_cni(self, text):
        import re as _re
        fields = {}
        m = _re.search(r"(?:nom|surname)[:" + r"\s]+([A-Z][A-Z\-]{1,30})(?:\s*$|" + r"\n)", text, _re.IGNORECASE|_re.MULTILINE)
        if m and 1 < len(m.group(1).strip()) < 40: fields["nom"] = m.group(1).strip()
        m = _re.search(r"(?:prenom|given)[:" + r"\s]+([A-Za-z][A-Za-z\-]{1,30})(?:\s*$|" + r"\n)", text, _re.IGNORECASE|_re.MULTILINE)
        if m and 1 < len(m.group(1).strip()) < 40: fields["prenom"] = m.group(1).strip()
        m = _re.search(r"(?:date.de.naissance|ne.le)[:" + r"\s]*(\d{1,2}[/\-]\d{1,2}[/\-]\d{4})", text, _re.IGNORECASE)
        if m: fields["date_naissance"] = m.group(1).strip()
        m = _re.search(r"(?:lieu.de.naissance|lieu)[:" + r"\s]+([A-Z][A-Z\-]{1,25})(?:\s*$|" + r"\n)", text, _re.IGNORECASE|_re.MULTILINE)
        if m: fields["lieu_naissance"] = m.group(1).strip()
        m = _re.search(r"(?:numero|num)[:" + r"\s]+(\d{6,15})(?:\s*$|" + r"\n)", text, _re.IGNORECASE|_re.MULTILINE)
        if m: fields["numero_cni"] = m.group(1).strip().replace(" ", "")
        m = _re.search(r"(?:expir|valable)[^\d]*(\d{1,2}[/\-]\d{4})", text, _re.IGNORECASE)
        if m: fields["date_expiration"] = m.group(1).strip()
        m = _re.search(r"(?:NINA|nina)[:" + r"\s]+(\d[\d\s]{14,24})", text, _re.IGNORECASE)
        if m: fields["nina"] = m.group(1).strip().replace(" ", "")
        return fields
"""

pat = r"(    def _extract_cni\(self.*?)(    def _extract_passeport)"
new = re.sub(pat, new_func + "    def _extract_passeport", content, flags=re.DOTALL)
if new != content:
    open("/app/app/services/ai/ocr.py", "w").write(new)
    print("Patch OK")
else:
    print("Pattern non trouve")
    idx = content.find("def _extract_cni")
    print("Position _extract_cni:", idx)
    idx2 = content.find("def _extract_passeport")
    print("Position _extract_passeport:", idx2)
