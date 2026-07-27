from app.repositories.hospital_repository import HospitalRepository


class HospitalService:
    def __init__(self, db):
        self.repo = HospitalRepository(db)

    def list_hospitals(self):
        return self.repo.get_all()
