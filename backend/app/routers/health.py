"""GET /health -- sem auth, usado pelo Docker healthcheck e pelo servidor MCP."""
from fastapi import APIRouter

from app.config import get_settings
from app.scheduler import scheduler

router = APIRouter(tags=["health"])


@router.get("/health")
async def health() -> dict:
    return {"status": "ok"}


@router.get("/health/scheduler")
async def health_scheduler() -> dict:
    """Estado REAL do APScheduler dentro do processo que atende a requisicao.

    Existe porque nao havia como provar que o scheduler estava vivo: ele roda no
    event loop (AsyncIOScheduler nao cria thread propria, entao `ps` nao mostra),
    e `docker compose exec api python -c "from app.scheduler import scheduler"`
    importa um objeto NOVO num processo NOVO -- que sempre responde
    `running=False` e parece um scheduler morto mesmo quando esta tudo certo.
    So uma rota servida pelo proprio uvicorn enxerga o objeto verdadeiro.

    Os jobs tambem so escrevem log quando tem trabalho a fazer, entao "silencio
    nos logs" nao distingue "rodando sem pendencia" de "nunca subiu".
    """
    settings = get_settings()
    return {
        "disable_scheduler": settings.disable_scheduler,
        "running": scheduler.running,
        "jobs": [
            {
                "id": job.id,
                "trigger": str(job.trigger),
                "next_run_time": job.next_run_time.isoformat() if job.next_run_time else None,
            }
            for job in scheduler.get_jobs()
        ],
    }
