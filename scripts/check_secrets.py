"""Scan tracked files without echoing sensitive matches or opening local env files."""
import re
import subprocess
from pathlib import Path

patterns = re.compile(
    rb"AIza[\w-]{35}|sb_secret_[\w-]{16,}|gh[pousr]_[\w]{30,}|github_pat_[\w]{40,}"
    rb"|-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----"
    rb"|eyJ[\w-]{14,}\.eyJ[\w-]{14,}\.[\w-]{20,}"
    rb"|postgres(?:ql)?://[^\s:/]+:[^\s@]{6,}@"
    rb"|(?:GEMINI_API_KEY|SUPABASE_SERVICE_ROLE_KEY|EMBEDDING_ADMIN_TOKEN)\s*=\s*['\"]?[\w.-]{24,}"
)
files = subprocess.check_output(["git","ls-files","-z"]).decode().split("\0")
bad = []
for name in filter(None, files):
    path = Path(name)
    if path.name.startswith(".env") and path.name != ".env.example" or path.suffix in {".key",".pem",".sqlite3"} or path.name.startswith("samarth-pilot-"):
        bad.append(name)
    elif path.is_file() and not path.is_symlink():
        data = path.read_bytes()
        if b"\x00" not in data and patterns.search(data):
            bad.append(name)
if bad:
    raise SystemExit("Review potential secrets in: " + ", ".join(bad))
print("Tracked file secret checks passed")
