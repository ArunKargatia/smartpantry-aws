from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator


NonEmptyName = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=100),
]
NonEmptyCategory = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=50),
]
NonEmptyUnit = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=20),
]
Quantity = Annotated[
    Decimal,
    Field(ge=Decimal("0"), max_digits=10, decimal_places=2),
]


class PantryItemBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: NonEmptyName
    category: NonEmptyCategory
    quantity: Quantity
    unit: NonEmptyUnit
    expiry_date: date | None = None


class PantryItemCreate(PantryItemBase):
    """Request schema for creating one grocery batch."""


class PantryItemUpdate(BaseModel):
    """Request schema for partial PantryItem updates."""

    model_config = ConfigDict(extra="forbid")

    name: NonEmptyName | None = None
    category: NonEmptyCategory | None = None
    quantity: Quantity | None = None
    unit: NonEmptyUnit | None = None
    expiry_date: date | None = None

    @model_validator(mode="after")
    def reject_null_for_required_fields(self) -> "PantryItemUpdate":
        for field_name in ("name", "category", "quantity", "unit"):
            if field_name in self.model_fields_set and getattr(self, field_name) is None:
                raise ValueError(f"{field_name} cannot be null")
        return self


class PantryItemResponse(PantryItemBase):
    model_config = ConfigDict(from_attributes=True, extra="forbid")

    id: int
    created_at: datetime
    updated_at: datetime
