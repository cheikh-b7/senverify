content = open("/app/app/api/routes/documents.py").read()

old = """        ocr = OCRExtractor()
        ocr_result = ocr.extract(doc.file_path)
        raw_text = ocr_result.get(\"raw_text\", \"\")
        validation_details[\"ocr_confidence\"] = ocr_result.get(\"confidence\", 0)
        validation_details[\"texte_extrait\"] = bool(raw_text)

        classifier = EfficientNetClassifier()
        doc_type, confidence = classifier.classify(doc.file_path, raw_text)"""

new = """        from ...services.ai.hybrid_ocr import HybridOCR
        hybrid = HybridOCR()
        ocr_result = hybrid.extract_text(doc.file_path)
        raw_text = ocr_result.get(\"text\", \"\")
        validation_details[\"ocr_engine\"] = ocr_result.get(\"engine\", \"none\")
        validation_details[\"ocr_confidence\"] = ocr_result.get(\"confidence\", 0)
        validation_details[\"texte_extrait\"] = bool(raw_text and len(raw_text) > 20)

        if not raw_text or len(raw_text) < 20:
            all_anomalies.append(\"Image illisible - utilisez un scan ou photo nette sur fond blanc\")

        classifier = EfficientNetClassifier()
        doc_type, confidence = classifier.classify(doc.file_path, raw_text)"""

if old in content:
    content = content.replace(old, new)
    open("/app/app/api/routes/documents.py", "w").write(content)
    print("Patch OK")
else:
    print("Pattern non trouve")
    # Chercher ce qui existe
    idx = content.find("ocr = OCRExtractor()")
    print("Position OCRExtractor:", idx)
