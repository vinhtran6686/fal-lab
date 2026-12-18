"""lib-fx / status / debuff: bad signs on a character (fxkit; kinds `orbiters`, `chevrons`)."""
from fxkit import Effect, Layer, Life

TAGS = ["status", "debuff", "anchor:target"]
_stun = Effect("stun", title="Choáng", space="point", weight="medium", pal="sun", extent=160, tags=["medium", "stun"],
    desc="four stars circle above the head on a tilted ellipse, near ones big and bright, far ones small and dark; a small flash at the start",
    layers=[
        Layer("star",     role="flash", at=("a", 0, 70), life=Life(0.0, 0.033, 0.0, 0.1), n=5, length=40, width=16, minor=1),
        Layer("orbiters", role="primary", at=("a", 0, 70), life=Life(0.0, 0.12, 0.6, 0.25)),
        Layer("embers",   role="particles", at=("a", 0, 70), life=Life(0.1, 0.05, 0.5, 0.4), n=5, area=(36, 10), rise=(10, 24)),
    ])
EFFECTS = {
    "stun": _stun,
    "curse": Effect("curse", title="Nguyền rủa", space="point", weight="medium", pal="shadow", extent=200, tags=["medium", "curse"],
        desc="dark arrow-heads sink down onto the character and violet motes sink with them",
        layers=[Layer("ring", role="secondary", z="back", life=Life(0.0, 0.12, 0.0, 0.2), r=(16, 70), width=9, squash=0.3),
                Layer("chevrons", role="primary", at=("a", 0, 110), life=Life(0.0, 0.3, 0.1, 0.35), down=True, rise=110),
                Layer("star", role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=6, arc=(-180, 180), length=60, width=20),
                Layer("embers", role="particles", life=Life(0.1, 0.05, 0.3, 0.5), n=7, area=(40, 30), rise=(-40, -90))]),
    "dazed": _stun.variant("dazed", title="Quay cuồng", pal="poison", weight="light", tags=["light"],
        desc="two slow green wisps circling the head",
        layers={"orbiters": {"n": 2, "speed": 3.5, "size": 9, "rx": 40}, "embers": {"n": 3}}),
}

# ---- more debuffs, each with its own silhouette and a seal / pool on the floor
EFFECTS["slow"] = Effect("slow", title="Làm chậm", space="point", weight="medium", pal="ice", extent=200, tags=["topdown", "medium", "slow"],
    desc="a cold seal turns slowly on the floor, heavy arrow-heads sink onto the character and frost motes hang in the air",
    layers=[
        Layer("runecircle", role="secondary", z="back", plane=("ground", 0.4), life=Life(0.0, 0.2, 0.5, 0.3), r=52, points=6, skip=2, spin=-0.3, ticks=18),
        Layer("chevrons", role="primary", at=("a", 0, 100), life=Life(0.0, 0.4, 0.2, 0.4), down=True, rise=100, n=2, width=50),
        Layer("star",   role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=6, arc=(-180, 180), length=50, width=18),
        Layer("embers", role="particles", life=Life(0.1, 0.05, 0.5, 0.5), n=7, area=(40, 40), rise=(6, 16))])
EFFECTS["freeze"] = Effect("freeze", title="Đóng băng", space="ground", weight="heavy", pal="ice", extent=240, tags=["topdown", "heavy", "ice"],
    desc="ice crystals thrust up round the feet and over the body, a frost ring spreads flat on the floor, splinters fly",
    layers=[
        Layer("ring",     role="secondary", z="back", life=Life(0.0, 0.1, 0.05, 0.3), r=(18, 80), width=10, squash=0.4),
        Layer("crystals", role="primary", life=Life(0.0, 0.1, 0.4, 0.5), n=6, height=100, width=110, fan=140, veil=False, linger=3.0),
        Layer("star",     role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=6, arc=(-180, 180), length=60, width=20),
        Layer("scraps",   role="particles", life=Life(0.05, 0.033, 0.0, 0.7), n=9, arc=(-180, 180), speed=(120, 280), gravity=200),
        Layer("embers",   id="frost", role="smoke", life=Life(0.2, 0.1, 0.5, 0.8), n=8, area=(50, 40), rise=(4, 14))])
EFFECTS["burn"] = Effect("burn", title="Bỏng cháy", space="ground", weight="medium", pal="fire", extent=200, tags=["topdown", "medium", "fire"],
    desc="small tongues of flame lick up round the feet and embers rise, a scorched seal on the floor",
    layers=[
        Layer("runecircle", role="secondary", z="back", plane=("ground", 0.4), life=Life(0.0, 0.15, 0.3, 0.3), r=40, points=5, skip=2, ticks=10),
        Layer("flames", role="primary", life=Life(0.0, 0.12, 0.4, 0.5), n=4, height=70, width=60, fan=90, linger=2.8),
        Layer("star",   role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=5, arc=(-180, 180), length=44, width=16),
        Layer("embers", role="particles", life=Life(0.1, 0.05, 0.5, 0.6), n=9, area=(30, 20), rise=(40, 90))])
EFFECTS["poison"] = Effect("poison", title="Nhiễm độc", space="ground", weight="medium", pal="poison", extent=200, tags=["topdown", "medium", "poison"],
    desc="a green bubbling pool spreads under the feet and bubbles rise from the character",
    layers=[
        Layer("pool",   role="ground", z="back", plane=("ground", 0.4), life=Life(0.0, 0.2, 0.5, 0.5), r=52),
        Layer("star",   role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=5, arc=(-180, 180), length=44, width=16),
        Layer("embers", role="particles", life=Life(0.1, 0.05, 0.5, 0.6), n=10, area=(30, 40), rise=(30, 70), size=11),
        Layer("ring",   role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.2), r=(12, 56), width=8, squash=0.4)])
EFFECTS["bleed"] = Effect("bleed", title="Chảy máu", space="ground", weight="medium", pal="blood", extent=200, tags=["topdown", "medium", "blood"],
    desc="drops fall from the character into a small spreading pool",
    layers=[
        Layer("pool",   role="ground", z="back", plane=("ground", 0.4), life=Life(0.0, 0.25, 0.5, 0.5), r=40),
        Layer("scraps", role="particles", at=("a", 0, 80), life=Life(0.0, 0.05, 0.3, 0.6), n=10, arc=(-120, -60), speed=(10, 60), gravity=900, size=11),
        Layer("star",   role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=4, arc=(-180, 180), length=36, width=14),
        Layer("ring",   role="secondary", z="back", life=Life(0.15, 0.1, 0.0, 0.2), r=(10, 44), width=7, squash=0.4)])
