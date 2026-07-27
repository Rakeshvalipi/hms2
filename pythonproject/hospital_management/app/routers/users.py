from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.user import User
from app.models.role import Role
from app.schemas.user import User as UserRead, UserCreate, UserLogin
from app.core.security import get_password_hash, verify_password

router = APIRouter(prefix="/users", tags=["users"])

@router.get("/", response_model=List[UserRead])
def read_users(db: Session = Depends(get_db)):
    return db.query(User).all()

@router.post("/login", response_model=UserRead)
def login(user_in: UserLogin, db: Session = Depends(get_db)):
    # For the /users/login endpoint require `username` specifically (tests expect this)
    if not user_in.username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username is required",
        )
    user = db.query(User).filter(User.username == user_in.username).first()

    if not user or not verify_password(user_in.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )
    return user

@router.get("/login", response_model=UserRead)
def login_get(username: Optional[str] = None, email: Optional[str] = None, password: str = None, db: Session = Depends(get_db)):
    if not password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password is required",
        )

    if username:
        user = db.query(User).filter(User.username == username).first()
    elif email:
        user = db.query(User).filter(User.email == email).first()
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or email is required",
        )

    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )
    return user

@router.get("/{username}", response_model=UserRead)
def read_user_by_username(username: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user


@router.get("/username/{username}", response_model=UserRead)
def read_user_by_username_alt(username: str, db: Session = Depends(get_db)):
    """Alternate route to fetch user by username used by tests."""
    return read_user_by_username(username, db)

@router.get("/id/{user_id}", response_model=UserRead)
def read_user(user_id: int, db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user

@router.post("/", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_user(user_in: UserCreate, db: Session = Depends(get_db)):
    existing = (
        db.query(User)
        .filter((User.username == user_in.username) | (User.email == user_in.email))
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or email already registered",
        )

    role_id = user_in.role_id
    role_name = user_in.role_name
    if not role_id:
        user_role = db.query(Role).filter(Role.name == "user").first()
        if not user_role:
            user_role = Role(name="user")
            db.add(user_role)
            db.commit()
            db.refresh(user_role)
        role_id = user_role.id
        role_name = user_role.name

    user = User(
        username=user_in.username,
        email=user_in.email,
        hashed_password=get_password_hash(user_in.password),
        role_id=role_id,
        role_name=role_name,
        hospital_id=user_in.hospital_id,
        mobile=user_in.mobile,
        status=user_in.status,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@router.post("/username/{username}", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_user_by_username(username: str, user_in: UserCreate, db: Session = Depends(get_db)):
    if user_in.username and user_in.username != username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username in path and body must match",
        )

    existing = (
        db.query(User)
        .filter((User.username == username) | (User.email == user_in.email))
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or email already registered",
        )

    role_id = user_in.role_id
    role_name = user_in.role_name
    if not role_id:
        user_role = db.query(Role).filter(Role.name == "user").first()
        if not user_role:
            user_role = Role(name="user")
            db.add(user_role)
            db.commit()
            db.refresh(user_role)
        role_id = user_role.id
        role_name = user_role.name

    user = User(
        username=username,
        email=user_in.email,
        hashed_password=get_password_hash(user_in.password),
        role_id=role_id,
        role_name=role_name,
        hospital_id=user_in.hospital_id,
        mobile=user_in.mobile,
        status=user_in.status,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
