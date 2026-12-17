"""lib-fx / force / beam: continuous energy from a to b (fxkit; kind `braid`) with the floor effects a high camera needs: a charge orb at the muzzle,
a scorch line burned along the floor under the beam, and a flat ring and burst at the target."""
from fxkit import Effect, Layer, Life

TAGS = ["force", "beam", "one-shot", "anchor:caster", "target:b", "topdown"]
_braid = Effect("braid", title="Tia bện", space="span", weight="heavy", pal="arcane", reach=300, extent=240, tags=["topdown", "heavy", "braid"],
    desc="a small orb gathers at the muzzle, then three strands twist around a bright core and race to the target; a scorch line is burned on the floor under the beam, "
         "a pointed burst and a flat ring at the end; the strands un-twist and the beam is eaten from the source",
    layers=[
        Layer("converge", role="core", at="a", life=Life(-0.3, 0.3, 0.0, 0.2), n=8, radius=60, orb=14, spin=1.4),
        Layer("lines",    id="scorch", role="ground", z="back", plane=("ground", 0.5), at=("a", 0, -6), life=Life(0.0, 0.1, 0.3, 0.5), n=2, length=0, width=22, spread=10, dir=0),
        Layer("braid",    role="primary", life=Life(-0.1, 0.1, 0.35, 0.4)),
        Layer("ring",     role="secondary", at="b", z="back", life=Life(0.0, 0.1, 0.1, 0.25), r=(16, 100), width=10, squash=0.4),
        Layer("star",     id="impact", role="flash", at="b", life=Life(0.0, 0.066, 0.3, 0.3), n=6, length=96, width=36),
        Layer("scraps",   role="particles", at="b", life=Life(0.05, 0.033, 0.3, 0.7), n=10, arc=(-90, 90), speed=(180, 420), gravity=300)])
EFFECTS = {
    "braid": _braid,
    "arc": _braid.variant("arc", title="Tia điện bện", pal="lightning", weight="medium", tags=["medium", "thin"],
        desc="two thin fast strands: a crackling cable",
        layers={"braid": {"strands": 2, "width": 6, "amp": 14, "freq": 5, "speed": 22}, "ring": False}),
    "inferno": _braid.variant("inferno", title="Tia lửa dày", pal="fire", weight="heavy", tags=["heavy", "thick"],
        desc="four fat strands in fire colours: a flamethrower line that scorches the floor",
        layers={"braid": {"strands": 4, "width": 17, "amp": 28, "freq": 2.2, "speed": 12}, "scorch": {"width": 34}}),
    "prism": _braid.variant("prism", title="Tia lăng kính", pal="holy", weight="heavy", tags=["heavy", "light"],
        desc="five slow strands of pale light, a wide scorch of light on the floor",
        layers={"braid": {"strands": 5, "width": 8, "amp": 34, "freq": 1.6, "speed": 6}, "scorch": {"width": 44}}),
}
