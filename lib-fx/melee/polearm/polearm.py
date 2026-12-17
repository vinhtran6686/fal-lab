"""lib-fx / melee / polearm: spears and halberds seen from a high camera (fxkit; kinds `railbeam`, `sparkhit`, `celdust`, `groundslash`, `lines`). a = the hand, b = the tip."""
from fxkit import Effect, Layer, Life

TAGS = ["melee", "polearm", "one-shot", "anchor:caster", "target:b"]
_lance = Effect("lance", title="Đâm thương", space="span", weight="heavy", pal="steel", reach=240, extent=230, tags=["topdown", "heavy", "thrust", "ref-2026-12-17"],
    desc="redrawn from the rail gun sheet: the spear's thrust is a white-cored streak with a thin coloured edge that shoots out in two frames and ends in a spear point, "
         "two jagged outlines hug it; the tip bursts into long thin spikes, swirl arcs and grey chips thrown over the floor; speed lines lie on the floor beside it and "
         "a cel dust puff is kicked at the feet",
    layers=[
        Layer("lines",    role="accent", plane=("ground", 0.45), life=Life(0.0, 0.08, 0.05, 0.3), n=4, length=200, width=4, spread=40, dir=0),
        Layer("celdust",  id="dust", role="smoke", at="a", z="back", life=Life(0.0, 0.1, 0.05, 0.45), reach=60, height=34, groups=1, puffs=2),
        Layer("railbeam", id="lance", role="primary", life=Life(0.0, 0.066, 0.1, 0.25), width=10, edge=1.6, strands=2, amp=10, loop=0, orb=0, tip=0.14),
        Layer("sparkhit", id="star", role="core", at="b", life=Life(0.04, 0.066, 0.033, 0.3), r=20, spikes=5, length=95, chunks=5, arcs=1, throw=120),
        Layer("ring",     role="secondary", at="b", z="back", life=Life(0.05, 0.08, 0.0, 0.2), r=(12, 76), width=8, squash=0.4)])
EFFECTS = {
    "lance": _lance,
    "flame": _lance.variant("flame", title="Đâm thương lửa", pal="fire", tags=["heavy", "fire"],
        desc="the same thrust in fire colours: a thicker streak, three outlines, a wider burst of spikes at the tip",
        layers={"lance": {"width": 13, "strands": 3, "amp": 14}, "star": {"spikes": 7, "length": 120, "r": 26}}),
    "needle": _lance.variant("needle", title="Đâm kim", pal="frost", weight="medium", tags=["medium", "fast"],
        desc="a very thin fast stab: a hair-thin white streak with one outline and a small spiky hit",
        layers={"lance": {"width": 5, "strands": 1, "amp": 6, "life": Life(0.0, 0.05, 0.05, 0.22)}, "lines": {"n": 3, "life": Life(0.0, 0.08, 0.1, 0.45)}, "dust": False,
                "star": {"r": 12, "spikes": 4, "length": 70, "chunks": 0, "arcs": 0}}),
    "sweep": Effect("sweep", title="Quét giáo", space="ground", weight="heavy", pal="wind", extent=260, tags=["topdown", "heavy", "sweep"],
        desc="a long halberd sweep: a wide thin arc on the floor at the full reach of the pole with wind lines following it, a flat ring and dust",
        layers=[
            Layer("ring",        role="secondary", z="back", life=Life(0.0, 0.08, 0.0, 0.2), r=(20, 130), width=9, squash=0.4),
            Layer("groundslash", role="primary", plane=("ground", 0.45), life=Life(0.0, 0.14, 0.05, 0.3), r=135, a0=-80, sweep=160, thick=18, echoes=3),
            Layer("lines",       role="accent", plane=("ground", 0.45), life=Life(0.0, 0.12, 0.05, 0.3), n=8, length=110, width=3, spread=130, dir=0, lead=40),
            Layer("star",        role="flash", plane=("ground", 0.4), life=Life(0.07, 0.033, 0.0, 0.1), n=6, arc=(-180, 180), length=70, width=20, even=0.6),
            Layer("dust",        role="smoke", z="back", life=Life(0.07, 0.1, 0.05, 0.5), tone="light", reach=150, height=30)]),
}
