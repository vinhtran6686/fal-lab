"""lib-fx / element / wind / aoe: gusts and whirls (fxkit)."""
from fxkit import Effect, Layer, Life

TAGS = ["element", "wind", "aoe", "one-shot", "anchor:ground"]
_gust = Effect("gust", title="Cuồng phong", space="ground", weight="medium", pal="wind", extent=300, tags=["medium", "ring"],
    desc="speed lines burst out in every direction over a wide flat double ring, dust is blown flat along the ground and light scraps "
         "are swept away",
    layers=[
        Layer("ring",    role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.28), r=(20, 170), width=12, squash=0.3, gaps=5),
        Layer("ring",    id="ring2", role="secondary", z="back", life=Life(0.066, 0.1, 0.0, 0.3), r=(14, 110), width=9, squash=0.3, gaps=4),
        Layer("star",    role="core", plane=("ground", 0.4), life=Life(0.0, 0.05, 0.0, 0.2), n=8, arc=(-180, 180), length=90, width=22, even=0.7),
        Layer("streaks", role="accent",             life=Life(0.0, 0.05, 0.05, 0.2), n=9, arc=(-180, 180), length=170, r0=40, speed=520),
        Layer("dust",    role="smoke", z="back",    life=Life(0.033, 0.1, 0.1, 0.5), tone="light", reach=210, height=40),
        Layer("scraps",  role="particles",          life=Life(0.033, 0.033, 0.0, 0.55), n=10, arc=(-180, 180), speed=(220, 480), gravity=-30, size=15),
    ])
EFFECTS = {
    "gust": _gust,
    "push": _gust.variant("push", title="Đẩy lùi", weight="light", tags=["light", "directional"],
        desc="a blow of air to one side: speed lines and scraps in a narrow fan, one ring",
        layers={"ring2": False, "streaks": {"arc": (-45, 45), "n": 6}, "scraps": {"arc": (-50, 50)}}),
}
