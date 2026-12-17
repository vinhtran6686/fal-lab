"""lib-fx / ranged / bow: arrows (fxkit). a = the bow, b = the target; flight 0.3 s."""
from fxkit import Effect, Layer, Life

TAGS = ["ranged", "arrow", "one-shot", "anchor:caster", "target:b"]
_arrow = Effect("arrow", title="Mũi tên", space="travel", weight="light", pal="wind", reach=260, extent=200, tags=["light", "physical"],
    desc="a hair-thin flash at the bowstring, a very slim fast head with a short thin trail, and a small pointed hit with a few scraps",
    layers=[
        Layer("star",   id="muzzle", role="accent", at="a", life=Life(-0.3, 0.033, 0.0, 0.1), n=3, length=30, width=10, arc=(-35, 35), minor=1),
        Layer("bolt",   role="primary",             life=Life(-0.3, 0.3, 0.0, 0.1), r=7, tail=110, width=0.55),
        Layer("star",   role="core", at="b",        life=Life(0.0, 0.05, 0.0, 0.2), n=4, length=50, width=18),
        Layer("scraps", role="particles", at="b",   life=Life(0.033, 0.033, 0.0, 0.35), n=5, arc=(-70, 70), speed=(140, 300), size=12),
    ])
EFFECTS = {
    "arrow": _arrow,
    "fire_arrow": _arrow.variant("fire_arrow", title="Tên lửa", pal="fire", weight="medium", tags=["medium", "fire"],
        desc="the same arrow burning: a fuller head and trail, flames flare at the target",
        layers={"bolt": {"r": 9, "tail": 140, "width": 0.8}}),
    "ice_arrow": _arrow.variant("ice_arrow", title="Tên băng", pal="ice", tags=["light", "ice"],
        desc="a cold arrow that bursts into a few crystals",
        layers={"bolt": {"r": 8, "tail": 120, "width": 0.7}}),
}
EFFECTS["fire_arrow"].layers.append(Layer("flames", role="primary", at="b", life=Life(0.0, 0.1, 0.05, 0.4), n=3, height=80, width=60, fan=60))
EFFECTS["fire_arrow"].layers.append(Layer("embers", role="particles", at="b", life=Life(0.1, 0.05, 0.25, 0.4), n=6, area=(40, 20)))
EFFECTS["ice_arrow"].layers.append(Layer("embers", role="particles", at="b", life=Life(0.1, 0.05, 0.25, 0.4), n=6, area=(40, 20)))
EFFECTS["ice_arrow"].layers.append(Layer("crystals", role="primary", at="b", life=Life(0.0, 0.1, 0.033, 0.3), n=3, height=70, width=50, fan=80, veil=False))
