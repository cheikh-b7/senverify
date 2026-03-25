import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, ForeignKey, Enum as SAEnum, Text, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import enum
from ..core.database import Base


class DocumentType(str, enum.Enum):
    CNI = "cni"
    PASSEPORT = "passeport"
    NINA = "nina"
    SENELEC = "senelec"
    SONES = "sones"
    ATTESTATION = "attestation"
    INCONNU = "inconnu"


class VerificationStatus(str, enum.Enum):
    EN_ATTENTE = "en_attente"
    EN_COURS = "en_cours"
    VALIDE = "valide"
    INVALIDE = "invalide"
    SUSPECT = "suspect"
    ERREUR = "erreur"


class Document(Base):
    __tablename__ = "documents"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    filename = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size = Column(Float, nullable=True)
    mime_type = Column(String(100), nullable=True)
    sha256_hash = Column(String(64), nullable=True)
    document_type = Column(SAEnum(DocumentType), default=DocumentType.INCONNU)
    classification_confidence = Column(Float, nullable=True)
    status = Column(SAEnum(VerificationStatus), default=VerificationStatus.EN_ATTENTE)
    verification_score = Column(Float, nullable=True)
    extracted_data = Column(JSON, nullable=True)
    validation_details = Column(JSON, nullable=True)
    anomalies = Column(JSON, nullable=True)
    processing_time_ms = Column(Float, nullable=True)
    notes = Column(Text, nullable=True)
    uploaded_by_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    uploaded_by = relationship("User", back_populates="documents")

    def __repr__(self):
        return f"<Document {self.original_filename} ({self.document_type} - {self.status})>"
