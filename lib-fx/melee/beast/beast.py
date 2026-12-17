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

# ---- top-down additions: a bite (screen plane) and claw marks scraped on the floor
EFFECTS["bite"] = Effect("bite", title="Cắn", space="aim", weight="medium", pal="blood", extent=200, tags=["topdown", "medium", "bite"],
    desc="two toothed jaws snap shut on the contact point, a flat ring and a few drops fly; the jaws are eaten from the teeth",
    layers=[
        Layer("ring",   role="secondary", z="back", life=Life(0.033, 0.08, 0.0, 0.2), r=(12, 70), width=8, squash=0.4),
        Layer("jaws",   role="primary", life=Life(0.0, 0.08, 0.12, 0.3)),
        Layer("star",   role="flash", life=Life(0.066, 0.033, 0.0, 0.1), n=5, length=50, width=20, minor=1),
        Layer("scraps", role="particles", life=Life(0.066, 0.033, 0.0, 0.6), n=9, arc=(-180, 180), speed=(150, 360), gravity=600)])
EFFECTS["scratch"] = Effect("scratch", title="Cào xuống đất", space="ground", weight="heavy", pal="earth", extent=240, tags=["topdown", "heavy", "claw"],
    desc="four claw marks are torn into the floor, lying flat on the ground plane, dust and chunks fly and a flat ring spreads",
    layers=[
        Layer("ring",   role="secondary", z="back", life=Life(0.0, 0.08, 0.0, 0.2), r=(16, 100), width=10, squash=0.4),
        Layer("claw",   role="primary", plane=("ground", 0.45), life=Life(0.0, 0.12, 0.1, 0.4), n=4, length=160, spacing=28, width=16, slant=-25, bend=0.15),
        Layer("star",   role="flash", plane=("ground", 0.4), life=Life(0.05, 0.033, 0.0, 0.1), n=6, arc=(-180, 180), length=70, width=22, even=0.6),
        Layer("scraps", role="particles", life=Life(0.05, 0.033, 0.0, 0.65), n=10, arc=(30, 150), speed=(200, 420), gravity=800, floor=True, r0=30),
        Layer("dust",   role="smoke", z="back", life=Life(0.05, 0.1, 0.05, 0.55), tone="dark", reach=120, height=34)])
