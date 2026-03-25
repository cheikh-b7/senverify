f = open("/app/app/api/routes/documents.py", "r")
content = f.read()
f.close()
old = "        ocr_structured = ocr.extract(doc.file_path, doc_type)\n        extracted_fields = ocr_structured.get(" + chr(39) + "fields" + chr(39) + ", {})"
new = "        from ...services.ai.ocr import OCRExtractor as _OCR\n        _ocr2 = _OCR()\n        ocr_structured = _ocr2.extract(doc.file_path, doc_type)\n        extracted_fields = ocr_structured.get(" + chr(39) + "fields" + chr(39) + ", {})"
result = content.replace(old, new)
f = open("/app/app/api/routes/documents.py", "w")
f.write(result)
f.close()
print("OK" if result != content else "ECHEC")
