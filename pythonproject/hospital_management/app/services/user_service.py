from app.repositories.user_repository import UserRepository
from app.core.security import get_password_hash


class UserService:
    def __init__(self, db):
        self.repo = UserRepository(db)

    def create_user(self, username: str, email: str, password: str):
        hashed_password = get_password_hash(password)
        return self.repo.db
