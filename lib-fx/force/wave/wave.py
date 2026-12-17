"""lib-fx / force / wave: walls of force that run over the floor (fxkit; kinds `arcwave`, `lines`). The crescent lies on the floor plane (k about 0.5),
dust is thrown up along its front edge, streak lines and a crack trail follow it."""
from fxkit import Effect, Layer, Life

TAGS = ["force", "wave", "one-shot", "anchor:caster", "target:b", "topdown"]
G = ("ground", 0.5)
_wave = Effect("crescent", title="Sóng liềm mặt đất", space="travel", weight="heavy", pal="sun", reach=320, extent=230, tags=["topdown", "heavy", "ground"],
    desc="a crescent of force with two echoes runs over the floor, streak lines trail behind it, dust is thrown up along the way, a flat ring and a burst where it ends",
    layers=[
        Layer("lines",   role="accent", plane=G, at="a", life=Life(-0.3, 0.25, 0.05, 0.3), n=6, length=170, width=4, spread=90, dir=0),
        Layer("dust",    role="smoke", at="a", z="back", life=Life(-0.3, 0.1, 0.05, 0.5), tone="light", reach=100, height=34),
        Layer("arcwave", role="primary", plane=G, life=Life(-0.3, 0.3, 0.0, 0.25), radius=80, thick=30),
        Layer("ring",    role="secondary", at="b", z="back", life=Life(0.0, 0.08, 0.0, 0.2), r=(14, 90), width=10, squash=0.4),
        Layer("star",    role="core", at="b", plane=("ground", 0.4), life=Life(0.0, 0.05, 0.0, 0.28), n=6, arc=(-180, 180), length=80, width=26, even=0.6),
        Layer("scraps",  role="particles", at="b", life=Life(0.033, 0.033, 0.0, 0.6), n=9, arc=(-100, 100), speed=(160, 380), gravity=300, floor=True, r0=20)])
EFFECTS = {
    "crescent": _wave,
    "great": _wave.variant("great", title="Sóng liềm lớn", pal="frost", tags=["heavy"],
        desc="a bigger, thicker crescent with three echoes",
        layers={"arcwave": {"radius": 120, "thick": 48, "span": 75, "echoes": 3}}),
    "razor": _wave.variant("razor", title="Sóng lưỡi mỏng", pal="wind", weight="medium", tags=["medium", "thin"],
        desc="a thin fast blade of air along the floor, one echo",
        layers={"arcwave": {"radius": 60, "thick": 12, "span": 55, "echoes": 1}, "lines": {"n": 3}}),
    "quake": _wave.variant("quake", title="Sóng chấn", pal="earth", tags=["heavy", "quake"],
        desc="a ground wave that breaks the floor as it runs: a crack trail behind a wide low crescent and heavy dust",
        layers={"arcwave": {"radius": 110, "thick": 26, "span": 80, "echoes": 1}, "lines": {"n": 5, "width": 8, "spread": 60}, "dust": {"reach": 150, "height": 50}}),
}
