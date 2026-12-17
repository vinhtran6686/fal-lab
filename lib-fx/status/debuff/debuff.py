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
