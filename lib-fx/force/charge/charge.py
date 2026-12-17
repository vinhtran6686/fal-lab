"""lib-fx / force / charge: gathering energy before a blow (fxkit; kind `converge`: polar spiral)."""
from fxkit import Effect, Layer, Life

TAGS = ["force", "charge", "one-shot", "anchor:caster"]
_orb = Effect("orb", title="Tụ khí xoáy", space="point", weight="medium", pal="sun", extent=260, tags=["medium", "spiral"],
    desc="slivers spiral inward and an orb swells at the centre; when they arrive the orb pops into a burst of needles and a ring",
    layers=[
        Layer("converge", role="primary",        life=Life(-0.5, 0.5, 0.0, 0.3)),
        Layer("ring",     role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.22), r=(20, 110), width=10),
        Layer("star",     role="flash",          life=Life(0.0, 0.033, 0.0, 0.12), n=6, length=90, width=34, minor=2),
        Layer("scraps",   role="particles",      life=Life(0.033, 0.033, 0.0, 0.6), n=10, arc=(-180, 180), speed=(180, 420), gravity=60),
    ])
EFFECTS = {
    "orb": _orb,
    "ground": _orb.variant("ground", title="Tụ khí dưới chân", pal="fire", tags=["medium", "ground"],
        desc="the same gathering lying flat on the ground around the feet: a wide disc of slivers",
        layers={"converge": {"squash": 0.35, "radius": 170, "orb": 30, "n": 18}}),
    "dark": _orb.variant("dark", title="Tụ bóng tối", pal="shadow", weight="heavy", tags=["heavy", "dark"],
        desc="a slower, bigger gathering in shadow colours",
        layers={"converge": {"radius": 170, "orb": 36, "spin": 3.0, "n": 18}}),
}
