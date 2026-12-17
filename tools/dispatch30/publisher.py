"""Host-only, create-only publication of isolated drafts to the selected CO root."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import runpy
from urllib.parse import quote, unquote, urlparse

CO = "Open Construction Projects/Claude outputs"
ARTIFACTS = CO + "/dispatch/artifacts"
DRIVE = "b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz"
HOST = "omnimechusa.sharepoint.com"


from contracts import Blocked

class PublicationBlocked(Blocked):pass

def blocked():
    return PublicationBlocked("Inspect this job's private publication evidence and choose a fresh allowed draft filename; no existing file was overwritten.")


class SelectedGraph:
    """Reuse main's existing certificate/KV token helper, never its setup functions."""
    def __init__(self, helper):
        self.helper = Path(helper)
        self.token = None
        self.drive = DRIVE
        self.base = "https://graph.microsoft.com/v1.0/drives/" + self.drive

    def request(self, method, path, **kwargs):
        import requests
        if self.token is None:
            # Lazy: no credential access or network at installation/import/validation.
            if self.helper.resolve() != Path("C:/AI/round28/hub/infra/provision28.py").resolve():
                raise PublicationBlocked("needs Tom: restore the existing selected-site token helper path")
            api = runpy.run_path(str(self.helper))
            self.token = api["graph_token"]()
        try:
            extra_headers = kwargs.pop("headers", {})
            if any(k.casefold() == "authorization" for k in extra_headers):
                raise ValueError("Caller cannot replace Graph authentication")
            response = requests.request(method, self.base + path,
                headers={"Authorization": "Bearer " + self.token, **extra_headers}, timeout=90,
                allow_redirects=False, **kwargs)
        except Exception:
            raise PublicationBlocked("needs Tom: inspect the dispatch artifact publication receipt; Graph response is uncertain, so do not overwrite or blindly retry") from None
        return response

    def get_path(self, path):
        response = self.request("GET", "/root:/" + quote(path, safe="/"))
        if response.status_code == 404:
            return None
        if response.status_code != 200:
            raise PublicationBlocked("needs Tom: inspect selected-site access for the dispatch draft folder; no permission changes were attempted")
        return response.json()

    def ensure_folders(self, parent):
        # Never create/modify the business CO root; it must already exist.
        current = self.get_path(CO)
        if not current or "folder" not in current:
            raise blocked()
        relative = PurePosixPath(parent).relative_to(CO)
        traversed = CO
        for name in relative.parts:
            traversed += "/" + name
            child = self.get_path(traversed)
            if child is None:
                response = self.request("POST", "/items/" + quote(current["id"], safe="") + "/children",
                    json={"name": name, "folder": {}, "@microsoft.graph.conflictBehavior": "fail"})
                if response.status_code == 409:
                    child = self.get_path(traversed)
                elif response.status_code == 201:
                    child = response.json()
                else:
                    raise PublicationBlocked("needs Tom: inspect create-only dispatch folder access; existing resources were preserved")
            if not child or "folder" not in child or child.get("name") != name:
                raise blocked()
            current = child
        return current

    def verify(self, item, path, expected_hash, expected_size):
        if item.get("name") != PurePosixPath(path).name or item.get("size") != expected_size:
            raise blocked()
        web_url = item.get("webUrl", "")
        url = urlparse(web_url)
        if url.scheme != "https" or url.hostname != HOST or url.username or url.password:
            raise blocked()
        response = self.request("GET", "/items/" + quote(item["id"], safe="") + "/content", stream=True)
        if response.status_code in {301, 302, 303, 307, 308}:
            import requests
            target = response.headers.get("Location", "")
            location = urlparse(target)
            response.close()
            if location.scheme != "https" or location.hostname != HOST or location.username or location.password:
                raise blocked()
            try:
                response = requests.get(target, stream=True, timeout=90, allow_redirects=False)
            except Exception:
                raise PublicationBlocked("needs Tom: inspect the retained dispatch upload; readback was unavailable") from None
        if response.status_code != 200:
            response.close()
            raise PublicationBlocked("needs Tom: inspect the retained dispatch draft; readback is not verified")
        digest, count = hashlib.sha256(), 0
        try:
            for chunk in response.iter_content(65536):
                count += len(chunk)
                if count > expected_size:
                    raise blocked()
                digest.update(chunk)
        finally:
            response.close()
        if count != expected_size or digest.hexdigest() != expected_hash:
            raise PublicationBlocked("needs Tom: inspect the dispatch draft readback hash; existing files were preserved")
        return {"path": path, "webUrl": web_url, "id": item["id"], "bytes": count,
                "sha256": digest.hexdigest(), "readbackVerified": True}

    def create(self, source, path, expected_hash, expected_size):
        if self.get_path(path) is not None:
            raise blocked()  # Even identical existing content is not overwritten/reused without our receipt.
        parent = self.ensure_folders(str(PurePosixPath(path).parent))
        name = PurePosixPath(path).name
        response = self.request("POST", "/items/" + quote(parent["id"], safe="") + ":/" + quote(name, safe="") + ":/createUploadSession",
            json={"item": {"@microsoft.graph.conflictBehavior": "fail"}})
        if response.status_code not in {200, 201}:
            raise blocked()
        upload_url = response.json().get("uploadUrl", "")
        parsed = urlparse(upload_url)
        if parsed.scheme != "https" or parsed.hostname != HOST or parsed.username or parsed.password:
            raise blocked()
        if expected_size == 0:
            raise PublicationBlocked("needs Tom: supply a nonempty draft artifact; nothing was overwritten")
        import requests
        offset, item = 0, None
        # No Authorization header is forwarded to this short-lived capability URL.
        with source.open("rb") as file:
            while True:
                chunk = file.read(10 * 327680)
                if not chunk:
                    break
                try:
                    response = requests.put(upload_url, data=chunk, timeout=90, allow_redirects=False,
                        headers={"Content-Length": str(len(chunk)),
                                 "Content-Range": f"bytes {offset}-{offset+len(chunk)-1}/{expected_size}"})
                except Exception:
                    raise PublicationBlocked("needs Tom: inspect the upload receipt and existing draft before retrying an uncertain Graph response") from None
                offset += len(chunk)
                if response.status_code in {200, 201}:
                    item = response.json()
                elif response.status_code != 202:
                    raise blocked()
        if offset != expected_size or item is None or item.get("parentReference", {}).get("id") != parent["id"]:
            raise blocked()
        return self.verify(item, path, expected_hash, expected_size)

    def reverify(self, receipt):
        item = self.get_path(receipt["path"])
        if item is None or item.get("id") != receipt["id"]:
            raise blocked()
        return self.verify(item, receipt["path"], receipt["sha256"], receipt["bytes"])
