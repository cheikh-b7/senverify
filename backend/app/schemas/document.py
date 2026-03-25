from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from datetime import datetime
import uuid
from ..models.document import DocumentType, VerificationStatus


class DocumentResponse(BaseModel):
    id: uuid.UUID
    filename: str
    original_filename: str
    document_type: DocumentType
    status: VerificationStatus
    classification_confidence: Optional[float] = None
    verification_score: Optional[float] = None
    extracted_data: Optional[Dict[str, Any]] = None
    validation_details: Optional[Dict[str, Any]] = None
    anomalies: Optional[List[str]] = None
    processing_time_ms: Optional[float] = None
    sha256_hash: Optional[str] = None
    file_size: Optional[float] = None
    notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class DocumentUpdate(BaseModel):
    notes: Optional[str] = None
    status: Optional[VerificationStatus] = None
