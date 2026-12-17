"""lib-fx / element / water / aoe: water bursts out of the ground (fxkit; the flame kind in a water palette is a jet of water)."""
from fxkit import Effect, Layer, Life

TAGS = ["element", "water", "aoe", "one-shot", "anchor:ground"]
_geyser = Effect("geyser", title="Cột nước", space="ground", weight="medium", pal="water", extent=300, tags=["medium", "vertical"],
    desc="a jet of water shoots up out of the ground in a few curved tongues, a flat ring spreads on the floor and heavy droplets fall back; "
         "the jet is eaten from its edges and a pale mist rises last",
    layers=[
        Layer("ring",   role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.25), r=(26, 130), width=13, squash=0.3),
        Layer("flames", role="primary",             life=Life(0.0, 0.1, 0.066, 0.5), n=4, height=200, width=80, fan=40, linger=3.0),
        Layer("scraps", role="particles",           life=Life(0.033, 0.033, 0.0, 0.55), n=12, arc=(45, 135), speed=(220, 460), gravity=900, floor=True, r0=30),
        Layer("smoke",  role="smoke", z="back",     life=Life(0.066, 0.13, 0.1, 0.55), height=110, width=130, dark=False),
    ])
EFFECTS = {
    "geyser": _geyser,
    "splash": _geyser.variant("splash", title="Tóe nước", weight="light", tags=["light", "wide"],
        desc="a low wide splash: short tongues fanned flat, many droplets thrown outward, no mist",
        layers={"flames": {"n": 5, "height": 100, "width": 170, "fan": 130}, "smoke": {"height": 50, "width": 140, "n": 3}, "scraps": {"n": 16, "arc": (20, 160), "life": Life(0.033, 0.033, 0.0, 0.7)}}),
    "tide": _geyser.variant("tide", title="Sóng triều", weight="heavy", pal="frost", tags=["heavy", "wide"],
        desc="a wide cold wave rises: five broad tongues across the floor, a double ring, a thick mist behind",
        layers={"flames": {"n": 5, "height": 150, "width": 230, "fan": 150, "linger": 3.4}, "smoke": {"width": 230, "height": 130}}),
}
