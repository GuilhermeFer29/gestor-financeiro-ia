"""Cria o primeiro usuario do dashboard (uso: python -m scripts.create_admin email senha).

Util para bootstrap inicial (sem isso, ninguem consegue logar no dashboard --
nao ha endpoint publico de registro no contrato da API, de proposito).
"""
import asyncio
import sys

from sqlmodel import select

from app.database import async_session_maker
from app.models.user import User
from app.security import hash_password


async def _criar_admin(email: str, senha: str) -> None:
    async with async_session_maker() as session:
        existente = (await session.exec(select(User).where(User.email == email))).first()
        if existente:
            print(f"Usuario '{email}' ja existe (id={existente.id}). Nada a fazer.")
            return

        user = User(email=email, senha_hash=hash_password(senha))
        session.add(user)
        await session.commit()
        await session.refresh(user)
        print(f"Usuario criado: id={user.id} email={user.email}")


def main() -> None:
    if len(sys.argv) != 3:
        print("Uso: python -m scripts.create_admin <email> <senha>")
        sys.exit(1)

    _, email, senha = sys.argv
    asyncio.run(_criar_admin(email, senha))


if __name__ == "__main__":
    main()
