"""lib-fx / element / ice / aoe: frost on the ground (fxkit)."""
from fxkit import Effect, Layer, Life

TAGS = ["element", "ice", "aoe", "one-shot", "anchor:ground"]
_glacier = Effect("glacier", title="Băng trồi", space="ground", weight="heavy", pal="ice", extent=380, tags=["heavy", "vertical"],
    desc="tall ice crystals thrust out of the ground in front of a see-through veil of wings, a frost ring spreads flat on the floor "
         "and splinters fly; the veil is eaten into slivers, the crystals thin away",
    layers=[
        Layer("ring",     role="secondary", z="back", life=Life(0.0, 0.12, 0.05, 0.3), r=(30, 150), width=14, squash=0.3),
        Layer("crystals", role="primary",             life=Life(0.0, 0.1, 0.1, 0.5), n=5, height=220, width=130, fan=70, linger=3.4),
        Layer("scraps",   role="particles",           life=Life(0.066, 0.033, 0.0, 0.6), n=10, arc=(30, 150), speed=(200, 420), gravity=200),
        Layer("star",     role="core", plane=("ground", 0.4), life=Life(0.0, 0.05, 0.0, 0.2), n=7, arc=(-180, 180), length=90, width=26, even=0.6),
        Layer("embers",   role="particles", id="mist", life=Life(0.2, 0.05, 0.3, 0.45), n=7, area=(90, 20), rise=(14, 34)),
    ])
EFFECTS = {
    "glacier": _glacier,
    "nova": _glacier.variant("nova", title="Băng nổ vòng", weight="medium", pal="frost", tags=["medium", "ring"],
        desc="a frost nova: a wide flat double ring and a crown of short crystals all around, splinters in every direction",
        layers={"crystals": {"n": 7, "height": 110, "width": 220, "fan": 160, "veil": False},
                "ring": {"r": (20, 190), "width": 18}, "scraps": {"arc": (-180, 180), "n": 12}}),
    "shard_rain": _glacier.variant("shard_rain", title="Mưa mảnh băng", weight="light", tags=["light", "small"],
        desc="a small cluster of low shards and a thin ring: a minor frost patch",
        layers={"crystals": {"n": 4, "height": 90, "width": 80, "fan": 90, "veil": False}, "ring": {"r": (16, 80), "width": 9}}),
}
