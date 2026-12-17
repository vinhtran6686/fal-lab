"""lib-fx / melee / polearm: spears and halberds seen from a high camera (fxkit; kinds `lance`, `groundslash`, `lines`). a = the hand, b = the tip."""
from fxkit import Effect, Layer, Life

TAGS = ["melee", "polearm", "one-shot", "anchor:caster", "target:b"]
_lance = Effect("lance", title="Đâm thương", space="span", weight="heavy", pal="steel", reach=240, extent=230, tags=["topdown", "heavy", "thrust"],
    desc="a sharp spear streak shoots ahead with arrow-head pressure waves running along it, speed lines on the floor beside it, a flat ring and a burst at the tip, dust kicked at the feet",
    layers=[
        Layer("lines",  role="accent", plane=("ground", 0.45), life=Life(0.0, 0.08, 0.05, 0.3), n=5, length=200, width=4, spread=44, dir=0),
        Layer("lance",  role="primary", life=Life(0.0, 0.066, 0.12, 0.3)),
        Layer("star",   role="core", at="b", life=Life(0.05, 0.05, 0.0, 0.25), n=6, arc=(-70, 70), length=90, width=30),
        Layer("ring",   role="secondary", at="b", z="back", life=Life(0.05, 0.08, 0.0, 0.2), r=(12, 76), width=9, squash=0.4),
        Layer("dust",   role="smoke", at="a", z="back", life=Life(0.0, 0.1, 0.0, 0.5), tone="light", reach=90, height=28),
        Layer("scraps", role="particles", at="b", life=Life(0.05, 0.033, 0.0, 0.55), n=8, arc=(-80, 80), speed=(160, 380))])
EFFECTS = {
    "lance": _lance,
    "flame": _lance.variant("flame", title="Đâm thương lửa", pal="fire", tags=["heavy", "fire"],
        desc="the same thrust in fire colours with a wider tip burst",
        layers={"lance": {"width": 22, "wing": 38}, "star": {"n": 7, "length": 110}}),
    "needle": _lance.variant("needle", title="Đâm kim", pal="frost", weight="medium", tags=["medium", "fast"],
        desc="a very thin fast stab: one streak and two chevrons",
        layers={"lance": {"width": 9, "chevrons": 2, "life": Life(0.0, 0.05, 0.05, 0.25)}, "lines": {"n": 3}, "dust": False, "scraps": {"n": 4}}),
    "sweep": Effect("sweep", title="Quét giáo", space="ground", weight="heavy", pal="wind", extent=260, tags=["topdown", "heavy", "sweep"],
        desc="a long halberd sweep: a wide thin arc on the floor at the full reach of the pole with wind lines following it, a flat ring and dust",
        layers=[
            Layer("ring",        role="secondary", z="back", life=Life(0.0, 0.08, 0.0, 0.2), r=(20, 130), width=9, squash=0.4),
            Layer("groundslash", role="primary", plane=("ground", 0.45), life=Life(0.0, 0.14, 0.05, 0.3), r=135, a0=-80, sweep=160, thick=18, echoes=3),
            Layer("lines",       role="accent", plane=("ground", 0.45), life=Life(0.0, 0.12, 0.05, 0.3), n=8, length=110, width=3, spread=130, dir=0, lead=40),
            Layer("star",        role="flash", plane=("ground", 0.4), life=Life(0.07, 0.033, 0.0, 0.1), n=6, arc=(-180, 180), length=70, width=20, even=0.6),
            Layer("dust",        role="smoke", z="back", life=Life(0.07, 0.1, 0.05, 0.5), tone="light", reach=150, height=30)]),
}
