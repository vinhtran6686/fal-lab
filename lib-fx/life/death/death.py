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
