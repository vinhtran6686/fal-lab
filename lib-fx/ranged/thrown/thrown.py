"""lib-fx / ranged / thrown: spinning blade wheels (fxkit; kind `spinner`). a = the hand, b = the target; flight 0.3 s."""
from fxkit import Effect, Layer, Life

TAGS = ["ranged", "thrown", "one-shot", "anchor:caster", "target:b"]
_wheel = Effect("wheel", title="Vòng dao xoay", space="travel", weight="medium", pal="steel", reach=260, extent=240, tags=["medium", "spin"],
    desc="a pinwheel of three crescent blades spins to the target with three after-images; a cross of sparks at the hit",
    layers=[
        Layer("groundshadow", role="accent", z="back", life=Life(-0.3, 0.3, 0.0, 0.12), r=18),
        Layer("spinner", role="primary",           life=Life(-0.3, 0.3, 0.0, 0.12), bend=0.3),
        Layer("star",    role="core", at="b",      life=Life(0.0, 0.05, 0.0, 0.25), n=5, length=76, width=26, minor=2),
        Layer("ring",    role="secondary", at="b", z="back", life=Life(0.033, 0.08, 0.0, 0.2), r=(12, 64), width=8, squash=0.4),
        Layer("scraps",  role="particles", at="b", life=Life(0.033, 0.033, 0.0, 0.5), n=8, arc=(-100, 100), speed=(160, 380), gravity=300),
    ])
EFFECTS = {
    "wheel": _wheel,
    "boomerang": _wheel.variant("boomerang", title="Rìu bay cong", pal="sun", tags=["medium", "arc"],
        desc="a high bowed flight with a bigger two-blade wheel and its shadow on the floor",
        layers={"spinner": {"bend": 0.5, "blades": 2, "r": 40}}),
    "frost": _wheel.variant("frost", title="Phi tiêu băng", pal="ice", weight="light", tags=["light", "ice"],
        desc="four small ice stars",
        layers={"spinner": {"blades": 4, "r": 24, "spin": 30}}),
}
