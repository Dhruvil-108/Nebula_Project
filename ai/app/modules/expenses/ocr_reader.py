import base64
import re

import fitz  # PyMuPDF
from rapidocr_onnxruntime import RapidOCR

_ocr_instance: RapidOCR | None = None


def get_ocr_engine() -> RapidOCR:
    """Singleton instance of RapidOCR."""
    global _ocr_instance
    if _ocr_instance is None:
        _ocr_instance = RapidOCR()
    return _ocr_instance


def extract_text_from_receipt_bytes(data_bytes: bytes, mime_type: str = "image/jpeg") -> str:
    """Extract raw text from PDF or image using PyMuPDF and RapidOCR."""
    if not data_bytes:
        return ""

    # 1. PDF Handling
    is_pdf = mime_type == "application/pdf" or data_bytes.startswith(b"%PDF")
    if is_pdf:
        try:
            doc = fitz.open(stream=data_bytes, filetype="pdf")
            extracted_pages = []
            for page in doc:
                text = page.get_text("text").strip()
                if len(text) > 30:
                    extracted_pages.append(text)
                else:
                    # Scanned PDF: Render page to pixmap and run RapidOCR
                    pix = page.get_pixmap(dpi=150)
                    png_bytes = pix.tobytes("png")
                    engine = get_ocr_engine()
                    ocr_res, _ = engine(png_bytes)
                    if ocr_res:
                        lines = [item[1] for item in ocr_res if len(item) > 1]
                        extracted_pages.append("\n".join(lines))
            return "\n\n".join(extracted_pages).strip()
        except Exception as e:
            print(f"[OcrReader] PDF text extraction failed: {e}")
            return ""

    # 2. Image Handling (JPEG, PNG, WebP)
    try:
        engine = get_ocr_engine()
        ocr_res, _ = engine(data_bytes)
        if ocr_res:
            lines = [item[1] for item in ocr_res if len(item) > 1]
            return "\n".join(lines).strip()
    except Exception as e:
        print(f"[OcrReader] RapidOCR image extraction failed: {e}")

    return ""


def extract_receipt_text_from_payload(receipt_base64: str | None, raw_text: str | None, mime_type: str = "image/jpeg") -> str:
    """Resolve raw text from pre-extracted string or base64 attachment."""
    if raw_text and raw_text.strip():
        return raw_text.strip()

    if not receipt_base64:
        return ""

    try:
        clean_b64 = re.sub(r"^data:[^;]+;base64,", "", receipt_base64.strip())
        raw_bytes = base64.b64decode(clean_b64)
        return extract_text_from_receipt_bytes(raw_bytes, mime_type)
    except Exception as e:
        print(f"[OcrReader] Base64 decode error: {e}")
        return ""
