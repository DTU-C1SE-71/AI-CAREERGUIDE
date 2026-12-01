"""@blast-radius: api — những route alias trước đây chưa được đi qua."""
import pytest
import httpx
from app.main import app
from app.core.database import get_db

@pytest.mark.asyncio
async def test_guest_recommended_majors_is_empty_or_unassessed_never_500():
    async def no_db(): yield None
    app.dependency_overrides[get_db]=no_db
    try:
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app,raise_app_exceptions=False),base_url="http://test") as client:
            for prefix in ("/api","/api/v1"):
                response=await client.get(prefix+"/recommender/majors")
                assert response.status_code==422
                assert response.json()["detail"]["code"]=="CHUA_HOAN_THANH_BAI_TEST"
    finally: app.dependency_overrides.pop(get_db,None)
