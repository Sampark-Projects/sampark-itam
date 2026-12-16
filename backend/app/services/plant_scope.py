"""Plant-based account permissions: a user assigned to plants (sites) sees only the data of those plants.

How it works
* `user_sites` lists the plants of a user. No rows = no restriction (every plant, as before).
* `activate(db, user)` runs once per request (in get_current_user): it expands the assigned plants with the
  units below them and stores the ids in a context variable that lives only for that request.
* A `do_orm_execute` hook then adds a filter to every ORM SELECT of a restricted user: assets of other sites,
  the data hanging on those assets (anything with an `asset_id`), and the sites, locations and areas of other
  plants all disappear from lists, details, exports, counts and joins, so a direct link by id answers "not found".
Plain SQL (text()) is not covered by the hook.
"""
from contextvars import ContextVar
from typing import List, Optional

from sqlalchemy import event, select
from sqlalchemy.orm import Session, with_loader_criteria

# None = unrestricted; otherwise the list of site ids the current request may see
_allowed_sites: ContextVar[Optional[List]] = ContextVar("allowed_sites", default=None)

_asset_child_models: Optional[list] = None


def allowed_site_ids() -> Optional[List]:
    return _allowed_sites.get()


def activate(db: Session, user) -> None:
    """Set (or clear) the plant scope for the current request from the user's assigned plants."""
    from app.models.user import user_sites
    from app.services import site_tree

    _allowed_sites.set(None)
    assigned = [r[0] for r in db.execute(select(user_sites.c.site_id).where(user_sites.c.user_id == user.id))]
    if not assigned:
        return
    parents = site_tree.parent_map(db, user.tenant_id)
    ids = set()
    for sid in assigned:
        ids.update(site_tree.descendants(parents, sid))
    _allowed_sites.set(list(ids))


def _models_with_asset_id() -> list:
    """Every mapped class holding an asset_id column, except Asset itself (cached)."""
    global _asset_child_models
    if _asset_child_models is None:
        from app.database import Base
        from app.models.asset import Asset
        _asset_child_models = [
            m.class_ for m in Base.registry.mappers
            if m.class_ is not Asset and "asset_id" in m.columns
        ]
    return _asset_child_models


@event.listens_for(Session, "do_orm_execute")
def _apply_scope(state):
    ids = _allowed_sites.get()
    if ids is None or not state.is_select or state.is_column_load or state.is_relationship_load:
        return
    from app.models.asset import Asset
    from app.models.site import Site
    from app.models.location import Location
    from app.models.area import Area
    from app.models.line import Line

    visible_assets = select(Asset.id).where(Asset.site_id.in_(ids)).scalar_subquery()
    options = [
        with_loader_criteria(Asset, Asset.site_id.in_(ids), include_aliases=True),
        with_loader_criteria(Site, Site.id.in_(ids), include_aliases=True),
        with_loader_criteria(Location, Location.site_id.in_(ids), include_aliases=True),
        with_loader_criteria(Area, Area.site_id.in_(ids), include_aliases=True),
        with_loader_criteria(Line, Line.site_id.in_(ids), include_aliases=True),
    ]
    for model in _models_with_asset_id():
        options.append(with_loader_criteria(model, model.asset_id.in_(visible_assets), include_aliases=True))
    state.statement = state.statement.options(*options)
