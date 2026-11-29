"""Upload finished videos to the owner's Google Drive (full quality, resumable upload).

Usage: python3 -I tools/drive_upload.py <folder name> <file.mp4>[=<title>] ...
Creates the folder in My Drive if it doesn't exist (only folders this app made are visible to it),
skips files whose title already exists there, and prints a link for each upload.

Auth: same OAuth client as YouTube (client ID/secret injected by the proxy for oauth2.googleapis.com);
the refresh token comes from DRIVE_REFRESH_TOKEN (scope drive.file only, kept separate from YouTube).
"""
import json, os, sys, urllib.parse, urllib.request

token = os.environ.get("DRIVE_REFRESH_TOKEN")
if not token:
    sys.exit("DRIVE_REFRESH_TOKEN is not set (add it in the cloud environment's variables)")


def call(url, data=None, headers=None, method=None):
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=900) as r:
            return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()


st, _, body = call("https://oauth2.googleapis.com/token", urllib.parse.urlencode(
    {"grant_type": "refresh_token", "refresh_token": token}).encode(), {"Content-Type": "application/x-www-form-urlencoded"})
if st != 200:
    sys.exit(f"token refresh failed: {st} {body[:300]!r}")
auth = {"Authorization": "Bearer " + json.loads(body)["access_token"]}
API = "https://www.googleapis.com/drive/v3/files"


def find(q):
    st, _, b = call(API + "?" + urllib.parse.urlencode({"q": q, "fields": "files(id,name,webViewLink)"}), headers=auth)
    return json.loads(b).get("files", []) if st == 200 else []


folder_name = sys.argv[1]
q = f"name = '{folder_name}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false"
hits = find(q)
if hits:
    folder = hits[0]["id"]
else:
    st, _, b = call(API + "?fields=id,webViewLink", json.dumps({"name": folder_name, "mimeType": "application/vnd.google-apps.folder"}).encode(),
                    {**auth, "Content-Type": "application/json"}, "POST")
    folder = json.loads(b)["id"]
print(f"folder: https://drive.google.com/drive/folders/{folder}")

for arg in sys.argv[2:]:
    path, _, title = arg.partition("=")
    title = title or os.path.basename(path)
    if find(f"name = '{title}' and '{folder}' in parents and trashed = false"):
        print(f"skip (already there): {title}"); continue
    size = os.path.getsize(path)
    st, h, b = call("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,webViewLink",
                    json.dumps({"name": title, "parents": [folder]}).encode(),
                    {**auth, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": "video/mp4",
                     "X-Upload-Content-Length": str(size)}, "POST")
    loc = h.get("Location") or h.get("location")
    if st != 200 or not loc:
        print(f"FAILED to start {title}: {st} {b[:200]!r}"); continue
    with open(path, "rb") as f:
        st, _, b = call(loc, f.read(), {**auth, "Content-Type": "video/mp4", "Content-Length": str(size)}, "PUT")
    print(f"uploaded: {title} -> {json.loads(b).get('webViewLink')}" if st in (200, 201) else f"FAILED {title}: {st} {b[:200]!r}")
