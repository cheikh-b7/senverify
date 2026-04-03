# SenVerify

**Plateforme web de vérification automatique des documents administratifs sénégalais par intelligence artificielle.**

---

## 📌 Table des matières

* Présentation
* Équipe
* Fonctionnalités
* Architecture
* Stack technique
* Prérequis
* Installation
* Configuration
* Démarrage
* Comptes par défaut
* Rôles et permissions
* Documents supportés
* Pipeline IA
* API Documentation
* Services Docker
* Commandes utiles
* Conseils OCR
* Résolution des problèmes
* Licence

---

## 📖 Présentation

**SenVerify** est une plateforme web permettant la vérification automatique de documents administratifs sénégalais.

Elle combine :

* Intelligence artificielle 🤖
* OCR hybride 📄
* Règles métier ⚖️

👉 Objectif : analyser et valider un document en **moins de 30 secondes**

Projet académique – Méthodologie de Développement Logiciel
Supervisé par **M. Mamadou DIAHAME** (2025)

---

## 👥 Équipe

| Membre             | Rôle                           |
| ------------------ | ------------------------------ |
| Moussa NIANG       | Chef de projet / Dev principal |
| Mamadou WADE       | Backend                        |
| S. Ismaila SOUANE  | Frontend                       |
| C. Ibrahima BITEYE | IA / Machine Learning          |
| Adrien Diong GOMIS | DevOps / Docker                |

---

## 🚀 Fonctionnalités

### 🔍 Pipeline IA

* YOLO : détection des zones
* EfficientNet : classification
* OCR hybride : Tesseract + PaddleOCR
* OpenCV : prétraitement image
* ExifTool : détection fraude
* Regex : validation des champs
* SHA-256 : intégrité document

---

### 👤 Interfaces

* **Admin**

  * Dashboard complet
  * Gestion utilisateurs
  * Statistiques + PDF

* **Agent**

  * Vérification documents
  * Validation manuelle

* **Client**

  * Upload documents
  * Historique

---

### 📊 Autres fonctionnalités

* Export PDF (ReportLab)
* Graphiques (Recharts)
* Notifications temps réel
* Authentification JWT
* Reverse proxy Nginx

---

## 🏗️ Architecture

```bash
senverify/
├── backend/
├── frontend/
├── docker/
├── docker-compose.yml
├── .env
└── README.md
```

---

## ⚙️ Stack technique

### Backend

* Python 3.11
* FastAPI
* PostgreSQL
* Redis + Celery
* SQLAlchemy
* JWT

### IA

* Tesseract OCR
* PaddleOCR
* OpenCV
* YOLO
* EfficientNet

### Frontend

* React 18
* Vite
* Zustand
* Axios
* Recharts

### Infra

* Docker
* Nginx

---

## 📋 Prérequis

* Docker Desktop
* Git

Optionnel :

* Node.js
* Python

---

## ⚡ Installation

### 1. Cloner

```bash
git clone https://github.com/votre-username/senverify.git
cd senverify
```

---

### 2. Configurer `.env`

```env
POSTGRES_DB=senverify
POSTGRES_USER=senverify_user
POSTGRES_PASSWORD=senverify_pass_2025
DATABASE_URL=postgresql://senverify_user:senverify_pass_2025@db:5432/senverify
REDIS_URL=redis://redis:6379/0
SECRET_KEY=cle_secrete
```

---

### 3. Lancer Docker

```bash
docker-compose up -d --build
```

---

## ▶️ Démarrage

| URL                            | Description |
| ------------------------------ | ----------- |
| http://localhost               | App         |
| http://localhost:3000          | Frontend    |
| http://localhost:8000          | API         |
| http://localhost:8000/api/docs | Swagger     |

---

## 🔐 Comptes par défaut

| Email                                             | Password   | Role   |
| ------------------------------------------------- | ---------- | ------ |
| [admin@senverify.sn](mailto:admin@senverify.sn)   | Admin1234  | Admin  |
| [agent@senverify.sn](mailto:agent@senverify.sn)   | Agent1234  | Agent  |
| [client@senverify.sn](mailto:client@senverify.sn) | Client1234 | Client |

⚠️ Changer en production

---

## 👮 Rôles

| Action    | Admin | Agent | Client |
| --------- | ----- | ----- | ------ |
| Voir docs | ✔     | ✔     | ❌      |
| Upload    | ✔     | ✔     | ✔      |
| Valider   | ✔     | ✔     | ❌      |

---

## 📄 Documents supportés

* CNI
* Passeport
* NINA
* Factures SENELEC / SONES
* Attestation

---

## 🤖 Pipeline IA

```text
Upload → YOLO → OpenCV → OCR → Classification → Extraction → EXIF → Validation → Score
```

---

## 🔗 API

* `POST /auth/login`
* `POST /documents/upload`
* `GET /documents`
* `GET /reports/stats`

👉 Docs : `/api/docs`

---

## 🐳 Docker

| Service    | Port |
| ---------- | ---- |
| PostgreSQL | 5433 |
| Redis      | 6380 |
| Backend    | 8000 |
| Frontend   | 3000 |

---

## 🛠️ Commandes utiles

```bash
docker-compose up -d
docker-compose down
docker logs senverify_backend -f
```

---

## 📸 Conseils OCR

✔️ Bonne lumière
✔️ Document clair
✔️ Image nette

❌ Flou
❌ Ombres
❌ Document plié

---

## ⚠️ Problèmes fréquents

### Backend ne démarre pas

```bash
docker logs senverify_backend
```

### OCR ne marche pas

```bash
tesseract --version
```

---

## 📜 MASTER

Systeme d'Iformation

---

## ❤️ Remerciements

* M. Mamadou DIAHAME
* Université

---

