"""lib-fx / magic / blood / aoe: blood spikes (fxkit)."""
from fxkit import Effect, Layer, Life

TAGS = ["magic", "blood", "aoe", "one-shot", "anchor:ground"]
_spikes = Effect("spikes", title="Gai máu", space="ground", weight="medium", pal="blood", extent=300, tags=["medium", "vertical"],
    desc="dark red spikes stab out of a flat pool ring, a veil of blood wings behind them, heavy drops thrown up and falling back",
    layers=[
        Layer("ring",     role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.2), r=(26, 120), width=15, squash=0.3),
        Layer("crystals", role="primary",             life=Life(0.0, 0.08, 0.1, 0.45), n=5, height=180, width=110, fan=80, linger=3.2),
        Layer("scraps",   role="particles",           life=Life(0.033, 0.033, 0.0, 0.6), n=14, arc=(35, 145), speed=(220, 460), gravity=900, floor=True, r0=30),
    ])
EFFECTS = {
    "spikes": _spikes,
    "drain": _spikes.variant("drain", title="Hút máu", weight="light", pal="spirit", tags=["light", "drain"],
        desc="a pale pool ring and a few low thorns; motes rise from the target towards the caster's side",
        layers={"crystals": {"n": 3, "height": 100, "width": 70, "veil": False}, "scraps": False}),
}
EFFECTS["drain"].layers.append(Layer("embers", role="particles", life=Life(0.1, 0.05, 0.3, 0.45), n=9, area=(60, 20), rise=(50, 110)))
