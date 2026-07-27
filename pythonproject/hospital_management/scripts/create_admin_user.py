from sqlalchemy.exc import IntegrityError
from app.core.database import SessionLocal
from app.core.security import get_password_hash
from app.models.user import User
from app.models.role import Role


def create_admin(username: str, password: str, email: str = None, hospital_id: str = "default_hospital"):
    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.username == username).first()
        if existing:
            print(f"User '{username}' already exists (id={existing.id}).")
            return existing

        # Ensure an 'admin' role exists
        role = db.query(Role).filter(Role.name == "admin").first()
        if not role:
            role = Role(name="admin", description="Administrator")
            db.add(role)
            db.commit()
            db.refresh(role)

        user = User(
            username=username,
            email=email or f"{username}@example.com",
            hashed_password=get_password_hash(password),
            role_id=role.id,
            role_name=role.name,
            hospital_id=hospital_id,
            status="active",
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        print(f"Created user '{username}' (id={user.id}).")
        return user
    except IntegrityError as e:
        db.rollback()
        print("Integrity error creating user:", e)
    except Exception as e:
        db.rollback()
        print("Error creating user:", e)
    finally:
        db.close()


if __name__ == "__main__":
    # Defaults matching your request
    create_admin("hospitaladmin", "admin@123")
