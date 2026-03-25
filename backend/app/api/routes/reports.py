from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from io import BytesIO
from datetime import datetime
from ...core.database import get_db
from ...models.document import Document, VerificationStatus
from ...models.user import User, UserRole
from ...api.dependencies.auth import get_current_user

router = APIRouter(prefix='/reports', tags=['Rapports'])


@router.get('/stats')
def get_stats(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    is_admin = current_user.is_superuser or current_user.role == UserRole.ADMIN
    is_agent = current_user.role == UserRole.AGENT
    base = db.query(Document)
    if not (is_admin or is_agent):
        base = base.filter(Document.uploaded_by_id == current_user.id)
    total      = base.count()
    valides    = base.filter(Document.status == VerificationStatus.VALIDE).count()
    invalides  = base.filter(Document.status == VerificationStatus.INVALIDE).count()
    suspects   = base.filter(Document.status == VerificationStatus.SUSPECT).count()
    en_cours   = base.filter(Document.status == VerificationStatus.EN_COURS).count()
    en_attente = base.filter(Document.status == VerificationStatus.EN_ATTENTE).count()
    return {
        'total': total, 'valides': valides, 'invalides': invalides,
        'suspects': suspects, 'en_cours': en_cours, 'en_attente': en_attente,
        'taux_validation': round((valides / total * 100), 1) if total > 0 else 0.0,
    }


@router.get('/stats/by-type')
def get_stats_by_type(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    from sqlalchemy import func
    is_admin = current_user.is_superuser or current_user.role == UserRole.ADMIN
    is_agent = current_user.role == UserRole.AGENT
    base = db.query(Document)
    if not (is_admin or is_agent):
        base = base.filter(Document.uploaded_by_id == current_user.id)
    results = base.with_entities(Document.document_type, func.count(Document.id).label('count')).group_by(Document.document_type).all()
    return [{'type': r[0].value if r[0] else 'inconnu', 'count': r[1]} for r in results]


@router.get('/export/pdf/{document_id}')
def export_pdf(document_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail='Document introuvable')
    is_admin = current_user.is_superuser or current_user.role == UserRole.ADMIN
    is_agent = current_user.role == UserRole.AGENT
    is_owner = str(doc.uploaded_by_id) == str(current_user.id)
    if not (is_admin or is_agent or is_owner):
        raise HTTPException(status_code=403, detail='Acces refuse')
    pdf_buffer = generate_pdf_report(doc, current_user)
    now = datetime.now()
    filename = 'rapport_' + now.strftime('%Y%m%d') + '.pdf'
    return StreamingResponse(pdf_buffer, media_type='application/pdf', headers={'Content-Disposition': 'attachment; filename=' + filename})


@router.get('/export/all-pdf')
def export_all_pdf(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    is_admin = current_user.is_superuser or current_user.role == UserRole.ADMIN
    is_agent = current_user.role == UserRole.AGENT
    base = db.query(Document)
    if not (is_admin or is_agent):
        base = base.filter(Document.uploaded_by_id == current_user.id)
    docs = base.order_by(Document.created_at.desc()).limit(50).all()
    pdf_buffer = generate_summary_pdf(docs, current_user)
    now = datetime.now()
    filename = 'rapport_global_' + now.strftime('%Y%m%d') + '.pdf'
    return StreamingResponse(pdf_buffer, media_type='application/pdf', headers={'Content-Disposition': 'attachment; filename=' + filename})


def fmt_date(d):
    if not d: return '-'
    return d.strftime('%d/%m/%Y %H:%M')

def fmt_date_short(d):
    if not d: return '-'
    return d.strftime('%d/%m/%Y')

def get_status_val(doc):
    return doc.status.value if hasattr(doc.status, 'value') else str(doc.status)

def get_type_val(doc):
    return doc.document_type.value.upper() if hasattr(doc.document_type, 'value') else str(doc.document_type)


def generate_pdf_report(doc, user):
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.lib.units import cm
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
    from reportlab.lib.enums import TA_CENTER

    buffer = BytesIO()
    pdf = SimpleDocTemplate(buffer, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm, leftMargin=2*cm, rightMargin=2*cm)

    GREEN  = colors.HexColor('#00855A')
    DARK   = colors.HexColor('#1e293b')
    GRAY   = colors.HexColor('#64748b')
    LIGHT  = colors.HexColor('#f8fafc')
    RED    = colors.HexColor('#ef4444')
    ORANGE = colors.HexColor('#f97316')
    GOLD   = colors.HexColor('#d4a017')
    WHITE  = colors.white

    STATUS_C = {'valide': GREEN, 'invalide': RED, 'suspect': ORANGE, 'en_cours': GOLD, 'en_attente': GRAY, 'erreur': RED}
    STATUS_L = {'valide': 'VALIDE', 'invalide': 'INVALIDE', 'suspect': 'SUSPECT', 'en_cours': 'EN COURS', 'en_attente': 'EN ATTENTE', 'erreur': 'ERREUR'}

    t1 = ParagraphStyle('t1', fontSize=22, textColor=GREEN, fontName='Helvetica-Bold', spaceAfter=4)
    t2 = ParagraphStyle('t2', fontSize=11, textColor=GRAY,  fontName='Helvetica', spaceAfter=2)
    t3 = ParagraphStyle('t3', fontSize=13, textColor=DARK,  fontName='Helvetica-Bold', spaceAfter=6, spaceBefore=12)
    t4 = ParagraphStyle('t4', fontSize=9,  textColor=GRAY,  fontName='Helvetica', spaceAfter=2)
    t5 = ParagraphStyle('t5', fontSize=16, textColor=DARK,  fontName='Helvetica-Bold', alignment=TA_CENTER, spaceAfter=6)
    t6 = ParagraphStyle('t6', fontSize=10, textColor=GRAY,  fontName='Helvetica', alignment=TA_CENTER, spaceAfter=16)
    tw = ParagraphStyle('tw', fontSize=10, textColor=WHITE, fontName='Helvetica-Bold')
    twc= ParagraphStyle('twc',fontSize=14, textColor=WHITE, fontName='Helvetica-Bold', alignment=TA_CENTER)

    story = []
    story.append(Paragraph('SenVerify', t1))
    story.append(Paragraph('Plateforme de verification automatique des documents administratifs senegalais', t2))
    story.append(HRFlowable(width='100%', thickness=2, color=GREEN, spaceAfter=12))
    story.append(Paragraph('RAPPORT DE VERIFICATION', t5))
    story.append(Paragraph('Genere le ' + fmt_date(datetime.now()), t6))

    sv = get_status_val(doc)
    sc = STATUS_C.get(sv, GRAY)
    sl = STATUS_L.get(sv, 'INCONNU')
    st = Table([[Paragraph('STATUT', tw), Paragraph(sl, twc)]], colWidths=[11*cm, 6*cm])
    st.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),sc),('PADDING',(0,0),(-1,-1),10),('ALIGN',(1,0),(1,0),'CENTER'),('VALIGN',(0,0),(-1,-1),'MIDDLE')]))
    story.append(st)
    story.append(Spacer(1,16))

    story.append(Paragraph('Informations du document', t3))
    rows = [
        ['Fichier', doc.original_filename],
        ['Type detecte', get_type_val(doc)],
        ['Score de validation', str(round((doc.verification_score or 0)*100)) + '%'],
        ['Confiance IA', str(round((doc.classification_confidence or 0)*100)) + '%'],
        ['Temps de traitement', str(round(doc.processing_time_ms or 0, 1)) + ' ms'],
        ['Taille fichier', str(round(doc.file_size or 0, 1)) + ' Ko'],
        ['Date de soumission', fmt_date(doc.created_at)],
        ['Verifie par', user.full_name],
    ]
    it = Table(rows, colWidths=[6*cm, 11*cm])
    it.setStyle(TableStyle([('BACKGROUND',(0,0),(0,-1),LIGHT),('FONTNAME',(0,0),(0,-1),'Helvetica-Bold'),('FONTNAME',(1,0),(1,-1),'Helvetica'),('FONTSIZE',(0,0),(-1,-1),10),('TEXTCOLOR',(0,0),(-1,-1),DARK),('GRID',(0,0),(-1,-1),0.5,colors.HexColor('#e2e8f0')),('PADDING',(0,0),(-1,-1),8),('ROWBACKGROUNDS',(0,0),(-1,-1),[WHITE,LIGHT])]))
    story.append(it)
    story.append(Spacer(1,12))

    if doc.extracted_data:
        story.append(Paragraph('Donnees extraites par OCR', t3))
        ed = [[k, str(v)] for k,v in doc.extracted_data.items()]
        if ed:
            et = Table(ed, colWidths=[6*cm,11*cm])
            et.setStyle(TableStyle([('BACKGROUND',(0,0),(0,-1),colors.HexColor('#e6f4ee')),('FONTNAME',(0,0),(0,-1),'Helvetica-Bold'),('FONTNAME',(1,0),(1,-1),'Helvetica'),('FONTSIZE',(0,0),(-1,-1),10),('TEXTCOLOR',(0,0),(-1,-1),DARK),('GRID',(0,0),(-1,-1),0.5,colors.HexColor('#e2e8f0')),('PADDING',(0,0),(-1,-1),8)]))
            story.append(et)
            story.append(Spacer(1,12))

    if doc.anomalies:
        story.append(Paragraph('Anomalies detectees', t3))
        for a in doc.anomalies:
            c = RED if ('CRITIQUE' in a.upper() or 'EXPIRE' in a.upper()) else ORANGE
            story.append(Paragraph('- ' + a, ParagraphStyle('an', fontSize=10, textColor=c, fontName='Helvetica', spaceAfter=4, leftIndent=10)))
        story.append(Spacer(1,8))

    if doc.sha256_hash:
        story.append(Paragraph('Integrite SHA-256', t3))
        story.append(Paragraph(doc.sha256_hash, ParagraphStyle('hs', fontSize=8, textColor=GRAY, fontName='Courier', spaceAfter=4)))

    story.append(HRFlowable(width='100%', thickness=1, color=colors.HexColor('#e2e8f0'), spaceAfter=8))
    story.append(Paragraph('Rapport genere automatiquement par SenVerify.', t4))
    pdf.build(story)
    buffer.seek(0)
    return buffer


def generate_summary_pdf(docs, user):
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.lib.units import cm
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable

    buffer = BytesIO()
    pdf = SimpleDocTemplate(buffer, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm, leftMargin=2*cm, rightMargin=2*cm)
    GREEN = colors.HexColor('#00855A')
    DARK  = colors.HexColor('#1e293b')
    GRAY  = colors.HexColor('#64748b')
    LIGHT = colors.HexColor('#f8fafc')
    WHITE = colors.white
    SCR   = {'valide':colors.HexColor('#e6f4ee'),'invalide':colors.HexColor('#fef2f2'),'suspect':colors.HexColor('#fff7ed')}

    story = []
    story.append(Paragraph('SenVerify - Rapport Global', ParagraphStyle('t',fontSize=20,textColor=GREEN,fontName='Helvetica-Bold',spaceAfter=4)))
    story.append(Paragraph('Genere le ' + fmt_date(datetime.now()) + ' par ' + user.full_name, ParagraphStyle('s',fontSize=10,textColor=GRAY,fontName='Helvetica',spaceAfter=4)))
    story.append(HRFlowable(width='100%',thickness=2,color=GREEN,spaceAfter=12))

    val = sum(1 for d in docs if get_status_val(d)=='valide')
    inv = sum(1 for d in docs if get_status_val(d)=='invalide')
    sus = sum(1 for d in docs if get_status_val(d)=='suspect')
    sd  = [['Total','Valides','Invalides','Suspects'],[str(len(docs)),str(val),str(inv),str(sus)]]
    st  = Table(sd,colWidths=[4.25*cm]*4)
    st.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),DARK),('TEXTCOLOR',(0,0),(-1,0),WHITE),('BACKGROUND',(1,1),(1,1),colors.HexColor('#e6f4ee')),('BACKGROUND',(2,1),(2,1),colors.HexColor('#fef2f2')),('BACKGROUND',(3,1),(3,1),colors.HexColor('#fff7ed')),('FONTNAME',(0,0),(-1,0),'Helvetica-Bold'),('FONTNAME',(0,1),(-1,1),'Helvetica-Bold'),('FONTSIZE',(0,0),(-1,0),10),('FONTSIZE',(0,1),(-1,1),18),('ALIGN',(0,0),(-1,-1),'CENTER'),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('GRID',(0,0),(-1,-1),0.5,colors.HexColor('#e2e8f0')),('PADDING',(0,0),(-1,-1),12)]))
    story.append(st)
    story.append(Spacer(1,16))

    story.append(Paragraph('Liste des documents', ParagraphStyle('h',fontSize=13,textColor=DARK,fontName='Helvetica-Bold',spaceAfter=8)))
    td = [['Fichier','Type','Statut','Score','Date']]
    for d in docs:
        sv = get_status_val(d)
        fn = d.original_filename[:28]+'...' if len(d.original_filename)>28 else d.original_filename
        td.append([fn, get_type_val(d), sv.upper(), str(round((d.verification_score or 0)*100))+'%', fmt_date_short(d.created_at)])
    lt = Table(td, colWidths=[6.5*cm,2.5*cm,2.5*cm,2*cm,3.5*cm])
    ts = [('BACKGROUND',(0,0),(-1,0),DARK),('TEXTCOLOR',(0,0),(-1,0),WHITE),('FONTNAME',(0,0),(-1,0),'Helvetica-Bold'),('FONTNAME',(0,1),(-1,-1),'Helvetica'),('FONTSIZE',(0,0),(-1,-1),9),('GRID',(0,0),(-1,-1),0.5,colors.HexColor('#e2e8f0')),('PADDING',(0,0),(-1,-1),6),('ALIGN',(1,0),(-1,-1),'CENTER'),('VALIGN',(0,0),(-1,-1),'MIDDLE')]
    for i,d in enumerate(docs,1):
        sv = get_status_val(d)
        if sv in SCR: ts.append(('BACKGROUND',(0,i),(-1,i),SCR[sv]))
        elif i%2==0: ts.append(('BACKGROUND',(0,i),(-1,i),LIGHT))
    lt.setStyle(TableStyle(ts))
    story.append(lt)
    story.append(Spacer(1,16))
    story.append(HRFlowable(width='100%',thickness=1,color=colors.HexColor('#e2e8f0'),spaceAfter=8))
    story.append(Paragraph('Rapport genere par SenVerify', ParagraphStyle('f',fontSize=8,textColor=GRAY,fontName='Helvetica')))
    pdf.build(story)
    buffer.seek(0)
    return buffer
