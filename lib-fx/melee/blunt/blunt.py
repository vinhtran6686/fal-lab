"""lib-fx / melee / blunt: heavy blows on the ground (fxkit; kind `fracture` lying flat)."""
from fxkit import Effect, Layer, Life

TAGS = ["melee", "blunt", "one-shot", "anchor:ground"]
_smash = Effect("smash", title="Nện nứt đất", space="ground", weight="heavy", pal="earth", extent=260, tags=["heavy", "crack"],
    desc="cracks tear across the ground from the point of impact on a flat plane, a dust cloud rolls out low, chunks fly and land",
    layers=[
        Layer("ring",     role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.2), r=(24, 150), width=14, squash=0.3),
        Layer("fracture", role="primary", plane=("ground", 0.38), z="back", life=Life(0.0, 0.08, 0.25, 0.5), reach=190, arms=10, width=7, shards=0, chords=2),
        Layer("star",     role="core", plane=("ground", 0.4), life=Life(0.0, 0.05, 0.033, 0.25), n=7, arc=(-180, 180), length=100, width=30, even=0.6),
        Layer("scraps",   role="particles", life=Life(0.033, 0.033, 0.0, 0.7), n=11, arc=(30, 150), speed=(220, 480), gravity=900, floor=True, r0=30),
        Layer("dust",     role="smoke", z="back",   life=Life(0.033, 0.1, 0.1, 0.7), tone="dark", reach=180, height=60),
    ])
EFFECTS = {
    "smash": _smash,
    "hammer": _smash.variant("hammer", title="Búa nện nhẹ", weight="medium", pal="sun", tags=["medium"],
        desc="a smaller hammer blow: fewer cracks, less dust",
        layers={"fracture": {"arms": 6, "reach": 120}, "dust": {"reach": 110, "height": 40}, "scraps": {"n": 6}}),
}
