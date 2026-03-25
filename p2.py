f = open("/app/app/api/routes/documents.py", "r")
content = f.read()
f.close()
idx = content.find("ocr = OCRExtractor()")
end = content.find("classifier = EfficientNetClassifier()")
old_block = content[idx-2:end]
new_block = """  from ...services.ai.hybrid_ocr import HybridOCR
        hybrid = HybridOCR()
        ocr_result = hybrid.extract_text(doc.file_path)
        raw_text = ocr_result.get("text", "")
        validation_details["ocr_engine"] = ocr_result.get("engine", "none")
        validation_details["ocr_confidence"] = ocr_result.get("confidence", 0)
        validation_details["texte_extrait"] = bool(raw_text and len(raw_text) > 20)
        if not raw_text or len(raw_text) < 20:
            all_anomalies.append("Image illisible - utilisez scan ou photo nette")

        """
result = content[:idx-2] + new_block + content[end:]
f = open("/app/app/api/routes/documents.py", "w")
f.write(result)
f.close()
print("OK - taille:", len(result))
