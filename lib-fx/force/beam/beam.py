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

# 2026-12-17 reference round (the user's rail gun / laser sheets): a white core in a thin coloured edge, jagged electric outlines hugging it and
# looping out at the muzzle, a hit of long thin spikes, swirl arcs and grey rock chunks thrown over the floor.
_rail = Effect("rail", title="Súng ray", space="span", weight="heavy", pal="arcane", reach=320, extent=250, tags=["topdown", "heavy", "rail", "ref-2026-12-17"],
    desc="an orb flares at the muzzle, a white-cored beam with a thin violet edge shoots to the target in two frames and ends in a spear point; jagged electric outlines "
         "hug it and loop out wide in front of the muzzle; the target bursts into a white blob with swirl arcs, very long thin spikes with dots on their ends and grey "
         "rock chunks thrown over the floor; a flat ring and a scorch line on the floor; the beam is eaten from the muzzle end",
    layers=[
        Layer("converge", role="core", at="a", life=Life(-0.25, 0.25, 0.0, 0.12), n=7, radius=50, orb=12, spin=1.6),
        Layer("lines",    id="scorch", role="ground", z="back", plane=("ground", 0.5), at=("a", 0, -4), life=Life(0.0, 0.1, 0.25, 0.45), n=2, length=0, width=14, spread=8, dir=0),
        Layer("railbeam", role="primary", life=Life(0.0, 0.066, 0.2, 0.3)),
        Layer("ring",     role="secondary", at="b", z="back", life=Life(0.033, 0.1, 0.0, 0.25), r=(14, 90), width=8, squash=0.4),
        Layer("sparkhit", role="core", at="b", life=Life(0.033, 0.066, 0.066, 0.35)),
        Layer("embers",   role="particles", at="b", life=Life(0.1, 0.05, 0.2, 0.45), n=6, area=(50, 20), rise=(20, 50))])
EFFECTS["rail"] = _rail
EFFECTS["rail_venom"] = _rail.variant("rail_venom", title="Súng ray độc", pal="poison", tags=["heavy", "rail", "green"],
    desc="the same rail shot in toxic green: the outlines loop wider at the muzzle and wander more",
    layers={"railbeam": {"loop": 44, "amp": 20, "strands": 4}, "sparkhit": {"spikes": 7, "arcs": 4}})
EFFECTS["rail_ember"] = _rail.variant("rail_ember", title="Súng ray lửa", pal="fire", tags=["heavy", "rail", "fire"],
    desc="a fire-coloured rail shot: a thicker core, two long straight outlines, a hit with fewer, longer spikes",
    layers={"railbeam": {"width": 15, "strands": 2, "amp": 10, "loop": 18}, "sparkhit": {"spikes": 4, "length": 150, "swirl": 1}})
_laser = Effect("laser", title="Đạn laser", space="travel", weight="medium", pal="frost", reach=300, extent=220, tags=["topdown", "medium", "laser", "ref-2026-12-17"],
    desc="a short flash at the muzzle, a white egg-shaped bolt with a cyan rim flies to the target trailing a ragged spray of droplets and dashes, "
         "and bursts into a small white blob with long thin spikes, swirl arcs and a few grey chips",
    layers=[
        Layer("muzzleflash", role="flash", at="a", life=Life(-0.25, 0.033, 0.0, 0.1), length=46, width=30, points=5, dashes=0),
        Layer("plasma",   role="primary", life=Life(-0.25, 0.25, 0.0, 0.08)),
        Layer("sparkhit", role="core", at="b", life=Life(0.0, 0.066, 0.033, 0.3), r=22, spikes=5, length=90, chunks=5, arcs=2, throw=110),
        Layer("ring",     role="secondary", at="b", z="back", life=Life(0.033, 0.08, 0.0, 0.2), r=(10, 60), width=6, squash=0.4),
        Layer("scraps",   role="particles", at="b", life=Life(0.033, 0.033, 0.0, 0.45), n=6, arc=(-180, 180), speed=(140, 300), gravity=300, size=10)])
EFFECTS["laser"] = _laser
EFFECTS["laser_rose"] = _laser.variant("laser_rose", title="Đạn laser hồng", pal="arcane", tags=["medium", "laser"],
    desc="the laser bolt in violet with a longer spray", layers={"plasma": {"tail": 200, "spray": 12}})
