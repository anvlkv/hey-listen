//! The perception calibration convention shared by the analysis unit tests.

/// The peak amplitude a sine at `db_spl` needs under `calibration` dB SPL.
///
/// The calibration follows the standard **RMS** convention: `calibration` is the RMS
/// dB SPL of digital full scale (digital RMS 1.0), so the digital RMS of `db_spl` is
/// `10^(-(calibration - db_spl)/20)` and a sine's peak is √2 times its RMS.
pub(crate) fn peak_amplitude_for_spl(db_spl: f32, calibration: f32) -> f32 {
    let rms = 10f32.powf(-(calibration - db_spl) / 20.0);
    rms * 2f32.sqrt()
}
