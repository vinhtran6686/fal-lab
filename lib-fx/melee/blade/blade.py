"""lib-fx / melee / blade: crossing cuts (fxkit; kind `claw` drawn as sword cuts)."""
from fxkit import Effect, Layer, Life

TAGS = ["melee", "blade", "one-shot", "anchor:contact"]
_x = Effect("cross", title="Chém chữ X", space="aim", weight="medium", pal="steel", extent=260, tags=["medium", "cross"],
    desc="two long thin cuts cross one after the other and a white star flashes where they meet; sparks fly",
    layers=[
        Layer("claw",   role="primary",             life=Life(0.0, 0.12, 0.08, 0.35), n=2, cross=True, slant=42, spacing=0, length=220, width=13, bend=0.12),
        Layer("star",   role="flash", life=Life(0.066, 0.033, 0.0, 0.12), n=4, length=80, width=26, minor=2),
        Layer("scraps", role="particles",           life=Life(0.066, 0.033, 0.0, 0.55), n=9, arc=(-180, 180), speed=(180, 420), gravity=200),
    ])
EFFECTS = {
    "cross": _x,
    "triple": _x.variant("triple", title="Ba nhát song song", pal="frost", tags=["medium", "triple"],
        desc="three parallel cuts, stepping closer",
        layers={"claw": {"n": 3, "cross": False, "slant": -20, "spacing": 30, "length": 230, "width": 11}}),
    "fire": _x.variant("fire", title="Chém chữ X lửa", pal="fire", weight="medium", tags=["medium", "fire"],
        desc="the cross in flame colours, fatter",
        layers={"claw": {"width": 20}}),
}
