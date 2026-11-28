"""Upload a video to YouTube (Shorts are just vertical videos under 3 minutes).

Usage: python3 -I tools/youtube_upload.py <video.mp4> <post.json>
post.json: {"title": "...", "description": "...", "tags": [...], "privacy": "public", "publishAt": "<optional UTC time>",
            "categoryId": "1", "madeForKids": false}

Auth: the OAuth client ID/secret are injected by the cloud environment's proxy for
oauth2.googleapis.com; the refresh token comes from the YT_REFRESH_TOKEN variable.
Prints the video id, URL and the status YouTube reports after the upload.
"""
import json, os, sys, urllib.parse, urllib.request

video, post_path = sys.argv[1], sys.argv[2]
post = json.load(open(post_path))
token = os.environ.get("YT_REFRESH_TOKEN")
if not token:
    sys.exit("YT_REFRESH_TOKEN is not set")


def call(url, data=None, headers=None, method=None):
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()


status, _, body = call("https://oauth2.googleapis.com/token", urllib.parse.urlencode(
    {"grant_type": "refresh_token", "refresh_token": token}).encode(),
    {"Content-Type": "application/x-www-form-urlencoded"})
if status != 200:
    sys.exit(f"token refresh failed: {status} {body[:300]!r}")
access = json.loads(body)["access_token"]
auth = {"Authorization": f"Bearer {access}"}

meta = {
    "snippet": {"title": post["title"][:100], "description": post["description"][:5000],
                "tags": post.get("tags", []), "categoryId": str(post.get("categoryId", "1"))},
    "status": {"privacyStatus": post.get("privacy", "public"),
               "selfDeclaredMadeForKids": bool(post.get("madeForKids", False))},
}
if post.get("publishAt"):  # scheduled: upload private, YouTube makes it public at publishAt (RFC 3339, UTC)
    meta["status"]["privacyStatus"] = "private"
    meta["status"]["publishAt"] = post["publishAt"]
size = os.path.getsize(video)
status, headers, body = call(
    "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
    json.dumps(meta).encode(),
    {**auth, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": "video/mp4",
     "X-Upload-Content-Length": str(size)}, "POST")
location = headers.get("Location") or headers.get("location")
if status != 200 or not location:
    sys.exit(f"could not start upload: {status} {body[:500]!r}")

with open(video, "rb") as f:
    data = f.read()
status, _, body = call(location, data, {**auth, "Content-Type": "video/mp4", "Content-Length": str(size)}, "PUT")
if status not in (200, 201):
    sys.exit(f"upload failed: {status} {body[:500]!r}")
vid = json.loads(body)["id"]

status, _, body = call(f"https://www.googleapis.com/youtube/v3/videos?part=status,snippet&id={vid}", headers=auth)
info = json.loads(body)["items"][0] if status == 200 and json.loads(body).get("items") else {}
st = info.get("status", {})
print(json.dumps({"id": vid, "url": f"https://youtube.com/shorts/{vid}", "privacyStatus": st.get("privacyStatus"),
                  "uploadStatus": st.get("uploadStatus"), "publishAt": st.get("publishAt"), "title": info.get("snippet", {}).get("title")}, indent=1))
