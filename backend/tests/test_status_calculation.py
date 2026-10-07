"""Status 'atrasado' e SEMPRE calculado, nunca setado manualmente (criterio de aceite)."""
from datetime import date, timedelta

from app.models.transaction import StatusTransacao
from app.services.transactions import calcular_status


def test_sem_vencimento_e_sem_pagamento_fica_pendente():
    assert calcular_status(data_pagamento=None, vencimento=None) == StatusTransacao.pendente


def test_com_data_pagamento_fica_pago_mesmo_vencido():
    hoje = date(2026, 1, 20)
    vencimento_passado = date(2026, 1, 10)
    status = calcular_status(data_pagamento=hoje, vencimento=vencimento_passado, hoje=hoje)
    assert status == StatusTransacao.pago


def test_vencimento_no_passado_sem_pagamento_fica_atrasado():
    hoje = date(2026, 1, 20)
    vencimento_passado = date(2026, 1, 10)
    status = calcular_status(data_pagamento=None, vencimento=vencimento_passado, hoje=hoje)
    assert status == StatusTransacao.atrasado


def test_vencimento_hoje_ainda_nao_esta_atrasado():
    hoje = date(2026, 1, 20)
    status = calcular_status(data_pagamento=None, vencimento=hoje, hoje=hoje)
    assert status == StatusTransacao.pendente


def test_vencimento_futuro_fica_pendente():
    hoje = date(2026, 1, 20)
    vencimento_futuro = hoje + timedelta(days=5)
    status = calcular_status(data_pagamento=None, vencimento=vencimento_futuro, hoje=hoje)
    assert status == StatusTransacao.pendente
