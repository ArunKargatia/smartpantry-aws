from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Response, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

import crud
from database import get_db
from models import PantryItem
from schemas import PantryItemCreate, PantryItemResponse, PantryItemUpdate


router = APIRouter(prefix="/pantry/items", tags=["Pantry Items"])

DatabaseSession = Annotated[Session, Depends(get_db)]
PositiveItemId = Annotated[
    int,
    Path(gt=0, description="The positive ID of the pantry item."),
]
NonNegativeSkip = Annotated[
    int,
    Query(ge=0, description="Number of pantry items to skip."),
]
PageLimit = Annotated[
    int,
    Query(ge=1, le=100, description="Maximum number of pantry items to return."),
]


def _database_error() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Database operation failed",
    )


@router.post(
    "",
    response_model=PantryItemResponse,
    status_code=status.HTTP_201_CREATED,
    response_description="The created pantry item.",
    responses={500: {"description": "Database operation failed."}},
)
def create_pantry_item(
    item: PantryItemCreate,
    db: DatabaseSession,
) -> PantryItem:
    try:
        return crud.create_pantry_item(db, item)
    except SQLAlchemyError as exc:
        raise _database_error() from exc


@router.get(
    "",
    response_model=list[PantryItemResponse],
    response_description="The pantry items in deterministic ID order.",
    responses={500: {"description": "Database operation failed."}},
)
def get_pantry_items(
    db: DatabaseSession,
    skip: NonNegativeSkip = 0,
    limit: PageLimit = 100,
) -> list[PantryItem]:
    try:
        return crud.get_pantry_items(db, skip=skip, limit=limit)
    except SQLAlchemyError as exc:
        raise _database_error() from exc


@router.get(
    "/{item_id}",
    response_model=PantryItemResponse,
    response_description="The requested pantry item.",
    responses={
        404: {"description": "Pantry item not found."},
        500: {"description": "Database operation failed."},
    },
)
def get_pantry_item(
    item_id: PositiveItemId,
    db: DatabaseSession,
) -> PantryItem:
    try:
        pantry_item = crud.get_pantry_item(db, item_id)
    except SQLAlchemyError as exc:
        raise _database_error() from exc

    if pantry_item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pantry item not found",
        )
    return pantry_item


@router.patch(
    "/{item_id}",
    response_model=PantryItemResponse,
    response_description="The updated pantry item.",
    responses={
        404: {"description": "Pantry item not found."},
        500: {"description": "Database operation failed."},
    },
)
def update_pantry_item(
    item_id: PositiveItemId,
    item: PantryItemUpdate,
    db: DatabaseSession,
) -> PantryItem:
    try:
        pantry_item = crud.update_pantry_item(db, item_id, item)
    except SQLAlchemyError as exc:
        raise _database_error() from exc

    if pantry_item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pantry item not found",
        )
    return pantry_item


@router.delete(
    "/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
    response_description="The pantry item was deleted.",
    responses={
        404: {"description": "Pantry item not found."},
        500: {"description": "Database operation failed."},
    },
)
def delete_pantry_item(
    item_id: PositiveItemId,
    db: DatabaseSession,
) -> Response:
    try:
        deleted = crud.delete_pantry_item(db, item_id)
    except SQLAlchemyError as exc:
        raise _database_error() from exc

    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pantry item not found",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
