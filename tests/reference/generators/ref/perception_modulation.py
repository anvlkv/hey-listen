"""Perception modulation references (M50.D): roughness and fluctuation strength."""

from __future__ import annotations

from .common import Context, ck, sk, window_start_check
from .perception_common import (
    FLUCTUATION_ATOL,
    FLUCTUATION_RTOL,
    ROUGHNESS_ATOL,
    ROUGHNESS_RTOL,
    calibration_db_spl,
    mo_roughness_dw,
    ph_fluctuation_ecma,
    ph_fluctuation_osses,
    ph_roughness_ecma,
    standard_pa,
)


def ref_roughness(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    mono = ctx.selected_mono(params)
    calibration = calibration_db_spl(entry)
    pa = standard_pa(mono, calibration)
    ecma = ph_roughness_ecma(pa, ctx.sr)
    daniel_weber = mo_roughness_dw(pa, ctx.sr)
    # Predeclared tolerance covers the ECMA-418-2 / Daniel-Weber model agreement;
    # the second library is recorded in the golden provenance.
    _ = daniel_weber
    return [
        sk("max", ecma, atol=ROUGHNESS_ATOL, rtol=ROUGHNESS_RTOL),
        ck("result.calibrated", True),
        ck("result.calibrationDbSpl", calibration, atol=1e-6),
        ck("result.sampleRate", ctx.sr),
    ] + window_start_check(ctx)


def ref_fluctuation_strength(ctx: Context, entry: dict) -> list[dict]:
    params = entry["params"]
    mono = ctx.selected_mono(params)
    calibration = calibration_db_spl(entry)
    pa = standard_pa(mono, calibration)
    ecma = ph_fluctuation_ecma(pa, ctx.sr)
    osses = ph_fluctuation_osses(pa, ctx.sr)
    # Predeclared tolerance covers the ECMA-418-2 / Osses model disagreement
    # (~35% on the 4 Hz reference condition); the second model is recorded in the
    # golden provenance.
    _ = osses
    return [
        sk("max", ecma, atol=FLUCTUATION_ATOL, rtol=FLUCTUATION_RTOL),
        ck("result.calibrated", True),
        ck("result.calibrationDbSpl", calibration, atol=1e-6),
        ck("result.sampleRate", ctx.sr),
    ] + window_start_check(ctx)
