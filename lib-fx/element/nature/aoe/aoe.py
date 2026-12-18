"""lib-fx / element / nature / aoe: roots and thorns from the ground, leaves in the air (fxkit)."""
from fxkit import Effect, Layer, Life

TAGS = ["element", "nature", "aoe", "one-shot", "anchor:ground"]
_thorns = Effect("thorns", title="Gai dây leo", space="ground", weight="medium", pal="nature", extent=300, tags=["medium", "vertical"],
    desc="long green thorns whip out of the ground, leaning every way, a veil of leaves behind them; torn leaf scraps spin up and "
         "slow motes of pollen rise last",
    layers=[
        Layer("ring",     role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.22), r=(20, 100), width=10, squash=0.3),
        Layer("crystals", role="primary",             life=Life(0.0, 0.1, 0.1, 0.5), n=6, height=190, width=120, fan=110, linger=3.2),
        Layer("scraps",   role="particles",           life=Life(0.066, 0.033, 0.0, 0.6), n=12, arc=(30, 150), speed=(140, 320), gravity=-60, size=20),
        Layer("embers",   role="particles",           life=Life(0.2, 0.05, 0.3, 0.45), n=9, area=(100, 24)),
    ])
EFFECTS = {
    "thorns": _thorns,
    "bloom": _thorns.variant("bloom", title="Hoa nở", weight="light", pal="holy", tags=["light", "heal"],
        desc="a ring of soft golden petals blooms low around the point and pollen rises: a gentle area effect",
        layers={"crystals": {"n": 7, "height": 90, "width": 170, "fan": 150, "veil": False}, "ring": {"r": (20, 130)}}),
}
