content = open("/app/app/api/routes/documents.py").read()
old = """        ocr = OCRExtractor()
        ocr_result = ocr.extract(doc.file_path)
        raw_text = ocr_result.get(chr(39)raw_text chr(39), chr(39)chr(39))
        validation_details[chr(39)ocr_confidence chr(39)] = ocr_result.get(chr(39)confidence chr(39), 0)
        validation_details[chr(39)texte_extrait chr(39)] = bool(raw_text)"""
old = old.replace("chr(39)", chr(39)).replace(" chr(39)", chr(39))
new = """        from ...services.ai.hybrid_ocr import HybridOCR
        hybrid = HybridOCR()
        ocr_result = hybrid.extract_text(doc.file_path)
        raw_text = ocr_result.get(chr(39)text chr(39), chr(39)chr(39))
        validation_details[chr(39)ocr_engine chr(39)] = ocr_result.get(chr(39)engine chr(39), chr(39)none chr(39))
        validation_details[chr(39)ocr_confidence chr(39)] = ocr_result.get(chr(39)confidence chr(39), 0)
        validation_details[chr(39)texte_extrait chr(39)] = bool(raw_text and len(raw_text) > 20)
        if not raw_text or len(raw_text) < 20:
            all_anomalies.append(chr(39)Image illisible - utilisez un scan ou photo nette chr(39))"""
new = new.replace("chr(39)", chr(39)).replace(" chr(39)", chr(39))
result = content.replace(old, new)
if result != content:
    open("/app/app/api/routes/documents.py", "w").write(result)
    print("Patch OK")
else:
    print("ECHEC - old non trouve")
    print("Test:", repr(old[:80]))
