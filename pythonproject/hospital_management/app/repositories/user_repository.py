from app.models.user import User


class UserRepository:
    def __init__(self, db):
        self.db = db

    def get_by_username(self, username: str):
        return self.db.query(User).filter(User.username == username).first()
