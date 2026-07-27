from app.models.user import User
from app.utils.hash import hash_password


def test_get_existing_user_by_username(client, db, hospital_data):
    user = User(
        username="existing_user",
        email="existing_user@example.com",
        hashed_password=hash_password("Password@123"),
        hospital_id=hospital_data.id,
        role_id=1,
        status="ACTIVE",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    response = client.get(f"/users/username/{user.username}")

    assert response.status_code == 200
    assert response.json()["username"] == user.username


def test_create_new_user_with_post(client, hospital_data):
    payload = {
        "username": "new_user",
        "email": "new_user@example.com",
        "password": "Password@123",
        "hospital_id": str(hospital_data.id),
        "mobile": "1234567890",
        "status": "ACTIVE",
    }

    response = client.post(f"/users/username/{payload['username']}", json=payload)

    assert response.status_code == 201
    assert response.json()["username"] == payload["username"]


def test_login_uses_users_table(client, db, hospital_data):
    user = User(
        username="login_user",
        email="login_user@example.com",
        hashed_password=hash_password("Password@123"),
        hospital_id=hospital_data.id,
        role_id=1,
        status="ACTIVE",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    response = client.post(
        "/auth/login",
        json={"email": user.email, "password": "Password@123"},
    )

    assert response.status_code == 200
    assert response.json()["email"] == user.email


def test_register_stores_user_in_users_table(client, db, hospital_data):
    payload = {
        "name": "Registered User",
        "username": "registered_user",
        "email": "registered_user@example.com",
        "password": "Password@123",
        "hospital_id": str(hospital_data.id),
        "mobile": "1234567890",
        "status": "ACTIVE",
    }

    response = client.post("/auth/register", json=payload)

    assert response.status_code == 201
    assert response.json()["username"] == payload["username"]

    stored_user = db.query(User).filter(User.username == payload["username"]).first()
    assert stored_user is not None
    assert stored_user.email == payload["email"]
    assert stored_user.name == payload["name"]


def test_login_accepts_username_identifier(client, db, hospital_data):
    user = User(
        username="username_login_user",
        email="username_login_user@example.com",
        hashed_password=hash_password("Password@123"),
        hospital_id=hospital_data.id,
        role_id=1,
        status="ACTIVE",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    response = client.post(
        "/auth/login",
        json={"username": user.username, "password": "Password@123"},
    )

    assert response.status_code == 200
    assert response.json()["username"] == user.username


def test_user_login_requires_username(client, db, hospital_data):
    user = User(
        username="user_login_required",
        email="user_login_required@example.com",
        hashed_password=hash_password("Password@123"),
        hospital_id=hospital_data.id,
        role_id=1,
        status="ACTIVE",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    response = client.post(
        "/users/login",
        json={"email": user.email, "password": "Password@123"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Username is required"
