from app.core.database import SessionLocal
from app.models.medicine import Medicine
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

session = SessionLocal()
try:
    print('session open')
    rows = session.execute(text("SELECT medicine_id, medicine_name FROM medicines WHERE medicine_name LIKE 'Paracetamol%';")).fetchall()
    print('existing rows:')
    for row in rows:
        print(row)
    med = Medicine(
        hospital_id=1,
        name='Paracetamol 650mg TEST 2',
        medicine_code='PCM-650',
        manufacturer='ABC Pharma',
        unit_price=15.50,
        stock_quantity=100,
        expiry_date='2026-12-31',
        status='AVAILABLE'
    )
    session.add(med)
    try:
        session.commit()
        print('inserted id', med.id)
    except SQLAlchemyError as e:
        session.rollback()
        print('SQLAlchemyError:', type(e).__name__, e)
finally:
    session.close()
