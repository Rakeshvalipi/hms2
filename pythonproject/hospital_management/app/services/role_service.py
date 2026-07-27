from app.repositories.role_repository import RoleRepository


class RoleService:
    def __init__(self, db):
        self.repo = RoleRepository(db)

    def get_role(self, name: str):
        return self.repo.get_by_name(name)
