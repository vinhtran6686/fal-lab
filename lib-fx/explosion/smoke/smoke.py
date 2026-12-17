"""lib-fx / explosion / smoke: smoke and dust alone, to place after a blast or under any effect (fxkit)."""
from fxkit import Effect, Layer, Life

TAGS = ["explosion", "smoke", "one-shot", "anchor:ground"]
_plume = Effect("plume", title="Cột khói", space="ground", weight="medium", pal="fire", extent=280, tags=["medium", "vertical"],
    desc="a dark column of horned smoke boils up, a lighter cap swells on top and the whole thing tears into pieces",
    layers=[
        Layer("ring",  role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.22), r=(20, 100), width=11, squash=0.3),
        Layer("star",  role="core", plane=("ground", 0.4), life=Life(0.0, 0.05, 0.0, 0.2), n=7, arc=(-180, 180), length=80, width=24, even=0.6),
        Layer("scraps", role="particles", life=Life(0.033, 0.033, 0.0, 0.6), n=8, arc=(40, 140), speed=(180, 380), gravity=500, floor=True, r0=24),
        Layer("smoke", role="smoke", z="back", life=Life(0.0, 0.18, 0.3, 0.8), height=210, width=120, n=5, dark=True, linger=2.2),
        Layer("smoke", id="cap", role="smoke", life=Life(0.1, 0.18, 0.25, 0.7), height=120, width=140, n=4, dark=False, linger=2.4),
    ])
EFFECTS = {
    "plume": _plume,
    "dust_roll": Effect("dust_roll", title="Bụi cuộn", space="ground", weight="light", pal="earth", extent=260, tags=["light", "dust"],
        desc="a low wide roll of dust along the ground in two layers",
        layers=[Layer("ring", role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.2), r=(20, 160), width=10, squash=0.3),
                Layer("star", role="core", plane=("ground", 0.4), life=Life(0.0, 0.05, 0.0, 0.2), n=6, arc=(-180, 180), length=80, width=22, even=0.6),
                Layer("dust", role="smoke", z="back", life=Life(0.0, 0.1, 0.1, 0.6), tone="dark", reach=210, height=64),
                Layer("dust", id="front", role="smoke", life=Life(0.066, 0.1, 0.1, 0.55), tone="light", reach=180, height=50)]),
}
