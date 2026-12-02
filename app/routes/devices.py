import os
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status as http_status
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Device
from app.schemas import DeviceCreate, DeviceRead


router = APIRouter(prefix="/devices", tags=["devices"])
DEFAULT_PAGE_SIZE = int(os.getenv("DEFAULT_PAGE_SIZE", "20"))


@router.post("", response_model=DeviceRead, status_code=http_status.HTTP_201_CREATED)
def create_device(payload: DeviceCreate, db: Session = Depends(get_db)) -> Device:
    duplicate = db.scalar(
        select(Device).where(
            or_(Device.name == payload.name, Device.ip_address == payload.ip_address)
        )
    )
    if duplicate is not None:
        if duplicate.name == payload.name:
            detail = "A device with this name already exists."
        else:
            detail = "A device with this IP address already exists."
        raise HTTPException(status_code=http_status.HTTP_409_CONFLICT, detail=detail)

    device = Device(
        name=payload.name,
        device_type=payload.device_type,
        ip_address=payload.ip_address,
        status=payload.status,
    )
    db.add(device)
    try:
        db.commit()
        db.refresh(device)
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(
            status_code=http_status.HTTP_409_CONFLICT,
            detail="A device with this name or IP address already exists.",
        ) from error
    return device


@router.get("", response_model=list[DeviceRead])
def list_devices(
    status: Literal["online", "offline"] | None = None,
    device_type: str | None = None,
    search: str | None = None,
    limit: Annotated[int | None, Query(ge=1, le=100)] = None,
    offset: Annotated[int, Query(ge=0)] = 0,
    db: Session = Depends(get_db),
) -> list[Device]:
    statement = select(Device)
    if status is not None:
        statement = statement.where(Device.status == status)
    if device_type is not None:
        statement = statement.where(Device.device_type == device_type)
    if search:
        pattern = f"%{search}%"
        statement = statement.where(
            or_(Device.name.ilike(pattern), Device.ip_address.ilike(pattern))
        )

    statement = statement.order_by(Device.device_id)
    page_size = limit
    if page_size is None and offset > 0:
        page_size = DEFAULT_PAGE_SIZE
    if page_size is not None:
        statement = statement.offset(offset).limit(page_size)

    return list(db.scalars(statement).all())
