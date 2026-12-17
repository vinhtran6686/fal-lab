"""lib-fx / melee / polearm: spear thrusts (fxkit; kind `helix`)."""
from fxkit import Effect, Layer, Life

TAGS = ["melee", "polearm", "one-shot", "anchor:caster", "target:b"]
_thrust = Effect("drill", title="Đâm xoắn", space="span", weight="medium", pal="wind", reach=230, extent=200, tags=["medium", "thrust"],
    desc="two strands wind tight around the line of the thrust and close at the tip, which flares in a pointed burst; air rings spread back",
    layers=[
        Layer("helix",  role="primary",                    life=Life(0.0, 0.066, 0.12, 0.3)),
        Layer("star",   role="core", at="b",               life=Life(0.0, 0.05, 0.0, 0.25), n=5, arc=(-60, 60), length=90, width=30),
        Layer("ring",   role="secondary", at="b", z="back", life=Life(0.033, 0.1, 0.0, 0.2), r=(14, 70), width=8),
        Layer("scraps", role="particles", at="b",          life=Life(0.033, 0.033, 0.0, 0.55), n=7, arc=(-70, 70), speed=(160, 360)),
    ])
EFFECTS = {
    "drill": _thrust,
    "pierce": _thrust.variant("pierce", title="Đâm xuyên", pal="steel", weight="light", tags=["light"],
        desc="a thin fast stab",
        layers={"helix": {"width": 6, "amp": 8, "turns": 2, "life": Life(0.0, 0.05, 0.05, 0.25)}, "ring": False}),
    "storm": _thrust.variant("storm", title="Đâm lốc lửa", pal="fire", weight="heavy", tags=["heavy", "fire"],
        desc="a fat burning drill with a wide spiral",
        layers={"helix": {"width": 14, "amp": 28, "turns": 4}}),
}
