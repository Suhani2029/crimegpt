import os
import logging
from PIL import Image
import pypdf
import pytesseract

logger = logging.getLogger("crimegpt.ocr")

# Flag to verify if Tesseract OCR binary is available
TESSERACT_AVAILABLE = False
TESSERACT_ERROR_MSG = (
    "Tesseract OCR engine is not detected on the host system PATH. "
    "To enable optical character recognition for scanned images: "
    "1. Download and install Tesseract OCR. "
    "2. Add the installation directory to your system's PATH environment variable."
)

try:
    # Attempt to check tesseract version to verify availability
    version = pytesseract.get_tesseract_version()
    TESSERACT_AVAILABLE = True
    logger.info(f"Tesseract OCR detected, version: {version}")
except Exception as e:
    logger.warning(f"Tesseract OCR not configured/available: {str(e)}")
    TESSERACT_AVAILABLE = False

def extract_text_from_image(image_path: str) -> dict:
    """
    Extracts text from an image file using pytesseract.
    Fails gracefully if Tesseract is not installed.
    """
    if not TESSERACT_AVAILABLE:
        return {
            "success": False,
            "text": "",
            "error": "Tesseract OCR binary not found.",
            "instructions": TESSERACT_ERROR_MSG
        }
    
    try:
        if not os.path.exists(image_path):
            return {
                "success": False,
                "text": "",
                "error": f"Image file not found: {image_path}"
            }
        
        with Image.open(image_path) as img:
            extracted_text = pytesseract.image_to_string(img)
            
        return {
            "success": True,
            "text": extracted_text.strip(),
            "error": None
        }
    except Exception as e:
        logger.error(f"Error executing OCR on image {image_path}: {str(e)}")
        return {
            "success": False,
            "text": "",
            "error": f"OCR failed: {str(e)}"
        }

def extract_text_from_pdf(pdf_path: str) -> dict:
    """
    Extracts text from a PDF file.
    First attempts direct digital text extraction.
    If no text is found (e.g. scanned PDF), returns a notice.
    """
    try:
        if not os.path.exists(pdf_path):
            return {
                "success": False,
                "text": "",
                "error": f"PDF file not found: {pdf_path}"
            }
        
        extracted_text_list = []
        with open(pdf_path, "rb") as f:
            reader = pypdf.PdfReader(f)
            num_pages = len(reader.pages)
            for page_num in range(num_pages):
                page = reader.pages[page_num]
                text = page.extract_text()
                if text:
                    extracted_text_list.append(text)
                    
        full_text = "\n\n".join(extracted_text_list).strip()
        
        if not full_text:
            # Scanned PDF or PDF with no digital text
            return {
                "success": True,
                "text": "",
                "is_scanned": True,
                "error": "This PDF appears to contain only scanned images. Digital text extraction returned empty.",
                "instructions": "To extract text from this PDF, please extract pages as images and process them using Tesseract OCR."
            }
            
        return {
            "success": True,
            "text": full_text,
            "is_scanned": False,
            "error": None
        }
    except Exception as e:
        logger.error(f"Error extracting text from PDF {pdf_path}: {str(e)}")
        return {
            "success": False,
            "text": "",
            "error": f"PDF Text Extraction failed: {str(e)}"
        }

def extract_evidence_text(file_path: str) -> dict:
    """
    Helper function to routing extraction based on file extension
    """
    ext = os.path.splitext(file_path)[1].lower()
    if ext in [".pdf"]:
        return extract_text_from_pdf(file_path)
    elif ext in [".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tiff"]:
        return extract_text_from_image(file_path)
    else:
        return {
            "success": False,
            "text": "",
            "error": f"Unsupported file type for text extraction: {ext}"
        }
