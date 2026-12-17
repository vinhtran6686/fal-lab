"""lib-fx / life / respawn: a character returns (fxkit; kinds `runecircle`, `scanline`)."""
from fxkit import Effect, Layer, Life

TAGS = ["life", "respawn", "one-shot", "anchor:feet"]
_circle = Effect("circle", title="Hồi sinh trận", space="ground", weight="heavy", pal="holy", extent=260, tags=["heavy", "seal"],
    desc="a big seal draws itself on the floor and turns, a sweep builds the body inside it and golden motes rise",
    layers=[
        Layer("runecircle", role="secondary", z="back", plane=("ground", 0.35), life=Life(0.0, 0.25, 0.5, 0.4), r=100, points=8, skip=3),
        Layer("star",       id="flash0", role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=6, arc=(-180, 180), length=60, width=20),
        Layer("scanline",   role="primary",     life=Life(0.25, 0.3, 0.1, 0.35)),
        Layer("star",       role="flash", plane=("ground", 0.4), life=Life(0.55, 0.033, 0.0, 0.12), n=8, arc=(-180, 180), length=100, width=28),
        Layer("embers",     role="particles",   life=Life(0.3, 0.05, 0.5, 0.55), n=12, area=(60, 40), rise=(30, 80)),
    ])
EFFECTS = {
    "circle": _circle,
    "ember": _circle.variant("ember", title="Hồi sinh lửa", pal="fire", tags=["heavy", "fire"],
        desc="the same seal in fire colours with a five-point star",
        layers={"runecircle": {"points": 5, "skip": 2}}),
}
