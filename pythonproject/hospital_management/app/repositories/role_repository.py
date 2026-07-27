from app.models.role import Role


class RoleRepository:
    def __init__(self, db):
        self.db = db

    def get_by_name(self, role_name: str):
        return self.db.query(Role).filter(Role.name == role_name).first()

