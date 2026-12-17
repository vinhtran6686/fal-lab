"""lib-fx / melee / polearm: spears and halberds seen from a high camera (fxkit; kinds `rf_beam`, `rf_hit`, `rf_dust`, `rf_sparks` (reference formula), `groundslash`, `lines`). a = the hand, b = the tip."""
from fxkit import Effect, Layer, Life

TAGS = ["melee", "polearm", "one-shot", "anchor:caster", "target:b"]
_lance = Effect("lance", title="Đâm thương", space="span", weight="heavy", pal="steel", reach=240, extent=230, glow=None,
    tags=["topdown", "heavy", "thrust", "ref-2026-12-17", "refstyle"],
    desc="redrawn with the reference formula (rail gun sheet): the thrust is a white streak, thin at the hand and ending in a spear point, with a thin "
         "blue rim, a pale halo and two straight blade strands; the tip bursts into a white blob with long thin spikes, swirl arcs and grey rock chunks; "
         "a cartoon dust puff (grey back, cream front, curl hooks) is kicked at the feet; sparks fall at the tip",
    layers=[
        Layer("rf_dust",   id="dust", role="smoke", at="a", z="back", life=Life(0.0, 0.1, 0.05, 0.5), reach=46, height=26, groups=1, puffs=2),
        Layer("rf_beam",   id="lance", role="primary", life=Life(0.0, 0.066, 0.1, 0.25), width=9, strands=2, amp=8, style="blade", orb_r=0, sparks=4,
              rim="#3aa0ff", halo="#8ab8ff", orb="#8ab8ff"),
        Layer("rf_hit",    id="star", role="core", at="b", life=Life(0.04, 0.05, 0.05, 0.35), r=16, spikes=5, length=80, rocks=6, spread=45, rim="#3aa0ff", halo="#8ab8ff"),
        Layer("rf_sparks", id="sparks", role="particles", at="b", life=Life(0.066, 0.05, 0.12, 0.5), n=6, speed=150, core="#ffffff", rim="#3aa0ff", halo="#8ab8ff")])
EFFECTS = {
    "lance": _lance,
    "flame": _lance.variant("flame", title="Đâm thương lửa", pal="fire", tags=["heavy", "fire"],
        desc="the same thrust in fire colours: a thicker white streak with an orange rim and a pink halo, three strands, a wider burst of spikes at the tip",
        layers={"lance": {"width": 12, "strands": 3, "amp": 12, "rim": "#ff9a10", "halo": "#ff80d0"}, "star": {"spikes": 7, "length": 110, "r": 22, "rim": "#ff9a10", "halo": "#ff80d0"},
                "sparks": {"rim": "#ff9a10", "halo": "#ff9a10", "core": "#fff2b8"}}),
    "needle": _lance.variant("needle", title="Đâm kim", pal="frost", weight="medium", tags=["medium", "fast"],
        desc="a very thin fast stab: a hair-thin white streak with a cyan rim and one strand, a small spiky hit with no rocks",
        layers={"lance": {"width": 5, "strands": 1, "amp": 5, "rim": "#22d8f2", "halo": "#8ab8ff", "life": Life(0.0, 0.05, 0.05, 0.22)}, "dust": {"reach": 30, "height": 18},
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
