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

# ---- more buffs (ground seals, glossy sphere, rising speed lines)
_seal = lambda pal, r=60, **kw: Layer("runecircle", role="secondary", z="back", plane=("ground", 0.4), life=Life(0.0, 0.2, 0.4, 0.3), r=r, **kw)
EFFECTS["bubble"] = Effect("bubble", title="Cầu bảo hộ", space="point", weight="heavy", pal="water", extent=200, tags=["topdown", "heavy", "shield"],
    desc="a glossy sphere with a rim, a faint body, a highlight arc and a glint wobbles around the character and pops from the rim; a small ring on the floor under it",
    layers=[
        Layer("ring",   role="secondary", z="back", life=Life(0.0, 0.12, 0.2, 0.25), r=(16, 64), width=8, squash=0.3),
        Layer("bubble", role="primary", at=("a", 0, 48), life=Life(0.0, 0.15, 0.6, 0.35)),
        Layer("star",   role="flash", at=("a", 0, 48), life=Life(0.0, 0.033, 0.0, 0.1), n=5, length=40, width=16, minor=1),
        Layer("embers", role="particles", life=Life(0.15, 0.05, 0.6, 0.6), n=6, area=(40, 30), rise=(20, 50))])
EFFECTS["haste"] = Effect("haste", title="Tăng tốc", space="point", weight="medium", pal="wind", extent=200, tags=["topdown", "medium", "speed"],
    desc="thin speed lines rise round the character in a loose cage and a spinning seal lies on the floor",
    layers=[
        Layer("runecircle", role="secondary", z="back", plane=("ground", 0.4), life=Life(0.0, 0.15, 0.3, 0.25), r=44, points=5, skip=2, ticks=12, spin=2.0),
        Layer("lines",  role="primary", at=("a", 0, 0), life=Life(0.0, 0.2, 0.2, 0.3), n=8, length=120, width=3, spread=84, dir=90),
        Layer("star",   role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=6, arc=(-180, 180), length=50, width=18),
        Layer("embers", role="particles", life=Life(0.1, 0.05, 0.4, 0.5), n=6, area=(40, 30), rise=(50, 110))])
EFFECTS["rage"] = Effect("rage", title="Cuồng nộ", space="point", weight="heavy", pal="blood", extent=220, tags=["topdown", "heavy", "aura"],
    desc="red tongues of flame lick up around the feet, arrow-heads climb, a seal burns on the floor",
    layers=[
        Layer("runecircle", role="secondary", z="back", plane=("ground", 0.4), life=Life(0.0, 0.15, 0.4, 0.3), r=56, points=5, skip=2, spin=-0.6),
        Layer("flames", role="primary", life=Life(0.0, 0.15, 0.3, 0.5), n=5, height=90, width=90, fan=100, linger=2.8),
        Layer("chevrons", role="core", life=Life(0.1, 0.3, 0.1, 0.3), n=2, rise=110, width=44),
        Layer("embers", role="particles", life=Life(0.15, 0.05, 0.5, 0.6), n=9, area=(40, 20), rise=(40, 90))])
EFFECTS["bless"] = Effect("bless", title="Ban phước", space="point", weight="heavy", pal="holy", extent=240, tags=["topdown", "heavy", "holy"],
    desc="a large golden seal turns on the floor, a soft column of light stands over the character and motes rise along it",
    layers=[
        Layer("runecircle", role="secondary", z="back", plane=("ground", 0.4), life=Life(0.0, 0.2, 0.5, 0.35), r=84, points=8, skip=3),
        Layer("flames", role="primary", life=Life(0.0, 0.15, 0.4, 0.5), n=3, height=150, width=40, fan=20, linger=2.6),
        Layer("star",   role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=7, arc=(-180, 180), length=70, width=22),
        Layer("embers", role="particles", life=Life(0.1, 0.05, 0.6, 0.6), n=11, area=(40, 40), rise=(30, 80))])
