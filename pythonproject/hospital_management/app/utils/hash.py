from passlib.context import CryptContext

# Use pbkdf2_sha256 for compatibility in local/test environments
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)
