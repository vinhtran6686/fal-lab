"""lib-fx / force / beam: continuous energy from a to b (fxkit; kind `braid`: braided strands made of travelling sines)."""
from fxkit import Effect, Layer, Life

TAGS = ["force", "beam", "sustained-ish", "anchor:caster", "target:b"]
_braid = Effect("braid", title="Tia bện", space="span", weight="heavy", pal="arcane", reach=300, extent=220, tags=["heavy", "braid"],
    desc="three strands twist around a bright straight core and race out to the target; a flash blooms at the source, a pointed burst and "
         "ring at the end; the strands un-twist and the beam is eaten from the source",
    layers=[
        Layer("star",   id="muzzle", role="flash", at="a", life=Life(0.0, 0.033, 0.0, 0.1), n=5, length=60, width=30, minor=2),
        Layer("braid",  role="primary",                    life=Life(-0.1, 0.1, 0.35, 0.4)),
        Layer("ring",   role="secondary", at="b", z="back", life=Life(0.0, 0.1, 0.1, 0.25), r=(16, 90), width=10),
        Layer("star",   role="core", at="b",               life=Life(0.0, 0.066, 0.3, 0.3), n=6, length=96, width=36),
        Layer("scraps", role="particles", at="b",          life=Life(0.05, 0.033, 0.3, 0.6), n=10, arc=(-90, 90), speed=(180, 420), gravity=300),
    ])
EFFECTS = {
    "braid": _braid,
    "arc": _braid.variant("arc", title="Tia điện bện", pal="lightning", weight="medium", tags=["medium", "thin"],
        desc="two thin fast strands: a crackling cable",
        layers={"braid": {"strands": 2, "width": 6, "amp": 14, "freq": 5, "speed": 22}, "ring": False}),
    "inferno": _braid.variant("inferno", title="Tia lửa dày", pal="fire", weight="heavy", tags=["heavy", "thick"],
        desc="four fat strands in fire colours: a flamethrower line",
        layers={"braid": {"strands": 4, "width": 17, "amp": 28, "freq": 2.2, "speed": 12}}),
}
