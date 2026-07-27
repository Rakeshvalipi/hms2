from app.models.hospital import Hospital


class HospitalRepository:
    def __init__(self, db):
        self.db = db

    def get_all(self):
        return self.db.query(Hospital).all()
