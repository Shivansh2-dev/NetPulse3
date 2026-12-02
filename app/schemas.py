from ipaddress import ip_address as parse_ip_address
from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic import Field, field_validator


DeviceType = Literal["router", "switch", "server"]
DeviceStatus = Literal["online", "offline"]


class DeviceCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    device_type: DeviceType
    ip_address: str
    status: DeviceStatus = "online"

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        name = value.strip()
        if not name:
            raise ValueError("Device name cannot be blank.")
        return name

    @field_validator("ip_address")
    @classmethod
    def validate_ip_address(cls, value: str) -> str:
        try:
            return str(parse_ip_address(value))
        except ValueError as error:
            raise ValueError("A valid IPv4 or IPv6 address is required.") from error


class DeviceRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    device_id: str
    name: str
    device_type: str
    ip_address: str
    status: str
