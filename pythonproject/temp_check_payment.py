from app.schemas.payment import PaymentCreate
payload = {
    'bill_id': 1,
    'payment_date': '2026-07-10',
    'amount': 1500.0,
    'payment_method': 'CREDIT_CARD',
    'transaction_reference': 'CC20260710001',
    'remarks': 'Payment received',
    'status': 'SUCCESS'
}
try:
    model = PaymentCreate.model_validate(payload)
    print('VALID', model)
except Exception as e:
    print(type(e).__name__)
    print(e)
    if hasattr(e, 'errors'):
        print(e.errors())
