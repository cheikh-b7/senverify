from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from loguru import logger
from .core.config import settings
from .core.database import Base, engine
from .api.routes import auth, documents, reports, admin


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(f"Demarrage de {settings.PROJECT_NAME} v{settings.VERSION}")
    Base.metadata.create_all(bind=engine)
    logger.info("Tables de base de donnees creees")
    yield
    logger.info("Arret de l'application")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Plateforme de verification automatique des documents administratifs senegalais",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

PREFIX = settings.API_V1_STR
app.include_router(auth.router, prefix=PREFIX)
app.include_router(documents.router, prefix=PREFIX)
app.include_router(reports.router, prefix=PREFIX)
app.include_router(admin.router, prefix=PREFIX)


@app.get("/health", tags=["Sante"])
def health_check():
    return {
        "status": "ok",
        "project": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
    }


@app.get("/", tags=["Accueil"])
def root():
    return {
        "message": f"Bienvenue sur {settings.PROJECT_NAME}",
        "docs": "/api/docs",
        "version": settings.VERSION,
    }
