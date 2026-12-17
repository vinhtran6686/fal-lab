"""lib-fx / melee / unarmed: blows with the body (fxkit). a = the contact point, b = the direction of the blow."""
from fxkit import Effect, Layer, Life

TAGS = ["melee", "unarmed", "one-shot", "anchor:contact"]
_punch = Effect("punch", title="Đấm thẳng", space="aim", weight="medium", pal="sun", extent=240, tags=["medium", "physical"],
    desc="a fist lands: a hard pointed flash that throws a few needles forward, three speed lines along the blow and a thin ring behind",
    layers=[
        Layer("ring",    role="secondary", z="back", life=Life(0.033, 0.08, 0.0, 0.2), r=(14, 80), width=9),
        Layer("star",    role="primary",             life=Life(0.0, 0.05, 0.033, 0.3), n=4, arc=(-70, 70), length=110, width=36, minor=3),
        Layer("streaks", role="accent",              life=Life(-0.033, 0.033, 0.033, 0.13), n=3, arc=(150, 210), length=150, r0=20),
        Layer("scraps",  role="particles",           life=Life(0.033, 0.033, 0.0, 0.4), n=6, arc=(-60, 60), speed=(180, 400), size=14),
    ])
EFFECTS = {
    "punch": _punch,
    "palm": _punch.variant("palm", title="Chưởng", pal="holy", weight="heavy", tags=["heavy", "force"],
        desc="an open-palm strike: a wide burst of long points and a big double ring, a faint trail of speed lines",
        layers={"star": {"n": 6, "arc": (-100, 100), "length": 150, "width": 50}, "ring": {"r": (20, 130), "width": 13}}),
    "kick": _punch.variant("kick", title="Đá quét", pal="wind", weight="medium", tags=["medium", "sweep"],
        desc="a kick that sweeps: long speed lines behind and a flat pointed flash",
        layers={"streaks": {"n": 5, "length": 220, "arc": (140, 220)}, "star": {"n": 3, "length": 80, "width": 30}}),
}
