from sqlalchemy import select
from sqlalchemy.orm import Session

from models import PantryItem
from schemas import PantryItemCreate, PantryItemUpdate


def create_pantry_item(db: Session, item: PantryItemCreate) -> PantryItem:
    pantry_item = PantryItem(**item.model_dump())

    try:
        db.add(pantry_item)
        db.commit()
        db.refresh(pantry_item)
        return pantry_item
    except Exception:
        db.rollback()
        raise


def get_pantry_items(
    db: Session,
    skip: int = 0,
    limit: int = 100,
) -> list[PantryItem]:
    statement = (
        select(PantryItem)
        .order_by(PantryItem.id)
        .offset(skip)
        .limit(limit)
    )
    return list(db.scalars(statement).all())


def get_pantry_item(db: Session, item_id: int) -> PantryItem | None:
    return db.get(PantryItem, item_id)


def update_pantry_item(
    db: Session,
    item_id: int,
    item: PantryItemUpdate,
) -> PantryItem | None:
    pantry_item = db.get(PantryItem, item_id)
    if pantry_item is None:
        return None

    update_data = item.model_dump(exclude_unset=True)

    try:
        for field_name, value in update_data.items():
            setattr(pantry_item, field_name, value)

        db.commit()
        db.refresh(pantry_item)
        return pantry_item
    except Exception:
        db.rollback()
        raise


def delete_pantry_item(db: Session, item_id: int) -> bool:
    pantry_item = db.get(PantryItem, item_id)
    if pantry_item is None:
        return False

    try:
        db.delete(pantry_item)
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise
