"""lib-fx / life / teleport: leaving and arriving (fxkit; kinds `scanline`, `motes`)."""
from fxkit import Effect, Layer, Life

TAGS = ["life", "teleport", "one-shot", "anchor:feet"]
_out = Effect("out", title="Biến mất", space="ground", weight="medium", pal="arcane", extent=240, tags=["medium", "leave"],
    desc="a band sweeps DOWN the body spraying pixels upward, the body is gone; a ring and a flash stay on the floor",
    layers=[
        Layer("ring",     role="secondary", z="back", life=Life(0.0, 0.12, 0.0, 0.25), r=(20, 80), width=10, squash=0.3),
        Layer("scanline", role="primary",     life=Life(0.0, 0.3, 0.1, 0.35), reverse=True),
        Layer("star",     role="flash", plane=("ground", 0.4), life=Life(0.28, 0.033, 0.0, 0.12), n=6, arc=(-180, 180), length=70, width=22),
        Layer("embers",   role="particles",   life=Life(0.2, 0.05, 0.3, 0.5), n=8, area=(30, 50), rise=(30, 80)),
    ])
EFFECTS = {
    "out": _out,
    "in": _out.variant("in", title="Xuất hiện", tags=["medium", "arrive"],
        desc="the reverse: the band climbs and builds the body, a ring closes in the floor",
        layers={"scanline": {"reverse": False}}),
}

# ---- other ways to vanish and arrive
EFFECTS["blink"] = Effect("blink", title="Chớp dịch chuyển", space="ground", weight="medium", pal="arcane", extent=240, tags=["topdown", "medium", "flash"],
    desc="a long white cross flares at the body, a double flat ring spreads on the floor and violet motes hang where it was",
    layers=[
        Layer("ring",  role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.25), r=(14, 100), width=10, squash=0.4),
        Layer("ring",  id="ring2", role="secondary", z="back", life=Life(0.066, 0.1, 0.0, 0.25), r=(10, 70), width=8, squash=0.4),
        Layer("star",  id="cross", role="primary", at=("a", 0, 50), life=Life(0.0, 0.05, 0.05, 0.3), n=4, even=True, length=150, width=16, minor=0),
        Layer("star",  role="flash", at=("a", 0, 50), life=Life(0.0, 0.033, 0.0, 0.1), n=6, length=60, width=30),
        Layer("motes", role="particles", life=Life(0.05, 0.2, 0.2, 0.5), n=22, rise=60, size=4.5)])
EFFECTS["portal"] = Effect("portal", title="Cổng dịch chuyển", space="ground", weight="heavy", pal="holy", extent=260, tags=["topdown", "heavy", "gate"],
    desc="a tall narrow gate seal opens in front of the body, turns, flares and closes; a seal lies on the floor in front of it and motes stream through",
    layers=[
        Layer("runecircle", id="floor", role="secondary", z="back", plane=("ground", 0.4), life=Life(0.0, 0.2, 0.3, 0.3), r=60),
        Layer("runecircle", id="gate", role="primary", at=("a", 0, 60), life=Life(0.0, 0.2, 0.3, 0.3), r=70, sx=0.38, points=6, skip=2, spin=1.2),
        Layer("star",       role="flash", at=("a", 0, 60), life=Life(0.15, 0.033, 0.0, 0.12), n=6, length=70, width=26),
        Layer("motes",      role="particles", life=Life(0.15, 0.2, 0.2, 0.5), n=26, w=40, h=120, rise=40, size=4.5),
        Layer("dust",       role="smoke", z="back", life=Life(0.15, 0.1, 0.1, 0.5), tone="light", reach=80, height=28)])
EFFECTS["smoke_step"] = Effect("smoke_step", title="Biến mất trong khói", space="ground", weight="medium", pal="shadow", extent=240, tags=["topdown", "medium", "smoke"],
    desc="a dark cloud boils up round the body and hides it, stars fly out of it, the cloud tears and is eaten",
    layers=[
        Layer("ring",  role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.2), r=(14, 80), width=9, squash=0.4),
        Layer("smoke", role="smoke", z="back", life=Life(0.0, 0.13, 0.15, 0.6), height=120, width=100, n=5, dark=True),
        Layer("smoke", id="cap", role="smoke", life=Life(0.05, 0.13, 0.1, 0.5), height=90, width=80, n=4, dark=False),
        Layer("star",  role="flash", at=("a", 0, 40), life=Life(0.0, 0.033, 0.0, 0.1), n=6, length=60, width=22),
        Layer("scraps", role="particles", life=Life(0.05, 0.033, 0.0, 0.6), n=9, arc=(20, 160), speed=(150, 360), gravity=100)])
