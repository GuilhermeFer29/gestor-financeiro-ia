"""APScheduler rodando dentro do processo FastAPI (startup/shutdown).

- A cada hora: marcar_atrasados.
- Diariamente: gerar_lancamentos_recorrentes.

Desativavel via DISABLE_SCHEDULER=true (usado em testes) para nao competir com o
event loop dos testes nem exigir um Postgres sempre ativo em background.
"""
from __future__ import annotations

import logging

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.database import async_session_maker
from app.services.jobs import gerar_lancamentos_recorrentes, marcar_atrasados

logger = logging.getLogger("app.scheduler")

scheduler = AsyncIOScheduler()


async def job_marcar_atrasados() -> None:
    async with async_session_maker() as session:
        qtd = await marcar_atrasados(session)
        if qtd:
            logger.info("marcar_atrasados: %s transacao(oes) marcadas como atrasadas", qtd)


async def job_gerar_recorrentes() -> None:
    async with async_session_maker() as session:
        criados = await gerar_lancamentos_recorrentes(session)
        if criados:
            logger.info("gerar_lancamentos_recorrentes: %s lancamento(s) gerado(s)", len(criados))


def start_scheduler() -> None:
    if scheduler.running:
        return
    scheduler.add_job(job_marcar_atrasados, "interval", hours=1, id="marcar_atrasados", replace_existing=True)
    scheduler.add_job(job_gerar_recorrentes, "cron", hour=0, minute=5, id="gerar_recorrentes", replace_existing=True)
    scheduler.start()


def shutdown_scheduler() -> None:
    if scheduler.running:
        scheduler.shutdown(wait=False)
