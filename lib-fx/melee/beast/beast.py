"""lib-fx / melee / beast: claws (fxkit; kind `claw`)."""
from fxkit import Effect, Layer, Life

TAGS = ["melee", "beast", "one-shot", "anchor:contact"]
_rake = Effect("rake", title="Ba vệt vuốt", space="aim", weight="medium", pal="blood", extent=240, tags=["medium", "claw"],
    desc="three parallel marks tear across one after another, each with a sharp start, a fat middle and a needle end; drops fly off the cut",
    layers=[
        Layer("claw",   role="primary",             life=Life(0.0, 0.12, 0.08, 0.35)),
        Layer("star",   role="flash", life=Life(0.0, 0.033, 0.0, 0.1), n=4, length=60, width=24, minor=1),
        Layer("scraps", role="particles",           life=Life(0.05, 0.033, 0.0, 0.6), n=8, arc=(-40, 90), speed=(160, 380), gravity=600),
    ])
EFFECTS = {
    "rake": _rake,
    "double": _rake.variant("double", title="Vuốt chéo", pal="poison", tags=["medium", "cross"],
        desc="two marks crossing into an X",
        layers={"claw": {"n": 2, "cross": True, "slant": 50, "spacing": 0, "length": 170}}),
    "maul": _rake.variant("maul", title="Vồ nặng", pal="fire", weight="heavy", tags=["heavy"],
        desc="five wide marks, heavier and longer",
        layers={"claw": {"n": 5, "width": 22, "length": 190, "spacing": 24}, "scraps": {"n": 12}}),
}
EFFECTS["maul"].layers.insert(1, Layer("ring", role="secondary", z="back", life=Life(0.033, 0.08, 0.0, 0.2), r=(14, 90), width=9))
