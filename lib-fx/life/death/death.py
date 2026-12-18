"""lib-fx / life / death: a character comes apart (fxkit; kind `motes`)."""
from fxkit import Effect, Layer, Life

TAGS = ["life", "death", "one-shot", "anchor:feet"]
_dissolve = Effect("dissolve", title="Tan thành mảnh", space="ground", weight="medium", pal="shadow", extent=340, tags=["medium", "dissolve"],
    desc="a body-sized cloud of diamonds lifts off from the head down, drifting and shrinking; a dark ring settles on the floor",
    layers=[
        Layer("ring",  role="secondary", z="back", life=Life(0.0, 0.12, 0.0, 0.3), r=(20, 80), width=10, squash=0.3),
        Layer("motes", role="primary",     life=Life(0.0, 0.3, 0.2, 0.45)),
        Layer("star",  role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=6, arc=(-180, 180), length=60, width=20),
        Layer("embers", role="particles",  life=Life(0.15, 0.05, 0.4, 0.55), n=8, area=(36, 50), rise=(20, 60)),
    ])
EFFECTS = {
    "dissolve": _dissolve,
    "ash": _dissolve.variant("ash", title="Hoá tro", pal="fire", tags=["medium", "fire"],
        desc="the same lift in ember colours, more motes, rising from the feet",
        layers={"motes": {"n": 64, "from_top": False, "rise": 150}}),
    "soul": _dissolve.variant("soul", title="Linh hồn bay", pal="spirit", weight="light", tags=["light", "soul"],
        desc="a few pale motes rising far and slowly",
        layers={"motes": {"n": 22, "rise": 220, "size": 6.5, "drift": 30}}),
}

# ---- thicker deaths: a stain on the floor, a shock ring, smoke and debris in addition to the lifting motes
def _thick(name, title, pal, desc, extra, tags=("heavy",)):
    return Effect(name, title=title, space="ground", weight="heavy", pal=pal, extent=340, tags=["topdown"] + list(tags), desc=desc, layers=[
        Layer("pool",  role="ground", z="back", plane=("ground", 0.4), life=Life(0.0, 0.25, 0.4, 0.6), r=58),
        Layer("ring",  role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.25), r=(16, 100), width=11, squash=0.4),
        Layer("motes", role="primary", life=Life(0.0, 0.3, 0.2, 0.45)),
        Layer("star",  role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=7, arc=(-180, 180), length=80, width=24),
        Layer("dust",  role="smoke", z="back", life=Life(0.033, 0.1, 0.1, 0.6), tone="dark", reach=120, height=44),
        Layer("scraps", role="particles", life=Life(0.033, 0.033, 0.0, 0.7), n=10, arc=(20, 160), speed=(160, 380), gravity=800, floor=True, r0=24),
        Layer("embers", role="particles", id="embers", life=Life(0.15, 0.05, 0.4, 0.6), n=8, area=(36, 50), rise=(20, 60))] + extra)
EFFECTS["remains"] = _thick("remains", "Tan xác", "shadow", "the body comes apart upward while a dark stain spreads under it, a shock ring, dust, debris and rising wisps", [])
EFFECTS["gore"] = _thick("gore", "Nổ tung", "blood", "a bloody burst: a big star, a crimson stain, drops thrown out and falling, smoke and a ring", [Layer("smoke", id="bloom", role="smoke", z="back", life=Life(0.0, 0.13, 0.1, 0.55), height=90, width=110, n=4, dark=True)], ("heavy", "blood"))
EFFECTS["crumble"] = _thick("crumble", "Vỡ vụn", "earth", "a stone body crumbles: chunks fall and bounce, dust rolls out, a grey stain", [], ("heavy", "stone"))
