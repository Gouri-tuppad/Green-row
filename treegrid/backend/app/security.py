import datetime as dt

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .config import settings
from .db import get_db
from .models import Farmer

bearer = HTTPBearer()


def create_token(farmer: Farmer) -> str:
    exp = dt.datetime.now(dt.timezone.utc) + dt.timedelta(minutes=settings.jwt_minutes)
    return jwt.encode({"sub": str(farmer.id), "role": farmer.role, "exp": exp},
                      settings.jwt_secret, algorithm="HS256")


def current_user(cred: HTTPAuthorizationCredentials = Depends(bearer),
                 db: Session = Depends(get_db)) -> Farmer:
    try:
        data = jwt.decode(cred.credentials, settings.jwt_secret, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired token")
    user = db.get(Farmer, int(data["sub"]))
    if not user:
        raise HTTPException(401, "Unknown user")
    return user


def require_role(*roles: str):
    def dep(user: Farmer = Depends(current_user)) -> Farmer:
        if user.role not in roles:
            raise HTTPException(403, "Not allowed")
        return user
    return dep
