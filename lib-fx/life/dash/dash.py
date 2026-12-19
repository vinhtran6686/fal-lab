"""lib-fx / life / dash: a quick move along the floor, for a high camera (fxkit; kinds `lines`, `puffs`, `ring`). a = where the mover starts, b = where it stops.
Research notes: in a top-down view a dash reads from (1) a burst at the start, (2) long streaks lying on the ground along the path, (3) low flat dust kicked behind,
(4) a skid / stop ring where it ends. Everything lies on the floor plane (k about 0.45); nothing stands up except the stop burst."""
from fxkit import Effect, Layer, Life

TAGS = ["life", "dash", "one-shot", "anchor:feet", "topdown"]
G = ("ground", 0.45)
_dash = Effect("dash", title="Lướt gió", space="span", weight="heavy", pal="wind", reach=260, extent=240, glow=None,
    tags=["topdown", "heavy", "ground", "ref-2026-12-17", "refstyle"],
    desc="redrawn with the reference formula (footstep and fall-dust sheet): flat cartoon dust only, no glow: a dust kick at the start (mid-grey back "
         "domes on a flat bottom, cream front lobes, curl hooks, a few loose puffs), two small footstep puffs along the path, and at the stop a wide "
         "fall-dust cloud of three groups that lingers, lifts a little and breaks into loose puffs",
    layers=[
        Layer("rf_dust", id="dust_start", role="core", at="a", life=Life(0.0, 0.08, 0.05, 0.45), reach=44, height=28, groups=1, puffs=2),
        Layer("rf_dust", id="step1", role="secondary", at=("path", 0.35), life=Life(0.04, 0.06, 0.03, 0.35), reach=24, height=16, groups=1, puffs=1, curls=1),
        Layer("rf_dust", id="step2", role="secondary", at=("path", 0.68), life=Life(0.07, 0.06, 0.03, 0.35), reach=26, height=18, groups=1, puffs=1, curls=1),
        Layer("rf_dust", id="dust_stop", role="primary", at="b", life=Life(0.1, 0.1, 0.08, 0.55), reach=80, height=44, groups=3, puffs=3),
        Layer("rf_dust", id="haze", role="smoke", at="b", z="back", life=Life(0.13, 0.15, 0.1, 0.7), reach=110, height=26, groups=2, front=False, curls=0)])
EFFECTS = {
    "dash": _dash,
    "blaze": _dash.variant("blaze", title="Lướt lửa", pal="fire", tags=["heavy", "fire"],
        desc="the dash in warm, sooty dust with pale yellow welding sparks thrown from every step and a spray of sparks at the stop",
        layers={"dust_start": {"tone": "warm"}, "step1": {"tone": "warm"}, "step2": {"tone": "warm"}, "dust_stop": {"tone": "dark"}, "haze": {"tone": "dark"}}),
    "slide": _dash.variant("slide", title="Lướt nước", pal="ice", tags=["heavy", "water"],
        desc="a dash through shallow water (footstep and fall-splash water rows): a water crown kicked at the start, small splashes on the steps and a big "
             "crown of curved blades with thrown drops at the stop",
        layers={"dust_start": False, "step1": False, "step2": False, "dust_stop": False, "haze": False}),
    "shadow": _dash.variant("shadow", title="Lướt bóng", pal="shadow", weight="medium", tags=["medium", "dark"],
        desc="the same flat cartoon dust in dark violet greys",
        layers={"dust_start": {"tone": "dark"}, "step1": {"tone": "dark"}, "step2": {"tone": "dark"}, "dust_stop": {"tone": "dark"}, "haze": {"tone": "dark"}}),
}
EFFECTS["blaze"].layers += [
    Layer("rf_sparks", id="sparks_go", role="particles", at="a", life=Life(0.0, 0.05, 0.1, 0.4), n=8, speed=170, spread=(-170, -100)),
    Layer("rf_sparks", id="sparks_stop", role="flash", at="b", life=Life(0.1, 0.05, 0.1, 0.45), n=10, speed=200)]
EFFECTS["slide"].layers += [
    Layer("rf_splash", id="splash_go", role="core", at="a", life=Life(0.0, 0.08, 0.05, 0.4), reach=36, height=34, tongues=5, drops=4),
    Layer("rf_splash", id="step1", role="secondary", at=("path", 0.35), life=Life(0.04, 0.06, 0.03, 0.3), reach=20, height=20, tongues=4, drops=2),
    Layer("rf_splash", id="step2", role="secondary", at=("path", 0.68), life=Life(0.07, 0.06, 0.03, 0.3), reach=22, height=22, tongues=4, drops=2),
    Layer("rf_splash", id="splash_stop", role="primary", at="b", life=Life(0.1, 0.1, 0.05, 0.45), reach=70, height=70, tongues=8, drops=10),
    Layer("rf_splash", id="rebound", role="smoke", at="b", life=Life(0.2, 0.08, 0.05, 0.5), reach=34, height=34, tongues=5, drops=6)]
