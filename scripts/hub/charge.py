"""Ask the Asset Hub before a paid fal.ai call, when the script runs inside a Hub session.

The paid scripts (gen_image.py, fal_video.py, motion_proxy/text2motion.py) call `hub.charge.charge(amount, what)` right before the
request that costs money. Outside the Hub (no HUB_URL in the environment) it does nothing. Inside, it POSTs
/api/agent/charge and waits: the Hub allows it at once (under the per-command threshold, or inside an amount the user
approved for the running command, and within the session and day budgets) or shows a card and waits for the user.
A refusal stops the script before anything is sent: nothing is paid.

Every script that sends a paid request to fal.ai calls it, the reference-to-video `*.run.py` scripts included:
  sys.path.insert(0, 'scripts'); from hub.charge import charge; charge(usd, "what", quality)

The Hub's sessions get HUB_URL and HUB_SESSION_ID from the Hub; child processes inherit them.
"""
from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request


def _post(url: str, body: dict, timeout: float = 40) -> dict:
    req = urllib.request.Request(url, data=json.dumps(body).encode("utf-8"),
                                 headers={"Content-Type": "application/json", "X-Asset-Hub": "1"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def charge(amount: float | None, what: str, quality: str = "low") -> None:
    """Block until the Hub allows `amount` USD for `what`; exit the script if it refuses. No-op outside the Hub.
    `quality` other than low is never allowed without a card (CLAUDE.md cost guard)."""
    hub = os.environ.get("HUB_URL")
    if not hub:
        return
    session = os.environ.get("HUB_SESSION_ID", "")
    try:
        r = _post(hub + "/api/agent/charge", {"session": session, "amount": amount, "what": what, "quality": quality})
        while r.get("action") == "ask":
            w = _post(hub + "/api/agent/wait", {"session": session, "id": r["id"]})
            if w.get("done"):
                r = {"action": "allow" if w.get("allow") else "deny", "reason": w.get("reason", "")}
    except (urllib.error.URLError, OSError, ValueError) as e:
        sys.exit(f"Asset Hub: could not ask for approval ({e}); nothing was sent to fal.ai")
    if r.get("action") != "allow":
        sys.exit(f"Asset Hub: {r.get('reason') or 'the user declined this spend'}; nothing was sent to fal.ai")
    print(f"Asset Hub: approved ~${(amount or 0):.4f} for {what}", file=sys.stderr)
