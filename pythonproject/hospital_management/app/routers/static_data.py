from typing import Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.hospital import Hospital
from app.models.department import Department
from app.models.role import Role
from app.models.room import Room
from app.models.ward import Ward

router = APIRouter(prefix="/static-data", tags=["static-data"])

# mapping of payload keys to model classes and a simple unique field to match on
MODEL_MAP = {
    "hospitals": (Hospital, "name"),
    "departments": (Department, "name"),
    "roles": (Role, "name"),
    "rooms": (Room, "number"),
    "wards": (Ward, "name"),
}


@router.post("/import")
def import_static(payload: Dict[str, Any], db: Session = Depends(get_db)):
    """Import static lists from frontend into DB.

    Example payload:
    {
      "_default_hospital_id": 1,
      "departments": [{"name": "Cardiology"}],
      "wards": [{"name": "Ward A", "department_name": "Cardiology"}],
      "rooms": [{"number": "101", "ward_name": "Ward A"}],
    }
    """
    results = {}
    default_hospital = payload.get("_default_hospital_id")
    try:
        # process in safe order so dependencies exist: hospitals -> departments -> wards -> roles -> rooms
        process_order = [k for k in ("hospitals", "departments", "wards", "roles", "rooms")]
        for key in process_order:
            if key == "_default_hospital_id":
                continue
            items = payload.get(key)
            if not items:
                continue
            if key not in MODEL_MAP:
                results[key] = {"skipped": "unknown key"}
                continue
            model, uniq = MODEL_MAP[key]
            saved = []
            for item in items:
                try:
                    q = db.query(model)
                    existing = None
                    if uniq in item:
                        try:
                            existing = q.filter(getattr(model, uniq) == item[uniq]).first()
                        except Exception as lookup_exc:
                            existing = None
                            try:
                                db.rollback()
                            except Exception:
                                pass

                    if existing:
                        for k, v in item.items():
                            if hasattr(existing, k):
                                setattr(existing, k, v)
                        db.add(existing)
                        saved.append({"action": "updated", "id": getattr(existing, 'id', None)})
                        continue

                    data = dict(item)
                    if default_hospital and hasattr(model, "hospital_id") and not data.get("hospital_id"):
                        data["hospital_id"] = default_hospital

                    # special handling: wards require department_id; attempt to resolve by name
                    if key == "wards":
                        if not data.get("department_id"):
                            dept_name = data.get("department_name") or data.get("department")
                            dept = None
                            if dept_name:
                                dept = db.query(Department).filter(Department.name == dept_name, Department.hospital_id == data.get("hospital_id")).first()
                            if not dept and data.get("hospital_id"):
                                dept = db.query(Department).filter(Department.hospital_id == data.get("hospital_id")).first()
                            if dept:
                                data["department_id"] = getattr(dept, "id", None)

                    # special handling: rooms require ward_id and room number
                    # attempt to resolve ward_id from ward_name + hospital_id when ward_id missing
                    if key == "rooms":
                        if not data.get("ward_id"):
                            ward_name = data.get("ward_name") or data.get("ward") or data.get("wardName")
                            ward = None
                            try:
                                if ward_name and data.get("hospital_id"):
                                    ward = db.query(Ward).filter(Ward.name == ward_name, Ward.hospital_id == data.get("hospital_id")).first()
                                if not ward and ward_name:
                                    ward = db.query(Ward).filter(Ward.name == ward_name).first()
                            except Exception:
                                ward = None
                                try:
                                    db.rollback()
                                except Exception:
                                    pass
                            if ward:
                                data["ward_id"] = getattr(ward, "id", None) or getattr(ward, "ward_id", None) or getattr(ward, "wardId", None)
                            # if still no ward and hospital_id present, pick any ward for the hospital
                            if not data.get("ward_id") and data.get("hospital_id"):
                                try:
                                    any_ward = db.query(Ward).filter(Ward.hospital_id == data.get("hospital_id")).first()
                                    if any_ward:
                                        data["ward_id"] = getattr(any_ward, "id", None) or getattr(any_ward, "ward_id", None)
                                except Exception:
                                    try:
                                        db.rollback()
                                    except Exception:
                                        pass
                            # final fallback: pick any ward in DB if still missing
                            if not data.get("ward_id"):
                                try:
                                    any_ward = db.query(Ward).first()
                                    if any_ward:
                                        data["ward_id"] = getattr(any_ward, "id", None) or getattr(any_ward, "ward_id", None)
                                except Exception:
                                    try:
                                        db.rollback()
                                    except Exception:
                                        pass
                    # allow frontend to send room 'name' as the room 'number'
                    if key == "rooms":
                        if not data.get("number") and not data.get("room_number") and data.get("name"):
                            data["number"] = data.get("name")

                    # only pass attributes that the model has
                    if key == "rooms":
                        inst_kwargs = {
                            "hospital_id": data.get("hospital_id"),
                            "ward_id": data.get("ward_id"),
                            "number": data.get("number") or data.get("room_number"),
                            "room_type": data.get("room_type"),
                            "room_charge": data.get("room_charge"),
                            "status": data.get("status"),
                            "created_by": data.get("created_by"),
                            "updated_by": data.get("updated_by"),
                        }
                        # remove None values
                        inst_kwargs = {k: v for k, v in inst_kwargs.items() if v is not None}
                    else:
                        inst_kwargs = {k: v for k, v in data.items() if hasattr(model, k)}
                    # ensure required fields exist for models that need them; if not, skip
                    if key == "rooms" and (not inst_kwargs.get("ward_id") or not inst_kwargs.get("number")):
                        saved.append({"skipped": "missing ward_id or room number", "item": item, "inst_kwargs": inst_kwargs})
                        continue
                    if key == "wards" and not inst_kwargs.get("department_id"):
                        saved.append({"skipped": "missing department_id", "item": item})
                        continue

                    inst = model(**inst_kwargs)
                    db.add(inst)
                    db.flush()
                    inst_id = None
                    for attr in ("id", "hospital_id", "role_id", "room_id", "ward_id"):
                        if hasattr(inst, attr):
                            inst_id = getattr(inst, attr)
                            break
                    saved.append({"action": "created", "id": inst_id})
                except Exception as item_exc:
                    saved.append({"skipped": "error", "item": item, "error": str(item_exc)})
                    try:
                        db.rollback()
                    except Exception:
                        pass
                    continue
            results[key] = saved
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc))

    return {"results": results}
