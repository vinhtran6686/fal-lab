"""lib-fx / life / dash: a quick move along the floor, for a high camera (fxkit; kinds `lines`, `puffs`, `ring`). a = where the mover starts, b = where it stops.
Research notes: in a top-down view a dash reads from (1) a burst at the start, (2) long streaks lying on the ground along the path, (3) low flat dust kicked behind,
(4) a skid / stop ring where it ends. Everything lies on the floor plane (k about 0.45); nothing stands up except the stop burst."""
from fxkit import Effect, Layer, Life

TAGS = ["life", "dash", "one-shot", "anchor:feet", "topdown"]
G = ("ground", 0.45)
_dash = Effect("dash", title="Lướt gió", space="span", weight="heavy", pal="wind", reach=260, extent=240, tags=["topdown", "heavy", "ground"],
    desc="a ring pops at the start, long streaks lie on the floor along the path (staggered, thin at both ends), flat dust is kicked along it, and at the stop a skid ring and a fan of dust open",
    layers=[
        Layer("ring",   id="start_ring", role="secondary", z="back", at="a", life=Life(0.0, 0.08, 0.0, 0.2), r=(12, 70), width=9, squash=0.4),
        Layer("lines",  role="primary", plane=G, life=Life(0.0, 0.12, 0.05, 0.3), n=7, width=5, spread=70, dir=0, length=0),
        Layer("dust",   id="dust_start", role="smoke", z="back", at="a", life=Life(0.0, 0.1, 0.05, 0.5), tone="light", reach=100, height=30),
        Layer("ring",   id="stop_ring", role="secondary", z="back", at="b", life=Life(0.1, 0.08, 0.0, 0.2), r=(10, 80), width=10, squash=0.4),
        Layer("star",   id="stop", role="flash", at="b", plane=("ground", 0.4), life=Life(0.1, 0.033, 0.0, 0.1), n=6, arc=(-180, 180), length=70, width=20, even=0.6),
        Layer("dust",   id="dust_stop", role="smoke", z="back", at="b", life=Life(0.1, 0.1, 0.05, 0.55), tone="light", reach=130, height=34),
        Layer("scraps", role="particles", at="b", life=Life(0.1, 0.033, 0.0, 0.6), n=8, arc=(120, 240), speed=(140, 340), gravity=200, floor=True, r0=20)])
EFFECTS = {
    "dash": _dash,
    "blaze": _dash.variant("blaze", title="Lướt lửa", pal="fire", tags=["heavy", "fire"],
        desc="fat burning streaks, flames lick up at the start",
        layers={"lines": {"n": 6, "width": 8, "spread": 60}}),
    "slide": _dash.variant("slide", title="Trượt băng", pal="ice", tags=["heavy", "ice"],
        desc="a slide on ice: very long thin streaks and a crown of crystals at the stop",
        layers={"lines": {"n": 5, "width": 4, "spread": 90}, "dust_start": False}),
    "shadow": _dash.variant("shadow", title="Lướt bóng", pal="shadow", weight="medium", tags=["medium", "dark"],
        desc="two thick dark ribbons and wisps; the stop leaves a dark seal",
        layers={"lines": {"n": 3, "width": 12, "spread": 40}, "dust_start": False, "dust_stop": False, "start_ring": False}),
}
EFFECTS["slide"].layers.append(Layer("crystals", id="stop_ice", role="primary", at="b", life=Life(0.1, 0.1, 0.033, 0.35), n=5, height=70, width=70, fan=110, veil=False))
EFFECTS["blaze"].layers.append(Layer("flames", id="start_fire", role="primary", at="a", life=Life(0.0, 0.1, 0.05, 0.4), n=3, height=60, width=50, fan=70))
EFFECTS["shadow"].layers.append(Layer("embers", role="particles", at="b", life=Life(0.1, 0.05, 0.3, 0.5), n=7, area=(40, 20), rise=(20, 50)))
