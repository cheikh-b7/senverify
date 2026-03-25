import re

content = open("/app/app/services/ai/ocr.py").read()

new_func = """    def _extract_cni(self, text):
        fields = {}
        m = re.search(r"(?:nom|surname)[:\\s]+([A-Z][A-Z-]{1,30})(?:[\\s]*$|[\\n])", text, re.IGNORECASE|re.MULTILINE)
        if m and 1 < len(m.group(1).strip()) < 40: fields["nom"] = m.group(1).strip()
        m = re.search(r"(?:prenom|given)[:\\s]+([A-Za-z][A-Za-z-]{1,30})(?:[\\s]*$|[\\n])", text, re.IGNORECASE|re.MULTILINE)
        if m and 1 < len(m.group(1).strip()) < 40: fields["prenom"] = m.group(1).strip()
        m = re.search(r"(?:date.de.naissance|ne.le)[:\\s]*(\\d{1,2}[/-]\\d{1,2}[/-]\\d{4})", text, re.IGNORECASE)
        if m: fields["date_naissance"] = m.group(1).strip()
        m = re.search(r"(?:lieu.de.naissance|lieu)[:\\s]+([A-Z][A-Z-]{1,25})(?:[\\s]*$|[\\n])", text, re.IGNORECASE|re.MULTILINE)
        if m: fields["lieu_naissance"] = m.group(1).strip()
        m = re.search(r"(?:numero|num)[:\\s]+(\\d{6,15})(?:[\\s]*$|[\\n])", text, re.IGNORECASE|re.MULTILINE)
        if m: fields["numero_cni"] = m.group(1).strip().replace(" ", "")
        m = re.search(r"(?:expir|valable)[^\\d]*(\\d{1,2}[/-]\\d{4})", text, re.IGNORECASE)
        if m: fields["date_expiration"] = m.group(1).strip()
        m = re.search(r"(?:NINA|nina)[:\\s]+(\\d[\\d\\s]{14,24})", text, re.IGNORECASE)
        if m: fields["nina"] = m.group(1).strip().replace(" ", "")
        return fields
"""

pat = r"(    def _extract_cni\(self.*?)(    def _extract_passeport)"

def replacer(match):
    return new_func + "    def _extract_passeport"

new = re.sub(pat, replacer, content, flags=re.DOTALL)
if new != content:
    open("/app/app/services/ai/ocr.py", "w").write(new)
    print("Patch OK")
else:
    print("Pattern non trouve")
