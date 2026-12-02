import os, base64, json, urllib.request, ssl

TOKEN = os.environ["GHTOKEN"]
REPO = "V5-create/dsh"
SRC = r"E:\dsh"

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

def api(path, method="GET", body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request("https://api.github.com" + path, data=data, method=method,
        headers={"Authorization": "Bearer " + TOKEN, "User-Agent": "dsh-push",
                 "Accept": "application/vnd.github+json"})
    try:
        r = urllib.request.urlopen(req, timeout=60, context=ctx)
        return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"{}")

EXCLUDE = {".git", ".npm-cache", ".push_script.py", "push_script.py"}

files = []
for root, dirs, names in os.walk(SRC):
    rel_root = os.path.relpath(root, SRC).replace("\\", "/")
    parts = rel_root.split("/")
    if parts[0] in EXCLUDE:
        dirs[:] = []
        continue
    dirs[:] = [d for d in dirs if d not in EXCLUDE]
    for n in names:
        if n in EXCLUDE:
            continue
        rel = os.path.relpath(os.path.join(root, n), SRC).replace("\\", "/")
        files.append(rel)
print("files to push:", len(files))

tree_items = []
for rel in files:
    with open(os.path.join(SRC, rel), "rb") as f:
        raw = f.read()
    try:
        raw.decode("utf-8", "strict")
        body = {"content": raw.decode("utf-8", "strict"), "encoding": "utf-8"}
    except UnicodeDecodeError:
        body = {"content": base64.b64encode(raw).decode(), "encoding": "base64"}
    s, d = api(f"/repos/{REPO}/git/blobs", method="POST", body=body)
    if s != 201:
        print("BLOB FAIL", rel, s, d.get("message")); raise SystemExit(1)
    tree_items.append({"path": rel, "mode": "100644", "type": "blob", "sha": d["sha"]})
print("blobs created:", len(tree_items))

s, d = api(f"/repos/{REPO}/git/refs/heads/main")
parent_sha = d["object"]["sha"]
print("parent:", parent_sha)

s, d = api(f"/repos/{REPO}/git/trees", method="POST", body={"tree": tree_items})
if s != 201:
    print("TREE FAIL", s, d.get("message")); raise SystemExit(1)
tree_sha = d["sha"]
print("tree:", tree_sha)

s, d = api(f"/repos/{REPO}/git/commits", method="POST", body={
    "message": "Map default-workspace data to GitHub", "tree": tree_sha, "parents": [parent_sha]})
if s != 201:
    print("COMMIT FAIL", s, d.get("message")); raise SystemExit(1)
commit_sha = d["sha"]
print("commit:", commit_sha)

s, d = api(f"/repos/{REPO}/git/refs/heads/main", method="PATCH", body={"sha": commit_sha})
print("push:", s, d.get("object", {}).get("sha", d.get("message")))
