"""lib-fx / life / spawn: a character arrives (fxkit; kinds `runecircle`, `scanline`, `risering`)."""
from fxkit import Effect, Layer, Life

TAGS = ["life", "spawn", "one-shot", "anchor:feet"]
_scan = Effect("scan", title="Hiện hình quét", space="ground", weight="heavy", pal="arcane", extent=240, tags=["heavy", "scan"],
    desc="a rune seal turns on the floor, a bright band sweeps up a body-sized area spraying square pixels, rings climb behind it and motes settle",
    layers=[
        Layer("runecircle", role="secondary", z="back", plane=("ground", 0.35), life=Life(0.0, 0.2, 0.15, 0.25), r=80),
        Layer("scanline",   role="primary",             life=Life(0.0, 0.3, 0.1, 0.35)),
        Layer("risering",   role="core",                life=Life(0.05, 0.3, 0.1, 0.35), rise=120, rx=42, ry=12),
        Layer("star",       role="flash", plane=("ground", 0.4), life=Life(0.3, 0.033, 0.0, 0.1), n=7, arc=(-180, 180), length=80, width=24),
        Layer("embers",     role="particles",           life=Life(0.2, 0.05, 0.4, 0.5), n=9, area=(40, 60), rise=(20, 50)),
    ])
EFFECTS = {
    "scan": _scan,
    "gate": _scan.variant("gate", title="Cổng sáng", pal="holy", weight="medium", tags=["medium"],
        desc="a lighter arrival: only the seal and the sweep",
        layers={"risering": False}),
}
