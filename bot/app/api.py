import logging
from typing import Any

import httpx

from .texts import GENERIC_ERROR

log = logging.getLogger(__name__)


class ApiError(Exception):
    def __init__(self, message: str = GENERIC_ERROR):
        super().__init__(message)
        self.message = message


def _error_from(response: httpx.Response) -> ApiError:
    try:
        detail = response.json().get("detail")
    except Exception:
        detail = None
    if isinstance(detail, str) and detail.strip():
        return ApiError(detail)
    return ApiError()


class SnappoApi:
    def __init__(self, base_url: str):
        self.client = httpx.AsyncClient(
            base_url=f"{base_url}/api/v1",
            timeout=httpx.Timeout(90.0, connect=10.0),
        )

    async def close(self) -> None:
        await self.client.aclose()

    async def _request(self, method: str, url: str, **kwargs: Any) -> httpx.Response:
        try:
            response = await self.client.request(method, url, **kwargs)
        except httpx.HTTPError as exc:
            log.warning("API %s %s failed: %s", method, url, type(exc).__name__)
            raise ApiError() from exc
        if response.status_code >= 400:
            log.warning("API %s %s -> %s", method, url, response.status_code)
            raise _error_from(response)
        return response

    async def submit_issue(
        self, reporter_id: str, lat: float, lng: float, text: str, photos: list[bytes], address: str = ""
    ) -> dict:
        data = {"reporter_id": reporter_id, "lat": str(lat), "lng": str(lng), "text": text}
        if address:
            data["address"] = address
        files = [("files", (f"photo{i + 1}.jpg", content, "image/jpeg")) for i, content in enumerate(photos)]
        response = await self._request("POST", "/issues", data=data, files=files)
        return response.json()

    async def my_issues(self, reporter_id: str) -> list[dict]:
        response = await self._request("GET", "/my/issues", params={"reporter_id": reporter_id})
        return response.json()

    async def issue(self, issue_id: int) -> dict:
        response = await self._request("GET", f"/issues/{issue_id}")
        return response.json()

    async def feedback(self, issue_id: int, reporter_id: str, fixed: bool, comment: str = "") -> dict:
        body = {"reporter_id": reporter_id, "fixed": fixed, "comment": comment}
        response = await self._request("POST", f"/issues/{issue_id}/feedback", json=body)
        return response.json()

    async def media(self, url: str) -> bytes:
        response = await self._request("GET", url.removeprefix("/api/v1"))
        return response.content

    async def notifications(self, reporter_id: str) -> list[dict]:
        response = await self._request("GET", "/notifications", params={"reporter_id": reporter_id})
        return response.json()

    async def mark_read(self, reporter_id: str) -> None:
        await self._request("POST", "/notifications/read", json={"reporter_id": reporter_id})
