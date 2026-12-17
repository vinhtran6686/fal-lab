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
