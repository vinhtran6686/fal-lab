"""lib-fx / element / lightning / aoe: bolts that strike the ground at a point (fxkit; kind `lightning`)."""
from fxkit import Effect, Layer, Life

TAGS = ["element", "lightning", "aoe", "one-shot", "anchor:ground"]
_strike = Effect("strike", title="Sét đánh", space="ground", weight="heavy", pal="lightning", extent=330, tags=["heavy", "vertical"],
    desc="one forked bolt snaps down from the sky and flickers, a white flash and a flat shock ring flare at the ground where it lands, "
         "curved sparks fly off and the bolt thins away from the top",
    layers=[
        Layer("ring",      role="secondary", z="back", life=Life(0.033, 0.1, 0.0, 0.22), r=(20, 110), width=11, squash=0.3),
        Layer("lightning", role="primary",             life=Life(0.0, 0.066, 0.1, 0.4)),
        Layer("star",      role="core", plane=("ground", 0.4), life=Life(0.0, 0.05, 0.033, 0.25), n=7, arc=(-180, 180), length=95, width=30, even=0.6),
        Layer("scraps",    role="particles",           life=Life(0.033, 0.033, 0.0, 0.8), n=9, arc=(20, 160), speed=(200, 420), gravity=500, floor=True, r0=20),
    ])
EFFECTS = {
    "strike": _strike,
    "storm": _strike.variant("storm", title="Bão sét", pal="arcane", weight="heavy", tags=["heavy", "multi"],
        desc="three thinner bolts hit around the point a beat apart, each with its own flash: the area is struck, not a single spot",
        layers={"lightning": {"height": 290, "width": 11, "forks": 2}}),
}
EFFECTS["storm"].layers.insert(2, Layer("lightning", id="bolt2", role="primary", at=("a", -70, 8), life=Life(0.066, 0.066, 0.066, 0.36), height=250, width=10, forks=2, drift=60))
EFFECTS["storm"].layers.insert(3, Layer("lightning", id="bolt3", role="primary", at=("a", 76, -6), life=Life(0.133, 0.066, 0.05, 0.33), height=270, width=10, forks=1, drift=-60))
