"""Ponto de entrada FastAPI: monta routers, CORS e ciclo de vida do scheduler."""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import auth, categorias, configuracoes, dashboard, health, insights, recorrentes, regras, service, transacoes
from app.scheduler import shutdown_scheduler, start_scheduler

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not settings.disable_scheduler:
        start_scheduler()
    yield
    if not settings.disable_scheduler:
        shutdown_scheduler()


app = FastAPI(title="Gestor Financeiro IA - Backend", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(service.router)
app.include_router(transacoes.router)
app.include_router(categorias.router)
app.include_router(regras.router)
app.include_router(recorrentes.router)
app.include_router(configuracoes.router)
app.include_router(insights.router)
app.include_router(dashboard.router)
