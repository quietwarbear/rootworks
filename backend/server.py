import asyncio
import os
import re
import logging
import requests
import secrets
import uuid
from contextlib import suppress
from pathlib import Path
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import FastAPI, APIRouter, Depends, File, Form, Header, HTTPException, Response, UploadFile
from starlette.concurrency import run_in_threadpool
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, IndexModel, ReturnDocument
from pydantic import BaseModel, Field, field_validator

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

try:  # launched as `backend.server` (the default)
    from backend.clerk_auth import clerk_router, require_user
    from backend.seed_data import PLANTS, LINEAGE, REGIONS
    from backend.storage import APP_NAME, get_object, put_object
except ModuleNotFoundError:  # launched from inside backend/ as `server`
    from clerk_auth import clerk_router, require_user
    from seed_data import PLANTS, LINEAGE, REGIONS
    from storage import APP_NAME, get_object, put_object

client = AsyncIOMotorClient(os.environ['MONGO_URL'])
db = client[os.environ['DB_NAME']]

INDEXES: dict[str, list[IndexModel]] = {
    "plants": [IndexModel([("slug", ASCENDING)], name="slug", unique=True), IndexModel([("regions", ASCENDING)], name="regions")],
    "lineage": [IndexModel([("slug", ASCENDING)], name="slug", unique=True)],
    "users": [IndexModel([("user_id", ASCENDING)], name="user_id", unique=True)],
    "regions": [IndexModel([("id", ASCENDING)], name="id", unique=True), IndexModel([("tour_order", ASCENDING)], name="tour_order")],
    "voice_backups": [IndexModel([("token", ASCENDING)], name="token", unique=True)],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logging.getLogger(__name__).error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


app = FastAPI()
api_router = APIRouter(prefix="/api")

# Review checklists: an entry can only be marked reviewed once every item is ticked.
PLANT_CHECKS = {
    "names": "Name, other names and botanical name checked",
    "history": "Traditional use reads as history, with no health claims",
    "links": "Regions and lineage links are correct",
    "sources": "Each source checked against the original",
    "safety": "Safety note checked against current references",
}
LINEAGE_CHECKS = {
    "text": "Text checked against its sources",
    "credits": "Credits are correct and respectful",
    "elders": "No living elder is named without written agreement",
    "sources": "Each source checked against the original",
}


def check_review(status: str, checks: List[str], allowed: dict) -> List[str]:
    checks = sorted({c for c in checks if c in allowed})
    if status == "reviewed" and len(checks) < len(allowed):
        raise HTTPException(status_code=422, detail="Tick every review item before marking this entry reviewed")
    return checks
NO_ID = {"_id": 0}

# Rule: never a health claim. Phrases that present a plant as treatment are refused.
CLAIM_PATTERNS = re.compile(
    r"\b(cures?|treats?|heals?|remedy for|good for (your|the)|helps? with|relieves?|prevents?|"
    r"recommended dose|dosage|you should (take|drink|use)|take \d|drink \d|boosts? (your|the) immun)\b",
    re.IGNORECASE,
)


def check_no_claims(*texts: str) -> None:
    for t in texts:
        m = CLAIM_PATTERNS.search(t or "")
        if m:
            raise HTTPException(status_code=422, detail=f"Entries describe history, not health claims. Please rephrase: \"{m.group(0)}\"")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def nonblank(v: str) -> str:
    if not v or not v.strip():
        raise ValueError("is required")
    return v.strip()


class Safety(BaseModel):
    toxicity: str
    interactions: str
    pregnancy: str
    _v = field_validator("toxicity", "interactions", "pregnancy")(nonblank)


class PlantIn(BaseModel):
    slug: str
    name: str
    other_names: List[str] = []
    botanical_name: str = ""
    part: str = ""
    regions: List[str]
    traditional_use: str
    lineage: List[str] = []
    sources: List[str]
    safety: Safety
    status: str = "draft"
    review_checks: List[str] = []
    _v = field_validator("slug", "name", "traditional_use")(nonblank)

    @field_validator("sources")
    @classmethod
    def need_source(cls, v):
        v = [s.strip() for s in v if s and s.strip()]
        if not v:
            raise ValueError("at least one source is required")
        return v

    @field_validator("status")
    @classmethod
    def valid_status(cls, v):
        if v not in ("draft", "reviewed"):
            raise ValueError("status must be draft or reviewed")
        return v


class Plant(PlantIn):
    updated_at: Optional[str] = None


class ElderPublic(BaseModel):
    name: str
    community: str = ""
    consent_date: str


class Elder(ElderPublic):
    consent_kept_at: str
    consent_confirmed: bool
    _v = field_validator("name", "consent_date", "consent_kept_at")(nonblank)

    @field_validator("consent_confirmed")
    @classmethod
    def must_confirm(cls, v):
        if not v:
            raise ValueError("a living elder can only be named with their written agreement")
        return v


class LineageIn(BaseModel):
    slug: str
    title: str
    region: str
    summary: str
    body: str
    credits: List[str] = []
    elders: List[Elder] = []
    sources: List[str]
    status: str = "draft"
    review_checks: List[str] = []
    _v = field_validator("slug", "title", "summary", "body")(nonblank)

    @field_validator("sources")
    @classmethod
    def need_source(cls, v):
        v = [s.strip() for s in v if s and s.strip()]
        if not v:
            raise ValueError("at least one source is required")
        return v

    @field_validator("status")
    @classmethod
    def valid_status(cls, v):
        if v not in ("draft", "reviewed"):
            raise ValueError("status must be draft or reviewed")
        return v


class Lineage(LineageIn):
    updated_at: Optional[str] = None


class LineagePublic(BaseModel):
    # Public view: where each written agreement is kept stays private to editors.
    slug: str
    title: str
    region: str
    summary: str
    body: str
    credits: List[str] = []
    elders: List[ElderPublic] = []
    sources: List[str]
    status: str = "draft"
    updated_at: Optional[str] = None


class RegionIn(BaseModel):
    id: str
    name: str
    short_name: str
    states: str = ""
    description: str
    color: str = "#6B7F5A"
    tour_order: int = 99
    in_tour: bool = True
    map_x: int = 440
    map_y: int = 260
    _v = field_validator("id", "name", "short_name", "description")(nonblank)

    @field_validator("id")
    @classmethod
    def slug_id(cls, v):
        if not re.fullmatch(r"[a-z0-9-]+", v):
            raise ValueError("use lowercase letters, numbers and dashes")
        return v

    @field_validator("color")
    @classmethod
    def hex_color(cls, v):
        if not re.fullmatch(r"#[0-9A-Fa-f]{6}", v):
            raise ValueError("colour must look like #6B7F5A")
        return v

    @field_validator("map_x", "map_y")
    @classmethod
    def on_map(cls, v):
        return max(90, min(790, v))


# ---------- roles ----------
ROLES = ["admin", "member"]
DEFAULT_ROLE = "member"
RETIRED_ROLES = {}
RANK = {r: len(ROLES) - i for i, r in enumerate(ROLES)}
ENV = "live" if os.environ.get("CLERK_PUBLISHABLE_KEY", "").startswith("pk_live_") else "preview"
IN_ENV = {"env": {"$in": [ENV, None]}}


def effective_role(role) -> str:
    role = RETIRED_ROLES.get(role, role)
    return role if role in ROLES else DEFAULT_ROLE


def _is_admin_email(user_id: str) -> bool:
    admins = {e.strip().lower() for e in os.environ.get("ADMIN_EMAIL", "").split(",") if e.strip()}
    r = requests.get(f"https://api.clerk.com/v1/users/{user_id}", timeout=10,
                     headers={"Authorization": f"Bearer {os.environ['CLERK_SECRET_KEY']}", "User-Agent": "emergent-app"})
    r.raise_for_status()
    return any(e["email_address"].lower() in admins and (e.get("verification") or {}).get("status") == "verified"
               for e in r.json()["email_addresses"])


async def current_member(user: dict = Depends(require_user)) -> dict:
    uid = user["user_id"]
    member = await db.users.find_one({"user_id": uid}, NO_ID)
    if member is None or not member.get("role"):
        role = "admin" if await asyncio.to_thread(_is_admin_email, uid) else DEFAULT_ROLE
        await db.users.update_one({"user_id": uid, "role": {"$in": [None, ""]}}, {"$set": {"role": role}})
        member = await db.users.find_one_and_update({"user_id": uid}, {"$setOnInsert": {"user_id": uid, "role": role, "created_at": now_iso()}},
                                                    upsert=True, projection=NO_ID, return_document=ReturnDocument.AFTER)
    if member.get("env") != ENV:
        await db.users.update_one({"user_id": uid}, {"$set": {"env": ENV}})
    return {**member, "env": ENV, "role": effective_role(member["role"])}


def require_role(*roles: str):
    async def check(member: dict = Depends(current_member)) -> dict:
        if member["role"] not in roles:
            raise HTTPException(status_code=403, detail="Not allowed")
        return member
    return check


editor = require_role("admin")


@api_router.get("/me")
async def me(member: dict = Depends(current_member)):
    return {"user_id": member["user_id"], "role": member["role"]}


@api_router.get("/users")
async def list_users(admin: dict = Depends(editor)):
    people = await db.users.find(IN_ENV, NO_ID).to_list(1000)
    return {"roles": [r for r in ROLES if RANK[r] <= RANK[admin["role"]]],
            "users": [{**p, "role": effective_role(p.get("role"))} for p in people]}


class RoleIn(BaseModel):
    role: str


@api_router.patch("/users/{user_id}/role")
async def set_role(user_id: str, body: RoleIn, admin: dict = Depends(editor)):
    if body.role not in ROLES or RANK[body.role] > RANK[admin["role"]]:
        raise HTTPException(status_code=403, detail="Not allowed")
    target = await db.users.find_one({"user_id": user_id, **IN_ENV}, NO_ID)
    if target is None:
        raise HTTPException(status_code=404, detail="Not found")
    if (effective_role(target.get("role")) == "admin" and body.role != "admin"
            and await db.users.count_documents({"role": "admin", **IN_ENV}) <= 1):
        raise HTTPException(status_code=409, detail="Keep at least one admin")
    await db.users.update_one({"user_id": user_id}, {"$set": {"role": body.role}})
    return {"user_id": user_id, "role": body.role}


# ---------- public library ----------
@api_router.get("/")
async def root():
    return {"message": "Rootworks: cultural and historical information, not medical advice."}


@api_router.get("/regions", response_model=List[RegionIn])
async def regions():
    return await db.regions.find({}, NO_ID).sort([("tour_order", 1), ("name", 1)]).to_list(100)


@api_router.get("/review-checklists")
async def review_checklists():
    return {"plant": PLANT_CHECKS, "lineage": LINEAGE_CHECKS}


async def _check_regions(ids: List[str]):
    if not ids or await db.regions.count_documents({"id": {"$in": ids}}) != len(set(ids)):
        raise HTTPException(status_code=422, detail="Choose at least one known region")


@api_router.get("/plants", response_model=List[Plant])
async def list_plants(q: str = "", region: str = "", part: str = "", lineage: str = ""):
    query: dict = {}
    if q.strip():
        rx = {"$regex": re.escape(q.strip()), "$options": "i"}
        # Search names and places only; never by use, so no plant is ever matched to a symptom.
        query["$or"] = [{"name": rx}, {"other_names": rx}, {"botanical_name": rx}]
    if region:
        query["regions"] = region
    if part:
        query["part"] = {"$regex": re.escape(part), "$options": "i"}
    if lineage:
        query["lineage"] = lineage
    return await db.plants.find(query, NO_ID).sort("name", 1).to_list(500)


@api_router.get("/plants/{slug}", response_model=Plant)
async def get_plant(slug: str):
    doc = await db.plants.find_one({"slug": slug}, NO_ID)
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    return doc


@api_router.get("/editor/lineage", response_model=List[Lineage])
async def editor_lineage(_: dict = Depends(editor)):
    return await db.lineage.find({}, NO_ID).sort("title", 1).to_list(200)


@api_router.get("/lineage", response_model=List[LineagePublic])
async def list_lineage(region: str = ""):
    query = {"region": region} if region else {}
    return await db.lineage.find(query, NO_ID).sort("title", 1).to_list(200)


@api_router.get("/lineage/{slug}", response_model=LineagePublic)
async def get_lineage(slug: str):
    doc = await db.lineage.find_one({"slug": slug}, NO_ID)
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    return doc


# ---------- editor ----------
async def _save(coll, slug_old: Optional[str], data: dict):
    if slug_old is None or data["slug"] != slug_old:
        if await coll.find_one({"slug": data["slug"]}):
            raise HTTPException(status_code=409, detail="An entry with this slug already exists")
    data["updated_at"] = now_iso()
    if slug_old is None:
        await coll.insert_one({**data})
    elif (await coll.replace_one({"slug": slug_old}, data)).matched_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return data


async def _check_lineage_links(slugs: List[str]):
    found = await db.lineage.count_documents({"slug": {"$in": slugs}})
    if found != len(set(slugs)):
        raise HTTPException(status_code=422, detail="One of the linked lineage notes does not exist")


@api_router.post("/plants", response_model=Plant)
async def create_plant(body: PlantIn, _: dict = Depends(editor)):
    check_no_claims(body.traditional_use)
    await _check_lineage_links(body.lineage)
    await _check_regions(body.regions)
    body.review_checks = check_review(body.status, body.review_checks, PLANT_CHECKS)
    return await _save(db.plants, None, body.model_dump())


@api_router.put("/plants/{slug}", response_model=Plant)
async def update_plant(slug: str, body: PlantIn, _: dict = Depends(editor)):
    check_no_claims(body.traditional_use)
    await _check_lineage_links(body.lineage)
    await _check_regions(body.regions)
    body.review_checks = check_review(body.status, body.review_checks, PLANT_CHECKS)
    return await _save(db.plants, slug, body.model_dump())


@api_router.delete("/plants/{slug}")
async def delete_plant(slug: str, _: dict = Depends(editor)):
    if (await db.plants.delete_one({"slug": slug})).deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}


@api_router.post("/lineage", response_model=Lineage)
async def create_lineage(body: LineageIn, _: dict = Depends(editor)):
    check_no_claims(body.summary, body.body)
    await _check_regions([body.region])
    body.review_checks = check_review(body.status, body.review_checks, LINEAGE_CHECKS)
    return await _save(db.lineage, None, body.model_dump())



@api_router.put("/lineage/{slug}", response_model=Lineage)
async def update_lineage(slug: str, body: LineageIn, _: dict = Depends(editor)):
    check_no_claims(body.summary, body.body)
    await _check_regions([body.region])
    body.review_checks = check_review(body.status, body.review_checks, LINEAGE_CHECKS)
    data = await _save(db.lineage, slug, body.model_dump())
    if data["slug"] != slug:
        await db.plants.update_many({"lineage": slug}, {"$set": {"lineage.$": data["slug"]}})
    return data


@api_router.delete("/lineage/{slug}")
async def delete_lineage(slug: str, _: dict = Depends(editor)):
    if (await db.lineage.delete_one({"slug": slug})).deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    await db.plants.update_many({"lineage": slug}, {"$pull": {"lineage": slug}})
    return {"ok": True}


@api_router.post("/regions", response_model=RegionIn)
async def create_region(body: RegionIn, _: dict = Depends(editor)):
    if await db.regions.find_one({"id": body.id}):
        raise HTTPException(status_code=409, detail="A region with this id already exists")
    await db.regions.insert_one(body.model_dump())
    return body


@api_router.put("/regions/{region_id}", response_model=RegionIn)
async def update_region(region_id: str, body: RegionIn, _: dict = Depends(editor)):
    if body.id != region_id:
        raise HTTPException(status_code=422, detail="A region's id cannot be changed")
    if (await db.regions.replace_one({"id": region_id}, body.model_dump())).matched_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return body


@api_router.delete("/regions/{region_id}")
async def delete_region(region_id: str, _: dict = Depends(editor)):
    if await db.plants.count_documents({"regions": region_id}) or await db.lineage.count_documents({"region": region_id}):
        raise HTTPException(status_code=409, detail="Move the plants and lineage notes in this region first")
    if (await db.regions.delete_one({"id": region_id})).deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}


# ---------- voice backup (opt-in; anyone holding the secret link can listen) ----------
AUDIO_TYPES = {"audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/mpeg": "mp3", "audio/wav": "wav", "audio/x-wav": "wav"}
MAX_AUDIO = 25 * 1024 * 1024


def _storage_error(exc: Exception) -> HTTPException:
    code = getattr(getattr(exc, "response", None), "status_code", None)
    if code in (402, 439):
        return HTTPException(status_code=503, detail="Voice backup storage is full right now. Please try again later.")
    return HTTPException(status_code=502, detail="Voice backup is unavailable right now. Please try again.")


@api_router.post("/voice")
async def backup_voice(file: UploadFile = File(...), label: str = Form(""), duration: float = Form(0)):
    content_type = (file.content_type or "").split(";")[0].strip().lower()
    if content_type not in AUDIO_TYPES:
        raise HTTPException(status_code=415, detail="Only audio recordings can be backed up")
    data = await file.read()
    if not data or len(data) > MAX_AUDIO:
        raise HTTPException(status_code=413, detail="Recordings up to 25 MB can be backed up")
    token, delete_key = secrets.token_urlsafe(24), secrets.token_urlsafe(24)
    path = f"{APP_NAME}/voices/{uuid.uuid4()}.{AUDIO_TYPES[content_type]}"
    try:
        result = await run_in_threadpool(put_object, path, data, content_type)
    except Exception as exc:
        raise _storage_error(exc)
    await db.voice_backups.insert_one({
        "token": token, "delete_key": delete_key, "storage_path": result["path"], "content_type": content_type,
        "size": result.get("size", len(data)), "label": label.strip()[:120], "duration": duration,
        "is_deleted": False, "created_at": now_iso(),
    })
    return {"token": token, "delete_key": delete_key}


async def _voice(token: str) -> dict:
    doc = await db.voice_backups.find_one({"token": token, "is_deleted": False}, NO_ID)
    if not doc:
        raise HTTPException(status_code=404, detail="This recording is not backed up, or the family has removed it")
    return doc


@api_router.get("/voice/{token}")
async def voice_meta(token: str):
    doc = await _voice(token)
    return {"label": doc["label"], "duration": doc["duration"], "created_at": doc["created_at"]}


@api_router.get("/voice/{token}/audio")
async def voice_audio(token: str):
    doc = await _voice(token)
    try:
        data, _ = await run_in_threadpool(get_object, doc["storage_path"])
    except Exception as exc:
        raise _storage_error(exc)
    return Response(content=data, media_type=doc["content_type"], headers={"Cache-Control": "private, max-age=3600"})


@api_router.delete("/voice/{token}")
async def remove_voice(token: str, x_delete_key: str = Header(...)):
    doc = await db.voice_backups.find_one({"token": token, "is_deleted": False}, {"delete_key": 1})
    if not doc or not secrets.compare_digest(doc["delete_key"], x_delete_key):
        raise HTTPException(status_code=404, detail="Not found")
    await db.voice_backups.update_one({"token": token}, {"$set": {"is_deleted": True, "deleted_at": now_iso()}})
    return {"ok": True}


app.include_router(api_router)
app.include_router(clerk_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')


async def seed() -> None:
    # Each seed entry is inserted once; later editor edits or deletions are never undone.
    meta = await db.meta.find_one({"_key": "seeded"}) or {}
    if not meta and await db.meta.find_one({"_key": "seeded_v1"}):
        meta = {"plants": [p["slug"] for p in PLANTS], "lineage": [n["slug"] for n in LINEAGE if n["slug"] != "afro-appalachia"]}
    done = {k: set(meta.get(k, [])) for k in ("plants", "lineage", "regions")}
    for coll, items, key in (("plants", PLANTS, "slug"), ("lineage", LINEAGE, "slug"), ("regions", REGIONS, "id")):
        for item in items:
            if item[key] not in done[coll]:
                doc = item if coll == "regions" else {**item, "updated_at": now_iso()}
                await db[coll].update_one({key: item[key]}, {"$setOnInsert": doc}, upsert=True)
                done[coll].add(item[key])
    for r in REGIONS:  # fill map fields on regions stored before they existed
        await db.regions.update_one({"id": r["id"], "short_name": {"$exists": False}}, {"$set": r})
    await db.meta.update_one({"_key": "seeded"}, {"$set": {k: sorted(v) for k, v in done.items()}}, upsert=True)


@app.on_event("startup")
async def startup():
    app.state.index_task = asyncio.create_task(ensure_indexes())
    for old, new in RETIRED_ROLES.items():
        await db.users.update_many({"role": old}, {"$set": {"role": new}})
    await seed()


@app.on_event("shutdown")
async def shutdown_db_client():
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()
