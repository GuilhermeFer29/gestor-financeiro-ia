"""GET /health -- sem auth, usado pelo Docker healthcheck e pelo servidor MCP."""
from fastapi import APIRouter

router = APIRouter(tags=["health"])


@router.get("/health")
async def health() -> dict:
    return {"status": "ok"}
