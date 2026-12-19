"""lib-fx / element / earth / aoe: stone breaks out of the ground (fxkit; hard-edged crystal kind in an earth palette = rock spikes)."""
from fxkit import Effect, Layer, Life

TAGS = ["element", "earth", "aoe", "one-shot", "anchor:ground"]
_spikes = Effect("spikes", title="Gai đá", space="ground", weight="medium", pal="earth", extent=300, tags=["medium", "vertical"],
    desc="hard stone spikes break out of the ground at once, one tall hero and several short, with a lit facet each; dust rolls out flat "
         "on both sides and chunks fly and land",
    layers=[
        Layer("ring",     role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.22), r=(20, 110), width=11, squash=0.3),
        Layer("dust",     role="smoke", z="back",  life=Life(0.033, 0.1, 0.1, 0.55), tone="dark", reach=150, height=60),
        Layer("crystals", role="primary",          life=Life(0.0, 0.066, 0.1, 0.45), n=5, height=170, width=110, fan=80, veil=False, linger=3.2),
        Layer("scraps",   role="particles",        life=Life(0.033, 0.033, 0.0, 0.55), n=10, arc=(35, 145), speed=(200, 420), gravity=700, floor=True, r0=34),
        Layer("dust",     id="dust_front", role="smoke", life=Life(0.066, 0.1, 0.1, 0.55), tone="light", reach=130, height=50),
    ])
EFFECTS = {
    "spikes": _spikes,
    "wall": _spikes.variant("wall", title="Tường đá", weight="heavy", tags=["heavy", "wide"],
        desc="a long low wall of stone: many spikes of one height fanned wide along the ground",
        layers={"crystals": {"n": 8, "height": 120, "width": 240, "fan": 150}, "dust": {"reach": 230}, "dust_front": {"reach": 200}, "ring": {"r": (30, 200)}}),
    "tremor": _spikes.variant("tremor", title="Đá trồi", weight="light", pal="sun", tags=["light"],
        desc="two small stones push up with a puff of dust: a light ground hit",
        layers={"crystals": {"n": 3, "height": 80, "width": 60, "fan": 50}, "dust": {"reach": 90, "height": 40}, "dust_front": False, "scraps": {"n": 5}, "ring": {"r": (14, 60), "width": 8}}),
}
