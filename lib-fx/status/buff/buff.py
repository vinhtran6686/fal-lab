"""lib-fx / status / buff: good signs on a character (fxkit; kinds `hexdome`, `chevrons`)."""
from fxkit import Effect, Layer, Life

TAGS = ["status", "buff", "anchor:target"]
_barrier = Effect("barrier", title="Khiên lục giác", space="point", weight="heavy", pal="arcane", extent=220, tags=["heavy", "shield"],
    desc="a dome of hexagon cells assembles around the character from the middle outward, a lighting wave rings through it, "
         "a ring at the feet; the cells then die one by one",
    layers=[
        Layer("ring",    role="secondary", z="back", life=Life(0.0, 0.12, 0.2, 0.25), r=(20, 100), width=10, squash=0.3),
        Layer("hexdome", role="primary",       life=Life(0.0, 0.15, 0.55, 0.45)),
        Layer("star",    role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=6, arc=(-180, 180), length=70, width=22),
        Layer("embers",  role="particles",     life=Life(0.15, 0.05, 0.6, 0.6), n=8, area=(80, 40), rise=(20, 50)),
    ])
EFFECTS = {
    "barrier": _barrier,
    "boost": Effect("boost", title="Tăng sức", space="point", weight="medium", pal="fire", extent=200, tags=["medium", "power"],
        desc="stacked arrow-heads climb off the character one after another with a ring at the feet",
        layers=[Layer("ring", role="secondary", z="back", life=Life(0.0, 0.1, 0.0, 0.2), r=(18, 70), width=9, squash=0.3),
                Layer("chevrons", role="primary", life=Life(0.0, 0.3, 0.1, 0.35)),
                Layer("star", role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=6, arc=(-180, 180), length=60, width=20),
                Layer("embers", role="particles", life=Life(0.1, 0.05, 0.3, 0.5), n=7, area=(40, 30), rise=(40, 90))]),
    "heal": Effect("heal", title="Hồi máu", space="point", weight="medium", pal="nature", extent=200, tags=["medium", "heal"],
        desc="slow soft arrows climb and green motes drift up around the character",
        layers=[Layer("ring", role="secondary", z="back", life=Life(0.0, 0.12, 0.1, 0.25), r=(18, 80), width=9, squash=0.3),
                Layer("chevrons", role="primary", life=Life(0.0, 0.4, 0.2, 0.4), n=2, width=50, rise=110),
                Layer("star", role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=6, arc=(-180, 180), length=60, width=20),
                Layer("embers", role="particles", life=Life(0.1, 0.05, 0.4, 0.5), n=11, area=(50, 40), rise=(20, 60))]),
}
