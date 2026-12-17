"""lib-fx / force / wave: a wall of force flying a -> b (fxkit; kind `arcwave`)."""
from fxkit import Effect, Layer, Life

TAGS = ["force", "wave", "one-shot", "anchor:caster", "target:b"]
_wave = Effect("crescent", title="Sóng liềm", space="travel", weight="medium", pal="sun", reach=300, extent=220, tags=["medium", "crescent"],
    desc="a crescent of force with two echoes sweeps to the target; speed lines in front of it, a ground puff at the cast and a burst where it ends",
    layers=[
        Layer("dust",    role="smoke", at="a", z="back", life=Life(-0.3, 0.1, 0.05, 0.5), tone="light", reach=90, height=40),
        Layer("arcwave", role="primary",        life=Life(-0.3, 0.3, 0.0, 0.25)),
        Layer("streaks", role="accent", at="a", life=Life(-0.3, 0.05, 0.05, 0.2), n=4, arc=(-30, 30), length=120, r0=30),
        Layer("star",    role="core", at="b",   life=Life(0.0, 0.05, 0.0, 0.28), n=5, length=80, width=30),
        Layer("scraps",  role="particles", at="b", life=Life(0.033, 0.033, 0.0, 0.6), n=8, arc=(-80, 80), speed=(160, 380)),
    ])
EFFECTS = {
    "crescent": _wave,
    "great": _wave.variant("great", title="Sóng liềm lớn", pal="frost", weight="heavy", tags=["heavy"],
        desc="a bigger, thicker crescent with three echoes",
        layers={"arcwave": {"radius": 110, "thick": 44, "span": 75, "echoes": 3}}),
    "razor": _wave.variant("razor", title="Sóng lưỡi mỏng", pal="wind", weight="light", tags=["light", "thin"],
        desc="a thin fast blade of air, one echo",
        layers={"arcwave": {"radius": 60, "thick": 12, "span": 55, "echoes": 1}}),
}
