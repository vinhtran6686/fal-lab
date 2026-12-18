"""lib-fx / explosion / debris: pieces thrown out of a blast (fxkit)."""
from fxkit import Effect, Layer, Life

TAGS = ["explosion", "debris", "one-shot", "anchor:ground"]
_rubble = Effect("rubble", title="Đá văng", space="ground", weight="medium", pal="earth", extent=300, tags=["medium", "stone"],
    desc="big curved chunks thrown up and out, small ones after, all fall back and land; a puff of dust at the foot",
    layers=[
        Layer("ring",   role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.2), r=(18, 90), width=10, squash=0.3),
        Layer("star",   role="core", plane=("ground", 0.4), life=Life(0.0, 0.05, 0.0, 0.2), n=6, arc=(-180, 180), length=80, width=22, even=0.6),
        Layer("dust",   role="smoke", z="back", life=Life(0.0, 0.1, 0.1, 0.6), tone="dark", reach=130, height=50),
        Layer("scraps", id="big", role="particles", life=Life(0.0, 0.033, 0.0, 0.7), n=7, arc=(40, 140), speed=(260, 520), gravity=1000, size=30, floor=True, r0=24),
        Layer("scraps", id="small", role="particles", life=Life(0.033, 0.033, 0.0, 0.6), n=14, arc=(20, 160), speed=(200, 480), gravity=900, size=15, floor=True, r0=30),
    ])
EFFECTS = {
    "rubble": _rubble,
    "shrapnel": _rubble.variant("shrapnel", title="Mảnh kim loại", pal="steel", weight="light", tags=["light", "metal"],
        desc="fast thin metal slivers thrown in every direction with little fall",
        layers={"dust": False, "ring": False, "big": {"arc": (-180, 180), "gravity": 300, "n": 5, "floor": False}, "small": {"arc": (-180, 180), "gravity": 250, "n": 16, "floor": False}}),
}
