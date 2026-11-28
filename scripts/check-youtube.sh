#!/usr/bin/env bash
# Checks the YouTube connection and prints which channel videos will post to.
# The OAuth client ID/secret are injected by the cloud environment's proxy for
# oauth2.googleapis.com, so they never appear here. YT_REFRESH_TOKEN is an
# environment variable on the "ShortLoveStories" cloud environment.
set -euo pipefail

if [ -z "${YT_REFRESH_TOKEN:-}" ]; then
  echo "FAIL: YT_REFRESH_TOKEN is not set. Add it under the ShortLoveStories environment's variables, then start a new session." >&2
  exit 1
fi

resp=$(curl -sS https://oauth2.googleapis.com/token \
  --data-urlencode "grant_type=refresh_token" \
  --data-urlencode "refresh_token=${YT_REFRESH_TOKEN}")
token=$(jq -r '.access_token // empty' <<<"$resp")
if [ -z "$token" ]; then
  echo "FAIL: Google refused the refresh token: $(jq -c '{error, error_description}' <<<"$resp")" >&2
  echo "Hint: unauthorized_client means the token was made with a different OAuth client; invalid_grant means it was revoked or expired." >&2
  exit 1
fi

scopes=$(jq -r '.scope' <<<"$resp")
echo "Scopes: $scopes"
if ! grep -q 'youtube.upload' <<<"$scopes"; then
  echo "FAIL: the token lacks the youtube.upload scope, so it cannot post videos." >&2
  exit 1
fi

ch=$(curl -sS -H "Authorization: Bearer ${token}" \
  "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true")
name=$(jq -r '.items[0].snippet.title // empty' <<<"$ch")
if [ -n "$name" ]; then
  echo "OK: connected. Videos will post to the channel: $name"
else
  echo "OK: connected and allowed to upload (add the youtube.readonly scope to see the channel name)."
fi
