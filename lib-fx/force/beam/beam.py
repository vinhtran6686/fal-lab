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

# 2026-12-17 reference round 3 (the user's note on round 2): a laser is ONE very straight ray of light; the lightning only runs
# AROUND it to add power (round 2 drew a bundle of lightning strands instead). Kind `rf_ray` for the rail, `rf_bolt` style "ray"
# for the laser shots (a straight streak of light with two thin bolts crawling round it).
# 2026-12-17 reference round 2 (the user's rail gun / laser sheets, redrawn with the reference formula `refstyle`, not the old kit):
# every bright shape is a WHITE body with a thin crisp coloured rim and a wide soft halo of its own colour; thin tapered strokes, much empty space.
# Rail (sheet row 1-3): a white core that is thin at the muzzle and ends in a spear point, a pale sleeve of halo, 2-4 thin coloured strands that
# wander round it, a white orb at the muzzle; the hit is a white blob with long thin spikes (dots on their ends), swirl arcs, grey puffs and
# two-grey rock chunks thrown out. Laser (sheet 5): a white egg-shaped head with a coloured halo and a tail of lines / spray / dots.
_RAIL = dict(rim="#1a8cff", halo="#b070ff", orb="#ff70e8")
_rail = Effect("rail", title="Súng ray", space="span", weight="heavy", pal="arcane", reach=320, extent=250, glow=None,
    tags=["topdown", "heavy", "rail", "ref-2026-12-17", "refstyle"],
    desc="a white orb flares at the muzzle, ONE straight white ray of light with a pale violet rim and a violet glow shoots to the target in two "
         "frames, three thin blue lightning bolts crawl round it and cross it, redrawn every two frames; the target bursts into a white blob with a crisp violet rim, long thin spikes with dots on "
         "their ends, swirl arcs, grey puffs and grey rock chunks thrown out; violet sparks fall; the beam retracts from the muzzle",
    layers=[
        Layer("rf_ray",    id="beam", role="primary", life=Life(0.0, 0.066, 0.2, 0.3), width=6, bolts=3, amp=13, bolt_w=1.3, halo_px=5, halo2_k=2.0, core_rim=1.4, bolt_halo=2.5, step=34, **_RAIL),
        Layer("rf_hit",    id="hit", role="core", at="b", life=Life(0.033, 0.05, 0.08, 0.45), rim="#c070ff", halo="#c080ff", r=18, spikes=6, length=80, spread=55),
        Layer("rf_sparks", id="sparks", role="particles", at="b", life=Life(0.066, 0.05, 0.15, 0.5), n=8, speed=160, core="#ffffff", rim="#c070ff", halo="#b070ff"),
        Layer("rf_dust",   id="smoke", role="smoke", at="b", z="back", life=Life(0.1, 0.12, 0.1, 0.6), reach=46, height=26, groups=1, front=False, curls=0, puffs=2)])
EFFECTS["rail"] = _rail
EFFECTS["rail_venom"] = _rail.variant("rail_venom", title="Súng ray độc", pal="poison", tags=["heavy", "rail", "green"],
    desc="the same rail shot in toxic green (sheet row 2): a green-glowing ray, four green bolts that swing out wide in front of the muzzle",
    layers={"beam": {"rim": "#10e060", "halo": "#10e060", "orb": "#7dff9a", "bolts": 4, "loop": 16},
            "hit": {"rim": "#10e060", "halo": "#30e070", "spikes": 7}, "sparks": {"rim": "#10e060", "halo": "#10e060"}})
EFFECTS["rail_ember"] = _rail.variant("rail_ember", title="Súng ray lửa", pal="fire", tags=["heavy", "rail", "fire"],
    desc="a fire rail shot (sheet row 3): a slightly wider thin ray with a pink glow, two long orange bolts with long straight runs, a hit with fewer, longer spikes",
    layers={"beam": {"rim": "#ff9a10", "halo": "#ff80d0", "orb": "#ff80d0", "bolts": 2, "width": 7.5, "step": 44, "amp": 10},
            "hit": {"rim": "#ff9a10", "halo": "#ff80d0", "spikes": 4, "length": 120}, "sparks": {"rim": "#ff9a10", "halo": "#ff9a10", "core": "#fff2b8"}})
_laser = Effect("laser", title="Đạn laser", space="travel", weight="medium", pal="poison", reach=300, extent=220, glow=None,
    tags=["topdown", "medium", "laser", "ref-2026-12-17", "refstyle"],
    desc="the shot is a streak of light: a long straight white streak, brightest at the head, with a salmon glow, two thin lime lightning bolts crawl "
         "round it (laser sheet row 1); it bursts into a white blob with a jagged shell, a few long spikes, small grey puffs and rock chips; sparks fall",
    layers=[
        Layer("rf_bolt",   id="bolt", role="primary", life=Life(-0.25, 0.25, 0.0, 0.07), style="ray", r=8, length=150, rim="#8ee02a", head="#ff9070"),
        Layer("rf_hit",    id="hit", role="core", at="b", life=Life(0.0, 0.05, 0.06, 0.4), style="laser", rim="#ff9070", halo="#ff9070", r=14, spikes=3, length=45, dots=False, arcs=1, spread=45, rocks=8),
        Layer("rf_sparks", id="sparks", role="particles", at="b", life=Life(0.033, 0.05, 0.12, 0.5), n=6, speed=140, core="#ffffff", rim="#ff9070", halo="#ff9070")])
EFFECTS["laser"] = _laser
EFFECTS["laser_rose"] = _laser.variant("laser_rose", title="Đạn laser tím", pal="arcane", tags=["medium", "laser"],
    desc="the laser streak in violet with cyan lightning round it (laser sheet row 3)",
    layers={"bolt": {"rim": "#24c8f0", "head": "#c080ff"}, "hit": {"rim": "#c080ff", "halo": "#c080ff"}, "sparks": {"rim": "#c080ff", "halo": "#c080ff"}})
EFFECTS["laser_ice"] = _laser.variant("laser_ice", title="Đạn laser băng", pal="frost", tags=["medium", "laser", "ice"],
    desc="the laser streak in pale blue with cyan lightning round it (laser sheet row 2)",
    layers={"bolt": {"rim": "#22d8f2", "head": "#8ab8ff"}, "hit": {"rim": "#22d8f2", "halo": "#8ab8ff"}, "sparks": {"rim": "#22d8f2", "halo": "#8ab8ff"}})
