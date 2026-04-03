# SenVerify

Plateforme de verification automatique des documents administratifs senegalais.

## Equipe

- Moussa NIANG - Chef de projet
- Mamadou WADE - Backend
- S. Ismaila SOUANE - Frontend
- C. Ibrahima BITEYE - IA/ML
- Adrien Diong GOMIS - DevOps

Supervise par M. Mamadou DIAHAME - Decembre 2025

## Description

SenVerify utilise l IA pour analyser et valider les documents officiels senegalais.

## Stack technique

- Backend : FastAPI + PostgreSQL + Redis + Celery
- Frontend : React 18 + Vite + Zustand + Recharts
- IA : Tesseract OCR + PaddleOCR + OpenCV + ExifTool
- Deploiement : Docker Compose + Nginx

## Documents supportes

- CNI
- Passeport
- NINA
- SENELEC
- SONES
- Attestation

## Interfaces

- Admin : dashboard, stats, gestion utilisateurs, rapports PDF
- Agent : verification, validation manuelle, commentaires
- Client : soumission documents, consultation resultats

## Pipeline IA

1. Detection YOLO
2. Pretraitement OpenCV
3. OCR Hybride Tesseract + PaddleOCR
4. Classification EfficientNet
5. Extraction regex
6. Analyse EXIF
7. Validation metier
8. Score SHA-256

## Installation

Prerequis : Docker Desktop

Demarrage :

    git clone https://github.com/votre-username/senverify.git
    cd senverify
    docker-compose up -d --build

Acces :
- Application : http://localhost
- API Docs : http://localhost:8000/api/docs

## Comptes par defaut

| Email | Mot de passe | Role |
|---|---|---|
| admin@senverify.sn | Admin@1234 | Admin |
| agent@senverify.sn | Agent@1234 | Agent |
| client@senverify.sn | Client@1234 | Client |

## Roles et permissions

| Fonctionnalite | Admin | Agent | Client |
|---|---|---|---|
| Voir tous les documents | oui | oui | non |
| Uploader des documents | oui | oui | oui |
| Valider/Rejeter | oui | oui | non |
| Creer des agents | oui | non | non |
| Export PDF | oui | oui | oui |
| Statistiques globales | oui | non | non |

## Services Docker

| Service | Port | Description |
|---|---|---|
| senverify_db | 5433 | PostgreSQL |
| senverify_redis | 6380 | Redis |
| senverify_backend | 8000 | FastAPI |
| senverify_frontend | 3000 | React |
| senverify_nginx | 80 | Nginx |

## Commandes utiles

    docker-compose up -d
    docker-compose restart backend
    docker logs senverify_backend -f
    docker-compose down

## Licence

MIT License - 2025 SenVerify

Developpe par l equipe SenVerify - Dakar, Senegal