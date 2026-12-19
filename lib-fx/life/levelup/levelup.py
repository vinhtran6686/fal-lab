"""lib-fx / life / levelup: power gained (fxkit; kinds `risering`, `chevrons`, `runecircle`)."""
from fxkit import Effect, Layer, Life

TAGS = ["life", "levelup", "one-shot", "anchor:feet"]
_ascend = Effect("ascend", title="Thăng cấp", space="ground", weight="heavy", pal="sun", extent=260, tags=["heavy", "rings"],
    desc="a seal opens on the floor, rings climb the body one after another, arrow-heads follow and golden motes drift up",
    layers=[
        Layer("runecircle", role="secondary", z="back", plane=("ground", 0.35), life=Life(0.0, 0.2, 0.2, 0.25), r=70),
        Layer("risering",   role="primary",     life=Life(0.0, 0.4, 0.2, 0.35), n=5, rise=150),
        Layer("chevrons",   role="core",        life=Life(0.15, 0.3, 0.1, 0.3), n=2, rise=140, width=46),
        Layer("star",       role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=7, arc=(-180, 180), length=80, width=24),
        Layer("embers",     role="particles",   life=Life(0.15, 0.05, 0.5, 0.55), n=12, area=(40, 40), rise=(40, 90)),
    ])
EFFECTS = {
    "ascend": _ascend,
    "nova": _ascend.variant("nova", title="Thăng cấp bùng", pal="holy", tags=["heavy", "burst"],
        desc="a bigger seal and wider rings",
        layers={"runecircle": {"r": 110, "points": 9, "skip": 4}, "risering": {"rx": 66, "ry": 18, "n": 6}}),
}
