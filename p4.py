f = open("/app/app/services/ai/tesseract_ocr.py", "r")
content = f.read()
f.close()

old = """    def _score_text(self, text: str) -> float:
        if not text or len(text) < 10:
            return 0.0
        words = text.split()
        if not words:
            return 0.0
        alpha_words = sum(1 for w in words if any(c.isalpha() for c in w))
        base = alpha_words / len(words)
        senegal_kw = ["senegal", "republique", "nationale", "dakar", "fcfa",
                      "nina", "senelec", "sones", "carte", "identite",
                      "passeport", "attestation", "naissance"]
        bonus = sum(0.1 for kw in senegal_kw if kw in text.lower())
        return round(min(base + bonus, 1.0), 3)"""

new = """    def _score_text(self, text: str) -> float:
        if not text or len(text) < 10:
            return 0.0
        words = [w for w in text.split() if len(w) > 1]
        if not words:
            return 0.0
        real_words = sum(1 for w in words if len(w) >= 3 and sum(1 for c in w if c.isalpha()) >= 2)
        base = real_words / len(words)
        senegal_kw = ["senegal", "republique", "nationale", "dakar", "fcfa",
                      "nina", "senelec", "sones", "carte", "identite",
                      "passeport", "attestation", "naissance", "reference",
                      "facture", "montant", "consommation"]
        bonus = sum(0.15 for kw in senegal_kw if kw in text.lower())
        noise_chars = sum(1 for c in text if c in "~@#^*_|\\<>{}[]")
        noise_penalty = min(noise_chars / max(len(text), 1) * 5, 0.5)
        score = base + bonus - noise_penalty
        return round(max(0.0, min(score, 1.0)), 3)"""

result = content.replace(old, new)
f = open("/app/app/services/ai/tesseract_ocr.py", "w")
f.write(result)
f.close()
print("OK" if result != content else "ECHEC")
