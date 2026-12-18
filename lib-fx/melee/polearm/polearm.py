"""lib-fx / melee / polearm: spears and halberds seen from a high camera (fxkit; kinds `rf_beam`, `rf_hit`, `rf_dust`, `rf_sparks` (reference formula), `groundslash`, `lines`). a = the hand, b = the tip."""
from fxkit import Effect, Layer, Life

TAGS = ["melee", "polearm", "one-shot", "anchor:caster", "target:b"]
_lance = Effect("lance", title="Đâm thương", space="span", weight="heavy", pal="steel", reach=240, extent=230, glow=None,
    tags=["topdown", "heavy", "thrust", "ref-2026-12-17", "refstyle"],
    desc="round 3 (the user found round 2 ugly): the thrust is ONE straight white ray of light, even and thin, with a pale blue rim and glow and a point "
         "at the tip, shot out in two frames; two thin blue lightning bolts crawl round it; the tip bursts into a small white star with a few long "
         "thin spikes and two grey chips; a small grey puff stays behind the tip; a few sparks fall",
    layers=[
        Layer("rf_ray",    id="lance", role="primary", life=Life(0.0, 0.066, 0.08, 0.22), width=8, bolts=2, amp=9, step=26, orb_r=0, tip=0.12,
              rim="#3aa0ff", halo="#8ab8ff"),
        Layer("rf_hit",    id="star", role="core", at="b", life=Life(0.033, 0.05, 0.04, 0.3), r=11, spikes=4, length=70, arcs=1, rocks=2, spread=35, puffs=0,
              rim="#3aa0ff", halo="#8ab8ff"),
        Layer("rf_dust",   id="puff", role="smoke", at="b", z="back", life=Life(0.066, 0.1, 0.05, 0.5), reach=22, height=16, groups=1, front=False, curls=0, puffs=1),
        Layer("rf_sparks", id="sparks", role="particles", at="b", life=Life(0.066, 0.05, 0.1, 0.4), n=5, speed=140, core="#ffffff", rim="#3aa0ff", halo="#8ab8ff")])
EFFECTS = {
    "lance": _lance,
    "flame": _lance.variant("flame", title="Đâm thương lửa", pal="fire", tags=["heavy", "fire"],
        desc="the same thrust in fire colours: a thicker white ray with a pink glow and three orange bolts round it, a wider burst of spikes at the tip",
        layers={"lance": {"width": 11, "bolts": 3, "amp": 11, "rim": "#ff9a10", "halo": "#ff80d0"}, "star": {"spikes": 6, "length": 95, "r": 15, "rim": "#ff9a10", "halo": "#ff80d0"},
                "sparks": {"rim": "#ff9a10", "halo": "#ff9a10", "core": "#fff2b8"}}),
    "needle": _lance.variant("needle", title="Đâm kim", pal="frost", weight="medium", tags=["medium", "fast"],
        desc="a very thin fast stab: a hair-thin white ray with a cyan glow and one bolt round it, a small spiky hit with no rocks",
        layers={"lance": {"width": 4, "bolts": 1, "amp": 6, "rim": "#22d8f2", "halo": "#8ab8ff", "life": Life(0.0, 0.05, 0.05, 0.22)}, "puff": False,
                "star": {"r": 11, "spikes": 4, "length": 60, "rocks": 0, "arcs": 0, "rim": "#22d8f2", "halo": "#8ab8ff"}, "sparks": {"n": 4, "rim": "#22d8f2", "halo": "#8ab8ff"}}),
    "sweep": Effect("sweep", title="Quét giáo", space="ground", weight="heavy", pal="wind", extent=260, tags=["topdown", "heavy", "sweep"],
        desc="a long halberd sweep: a wide thin arc on the floor at the full reach of the pole with wind lines following it, a flat ring and dust",
        layers=[
            Layer("ring",        role="secondary", z="back", life=Life(0.0, 0.08, 0.0, 0.2), r=(20, 130), width=9, squash=0.4),
            Layer("groundslash", role="primary", plane=("ground", 0.45), life=Life(0.0, 0.14, 0.05, 0.3), r=135, a0=-80, sweep=160, thick=18, echoes=3),
            Layer("lines",       role="accent", plane=("ground", 0.45), life=Life(0.0, 0.12, 0.05, 0.3), n=8, length=110, width=3, spread=130, dir=0, lead=40),
            Layer("star",        role="flash", plane=("ground", 0.4), life=Life(0.07, 0.033, 0.0, 0.1), n=6, arc=(-180, 180), length=70, width=20, even=0.6),
            Layer("dust",        role="smoke", z="back", life=Life(0.07, 0.1, 0.05, 0.5), tone="light", reach=150, height=30)]),
}
