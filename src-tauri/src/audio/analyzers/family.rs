//! The **result family** of each analyzer: how `run_analysis` shapes it, and whether
//! `maxPoints` is a safe request.
//!
//! An agent should not have to guess whether a tool returns a series, a matrix, or a
//! list of events. The family is part of the catalog (`list_analyzers` /
//! `get_analyzer`) and matches the shaper's arms in
//! [`crate::audio::analysis::shape`].

use super::AnalyzerId;

crate::id_enum! {
    [serde::Serialize, serde::Deserialize]
    [serde(rename_all = "camelCase")]
    /// How a tool's result is shaped on the wire.
    pub enum Family {
        /// Scalars only (level meters, integrated loudness, LRA).
        Scalar,
        /// One scalar per frame, with a time axis (`frameRms`, spectral series, pitch).
        Series,
        /// A spectrum: parallel bin arrays (`freqs` + magnitudes), no time axis.
        Spectrum,
        /// A frame × band matrix (`melSpectrogram`, `mfcc`, `chromagram`, contrast).
        Matrix,
        /// A frame × bin heatmap with a scaled hop (`spectrogram`).
        Spectrogram,
        /// A time axis plus detected event lists (`tempo`, `onsets`, `downbeats`).
        Events,
        /// Detected note records with spans and gaps (`noteMetrics`).
        Notes,
    }
}

impl Family {
    /// Whether `maxPoints` is meaningful for this family. Event/note lists are never
    /// thinned (that would drop events), and scalars have no arrays.
    pub fn decimatable(self) -> bool {
        matches!(
            self,
            Family::Series
                | Family::Spectrum
                | Family::Matrix
                | Family::Spectrogram
                | Family::Events
        )
    }
}

/// The family for an analyzer id.
pub fn family_of(id: AnalyzerId) -> Family {
    match id {
        AnalyzerId::Levels | AnalyzerId::LoudnessIntegrated | AnalyzerId::LoudnessRange => {
            Family::Scalar
        }
        AnalyzerId::Spectrum => Family::Spectrum,
        AnalyzerId::Masking => Family::Spectrum,
        AnalyzerId::Spectrogram => Family::Spectrogram,
        AnalyzerId::MelSpectrogram
        | AnalyzerId::Mfcc
        | AnalyzerId::Chromagram
        | AnalyzerId::SpectralContrast
        | AnalyzerId::CriticalBands
        | AnalyzerId::SpecificLoudness => Family::Matrix,
        AnalyzerId::NoteMetrics => Family::Notes,
        AnalyzerId::Tempo | AnalyzerId::Onsets | AnalyzerId::Downbeats => Family::Events,
        AnalyzerId::Waveform
        | AnalyzerId::FrameRms
        | AnalyzerId::SpectralCentroid
        | AnalyzerId::SpectralFlux
        | AnalyzerId::SpectralRolloff
        | AnalyzerId::SpectralFlatness
        | AnalyzerId::SpectralBandwidth
        | AnalyzerId::SpectralEntropy
        | AnalyzerId::SpectralCrest
        | AnalyzerId::HarmonicRatio
        | AnalyzerId::ZeroCrossingRate
        | AnalyzerId::Modulation
        | AnalyzerId::PitchPyin
        | AnalyzerId::PitchYin
        | AnalyzerId::PitchAutocorr
        | AnalyzerId::LoudnessMomentary
        | AnalyzerId::Loudness
        | AnalyzerId::Sharpness
        | AnalyzerId::Roughness
        | AnalyzerId::FluctuationStrength
        | AnalyzerId::Tonality
        | AnalyzerId::Spatial
        | AnalyzerId::RawSamples => Family::Series,
    }
}

/// Tool-specific guidance that is longer than the one-line catalog description.
///
/// The two segmentation tools are the ones agents most often confuse: spectral-flux
/// peaks are not gated sound events, and the gated segmenter is `noteMetrics`.
pub fn about(id: AnalyzerId) -> Option<&'static str> {
    match id {
        AnalyzerId::Onsets => Some(
            "Spectral-flux onset peaks: each entry is a frame where the spectrum changed \
             sharply. The detector is not gated, so noise can produce events (roughly \
             nine per second on a quiet field recording). Use `noteMetrics` for gated \
             sound segments with start/end/duration, or `frameRms` to inspect the \
             envelope directly.",
        ),
        AnalyzerId::NoteMetrics => Some(
            "Gated sound events: contiguous above-threshold runs with hysteresis, a \
             minimum note/gap, per-note level and envelope, f0, and voice-quality \
             proxies. This is the segmentation tool for calls/syllables. Set \
             `syllableGapMs` to also return `syllables` (adjacent notes merged across a \
             short gap); the note spans are unchanged, and amplitude belongs to the \
             syllable rather than an individual note. Pair it with `frameRms` (a 10 ms/\
             5 ms linear envelope) to see what the gate sees.",
        ),
        AnalyzerId::FrameRms => Some(
            "A linear amplitude envelope in dBFS at a fine hop (default 10 ms frame / \
             5 ms hop). Use this to inspect or threshold sound events; \
             `loudnessMomentary` is a 400 ms EBU R128 block by default and smears short \
             calls. Set `gateDb` (with an optional `gateFloorDb`) to turn frames far below \
             the window peak into gaps, so pre-roll and background are excluded.",
        ),
        AnalyzerId::HarmonicRatio => Some(
            "Max normalized autocorrelation over the f0 search range — **not HNR in dB**. \
             It measures periodicity at the best-matching lag, so broadband noise can \
             score high, and per-cycle jitter or detune barely move it. Use \
             `spectralFlatness` for noisiness and the per-note `hnrProxy` only as the \
             same correlation proxy. Set `gateDb` to exclude background frames.",
        ),
        AnalyzerId::PitchPyin | AnalyzerId::PitchYin | AnalyzerId::PitchAutocorr => Some(
            "A median f0 is only a pitch when enough frames are voiced: below **8 voiced \
             frames** `f0Reliable` is 0 and the summary omits `medianF0Hz`/`meanF0Hz` \
             (the track itself is still returned). Read `voicedFrames` and \
             `voicedFraction` before trusting a track, especially for noisy or \
             intermittent recordings.",
        ),
        AnalyzerId::Modulation => Some(
            "AM and FM spectra over the same rate axis. The FM half needs a voiced run at \
             least `minVoicedSecs` long whose cents track is not a staircase of a few \
             quantized levels; otherwise `fmReliable` is 0 and `fmDb`/`fmPeaks`/\
             `fmRateHz` stay empty (the cents spread is still reported). A steady run is \
             reliable and simply reports no rate.",
        ),
        AnalyzerId::RawSamples => Some(
            "The raw PCM samples of the conditioned window, one value per sample (a \
             `Series` with a time axis at sample resolution). Thin it with `maxPoints` \
             before a Rhai node or visualizer sees it; `waveform` is the bucketed \
             envelope instead.",
        ),
        AnalyzerId::LoudnessMomentary => Some(
            "EBU R128 momentary loudness over time. The default 400 ms block is useful \
             for programme loudness, not for finding call boundaries; lower `windowMs` \
             or use `frameRms` when short events matter.",
        ),
        AnalyzerId::Spatial => Some(
            "Mid/side levels and the normalized inter-channel correlation of the left/right \
             pair, read before the shared channel selector, so a stereo source is required \
             (a mono source returns an error). These are acoustic cues: they describe \
             stereo structure, not a perceived width, which also depends on playback \
             configuration and listening conditions.",
        ),
        AnalyzerId::CriticalBands => Some(
            "Rectangular bin-assignment integration of the spectrum into Bark or ERB bands \
             — not a physiological overlapping auditory-filterbank model. Band boundaries \
             are regenerated from the requested frequency range and coarsened by a cap, so \
             changing the range repartitions the bands. Values are summed spectral power \
             on the digital-level reference (dBFS), not joules or a power spectral density.",
        ),
        AnalyzerId::Loudness => Some(
            "Stationary sone/phon per analysis frame, using the selected `loudnessModel`: \
             Moore–Glasberg (the ISO 532-2 family, a published approximation) or Zwicker \
             (ISO 532-1 stationary). Per-frame values are not a time-varying loudness \
             model, and free-field/diotic assumptions remain for arbitrary recordings. \
             `N5` is an upper-tail statistic (the level exceeded 5% of the time). \
             `calibrationDbSpl` is the RMS dB SPL of digital full scale (a full-scale sine \
             reads 3.01 dB below it); at 0 the sones are relative, not absolute.",
        ),
        AnalyzerId::SpecificLoudness => Some(
            "The `N'(z)` specific-loudness distribution per analysis frame, on the axis of \
             the selected `loudnessModel`: Moore–Glasberg reports ERB bands in **sone/Cam** \
             (one ear before binaural inhibition, per the ISO 532-2 convention, so its Cam \
             integral is the `loudness` total divided by the two-ear gain); Zwicker (ISO \
             532-1) reports the 240 Bark samples in **sone/Bark**. Do not relabel one axis \
             as the other without the Jacobian. It inherits the model's frequency-range \
             and calibration limits: `calibrationDbSpl` is the RMS dB SPL of digital full \
             scale (a full-scale sine reads 3.01 dB below it), and 0 gives relative values.",
        ),
        AnalyzerId::Sharpness => Some(
            "Perceived sharpness in acum, computed per DIN 45692 from the ISO 532-1 \
             Zwicker specific-loudness pattern `N'(z)` on the 240-sample Bark grid (always \
             Zwicker, independent of the `loudnessModel` option). Silence has no defined \
             sharpness and may return `null`. `calibrationDbSpl` is the RMS dB SPL of \
             digital full scale (a full-scale sine reads 3.01 dB below it); at 0 the acum \
             values are relative.",
        ),
        AnalyzerId::Roughness => Some(
            "A custom auditory-band envelope model: band envelopes are modulation-filtered \
             near 70 Hz and combined into asper-labelled relative units. It is fitted to a \
             reference stimulus and is **not** a validated Daniel–Weber or ECMA-418-2 \
             implementation; acoustic calibration alone does not validate the values. \
             Steady low-frequency carriers can leave envelope ripple, and long windows \
             widen the envelope hop and can alias modulation.",
        ),
        AnalyzerId::FluctuationStrength => Some(
            "The roughness pipeline with a 4 Hz modulation weighting, reported in vacil. \
             This is a custom band-envelope model, **not** validated \
             Osses–García–Kohlrausch output; slow-rate accuracy beyond the fitted anchor \
             is unvalidated. It shares the duration-dependent decimation and out-of-band \
             leakage of `roughness`, and a 0.5 s integration window spans only two 4 Hz \
             periods.",
        ),
        AnalyzerId::Masking => Some(
            "A codec-style masking estimate: the window-averaged spectrum's tonal/non-tonal \
             maskers, spread over Bark distance and combined with the threshold in quiet. \
             It is **not** a universal model of human detection and does not estimate \
             instantaneous or temporal masking. `Tq` is always dB SPL; `calibrationDbSpl` \
             is the RMS dB SPL of digital full scale (a full-scale sine reads 3.01 dB below \
             it), and at 0 the dBFS spectrum and the dB SPL threshold are mixed, so a \
             negative SMR does not by itself prove inaudibility.",
        ),
        AnalyzerId::Tonality => Some(
            "The share of spectral power in tonal bins, a dimensionless 0–1 custom proxy. \
             It is **not** standardized perceptual tonality, tone-to-noise ratio or \
             prominence ratio; the value depends on how a tonal line is detected (the \
             retained peak bins). A common `calibrationDbSpl` offset cancels from the \
             ratio, so calibration does not turn it into a perceptual unit.",
        ),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::audio::analyzers::ANALYZERS;

    #[test]
    fn every_analyzer_has_a_family() {
        for analyzer in ANALYZERS.iter() {
            // The match is exhaustive by construction; this pins the interesting ones.
            assert!(!family_of(analyzer.id).as_ref().is_empty());
        }
        assert_eq!(family_of(AnalyzerId::NoteMetrics), Family::Notes);
        assert_eq!(family_of(AnalyzerId::Onsets), Family::Events);
        assert_eq!(family_of(AnalyzerId::Mfcc), Family::Matrix);
        assert_eq!(family_of(AnalyzerId::Spectrogram), Family::Spectrogram);
        assert_eq!(family_of(AnalyzerId::PitchPyin), Family::Series);
        assert_eq!(family_of(AnalyzerId::Levels), Family::Scalar);
    }

    #[test]
    fn event_lists_are_not_decimatable() {
        assert!(!Family::Notes.decimatable());
        assert!(!Family::Scalar.decimatable());
        assert!(Family::Series.decimatable());
        assert!(Family::Events.decimatable());
    }

    #[test]
    fn segmentation_tools_explain_themselves() {
        assert!(about(AnalyzerId::Onsets).is_some_and(|text| text.contains("noteMetrics")));
        assert!(about(AnalyzerId::NoteMetrics).is_some_and(|text| text.contains("frameRms")));
        assert!(about(AnalyzerId::Spectrum).is_none());
    }

    #[test]
    fn harmonic_ratio_is_not_described_as_hnr_in_db() {
        let text = about(AnalyzerId::HarmonicRatio).expect("harmonicRatio guidance");
        assert!(text.contains("not HNR in dB"), "{text}");
        assert!(text.contains("spectralFlatness"), "{text}");
    }

    #[test]
    fn pitch_and_modulation_explain_their_reliability_flags() {
        for id in [
            AnalyzerId::PitchPyin,
            AnalyzerId::PitchYin,
            AnalyzerId::PitchAutocorr,
        ] {
            let text = about(id).expect("pitch guidance");
            assert!(text.contains("f0Reliable"), "{id}: {text}");
        }
        let modulation = about(AnalyzerId::Modulation).expect("modulation guidance");
        assert!(modulation.contains("fmReliable"), "{modulation}");
        let notes = about(AnalyzerId::NoteMetrics).expect("note guidance");
        assert!(notes.contains("syllableGapMs"), "{notes}");
    }

    #[test]
    fn perception_models_state_their_identity_and_limits() {
        for id in [
            AnalyzerId::CriticalBands,
            AnalyzerId::Loudness,
            AnalyzerId::SpecificLoudness,
            AnalyzerId::Sharpness,
            AnalyzerId::Roughness,
            AnalyzerId::FluctuationStrength,
            AnalyzerId::Masking,
            AnalyzerId::Tonality,
        ] {
            let text = about(id).unwrap_or_default();
            assert!(!text.is_empty(), "{id} has no caveat text");
        }
        assert!(about(AnalyzerId::Loudness).unwrap().contains("5%"));
        assert!(about(AnalyzerId::SpecificLoudness)
            .unwrap()
            .contains("sone/Cam"));
        assert!(about(AnalyzerId::Sharpness).unwrap().contains("DIN 45692"));
        assert!(about(AnalyzerId::Roughness).unwrap().contains("ECMA-418-2"));
        assert!(about(AnalyzerId::Masking).unwrap().contains("negative SMR"));
    }
}
