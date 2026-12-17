"""lib-fx / element / poison / aoe: toxic clouds and acid (fxkit)."""
from fxkit import Effect, Layer, Life

TAGS = ["element", "poison", "aoe", "one-shot", "anchor:ground"]
_cloud = Effect("cloud", title="Mây độc", space="ground", weight="medium", pal="poison", extent=300, tags=["medium", "cloud"],
    desc="a heavy toxic cloud swells over the ground in horned lobes and sits for a moment while bubbles rise out of it; "
         "it tears into pieces and is eaten, bubbles outlast it",
    layers=[
        Layer("ring",   role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.22), r=(20, 120), width=11, squash=0.3),
        Layer("star",   role="core", plane=("ground", 0.4), life=Life(0.0, 0.05, 0.0, 0.2), n=7, arc=(-180, 180), length=85, width=26, even=0.6),
        Layer("smoke",  role="smoke", z="back", life=Life(0.0, 0.18, 0.25, 0.7), height=150, width=210, n=5, dark=True, linger=2.4),
        Layer("smoke",  id="top", role="smoke", life=Life(0.066, 0.18, 0.2, 0.6), height=110, width=150, n=4, dark=False, linger=2.6),
        Layer("embers", role="particles",       life=Life(0.15, 0.05, 0.35, 0.45), n=10, area=(90, 30), rise=(28, 60), size=10),
    ])
EFFECTS = {
    "cloud": _cloud,
    "acid": Effect("acid", title="Tóe axit", space="ground", weight="light", pal="poison", extent=260, tags=["light", "splash"],
        desc="acid splashes up in a short crown of tongues, drops fall back and a flat ring eats outward",
        layers=[
            Layer("ring",   role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.25), r=(20, 100), width=12, squash=0.3),
            Layer("flames", role="primary",             life=Life(0.0, 0.08, 0.05, 0.45), n=5, height=100, width=150, fan=120, linger=3.0),
            Layer("scraps", role="particles",           life=Life(0.033, 0.033, 0.0, 0.5), n=12, arc=(30, 150), speed=(200, 420), gravity=800, floor=True, r0=28),
            Layer("smoke",  role="smoke", z="back", life=Life(0.066, 0.1, 0.1, 0.6), height=70, width=110, n=3, dark=True)]),
}
