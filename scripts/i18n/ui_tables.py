#!/usr/bin/env python3
"""Locale tables and per-surface context for the UI translation script."""

from __future__ import annotations

PLURAL_CATEGORIES = {
    "ja": ["other"],
    "de": ["one", "other"],
    "zh-CN": ["other"],
    "es": ["one", "many", "other"],
    "fr": ["one", "many", "other"],
    "pt-BR": ["one", "many", "other"],
    "ko": ["other"],
    "ru": ["one", "few", "many", "other"],
}

# Russian needs separate few/many forms that DeepL cannot infer from the one/other pair.
RU_PLURALS = {
    "readout.frameCount": {
        "one": "{{count}} кадр",
        "few": "{{count}} кадра",
        "many": "{{count}} кадров",
        "other": "{{count}} кадра",
    },
    "readout.bucketCount": {
        "one": "{{count}} ведро",
        "few": "{{count}} ведра",
        "many": "{{count}} вёдер",
        "other": "{{count}} ведра",
    },
    "readout.binCount": {
        "one": "{{count}} бин",
        "few": "{{count}} бина",
        "many": "{{count}} бинов",
        "other": "{{count}} бина",
    },
    "legend.peaks": {
        "one": "{{count}} пик",
        "few": "{{count}} пика",
        "many": "{{count}} пиков",
        "other": "{{count}} пика",
    },
    "notices.mismatch": {
        "one": "{{count}} параметр отличается — откройте, чтобы увидеть его",
        "few": "{{count}} параметра отличаются — откройте, чтобы увидеть их",
        "many": "{{count}} параметров отличаются — откройте, чтобы увидеть их",
        "other": "{{count}} параметра отличаются — откройте, чтобы увидеть их",
    },
    "subsystem.nodeCount": {
        "one": "{{count}} узел",
        "few": "{{count}} узла",
        "many": "{{count}} узлов",
        "other": "{{count}} узла",
    },
    "subsystem.linkCount": {
        "one": "{{count}} связь",
        "few": "{{count}} связи",
        "many": "{{count}} связей",
        "other": "{{count}} связи",
    },
    "subsystem.open": {
        "one": "{{count}} узел · Открыть",
        "few": "{{count}} узла · Открыть",
        "many": "{{count}} узлов · Открыть",
        "other": "{{count}} узла · Открыть",
    },
    "table.rows": {
        "one": "{{count}} строка",
        "few": "{{count}} строки",
        "many": "{{count}} строк",
        "other": "{{count}} строки",
    },
    "table.open": {
        "one": "{{count}} строка · Открыть",
        "few": "{{count}} строки · Открыть",
        "many": "{{count}} строк · Открыть",
        "other": "{{count}} строки · Открыть",
    },
    "tabs.rowCount": {
        "one": "{{count}} строка",
        "few": "{{count}} строки",
        "many": "{{count}} строк",
        "other": "{{count}} строки",
    },
    "export.outputChannels": {
        "one": "{{count}} выходной канал из графа",
        "few": "{{count}} выходных канала из графа",
        "many": "{{count}} выходных каналов из графа",
        "other": "{{count}} выходных канала из графа",
    },
    "activity.matches": {
        "one": "{{count}} совпадение",
        "few": "{{count}} совпадения",
        "many": "{{count}} совпадений",
        "other": "{{count}} совпадения",
    },
}

# Pure symbols and canonical identifiers that need no API call.
INVARIANT = {
    "RMS", "RMS (lin)", "Peak (lin)", "dBFS", "LUFS", "Hz", "kHz", "MHz", "dB",
    "LU", "FFT", "STFT", "MFCC", "pYIN", "YIN", "BPM", "LRA", "ERB", "Bark",
    "Mel", "sone", "phon", "SMR", "SNR", "SDR", "DC", "MCP", "CLI", "API",
    "JSON", "CSV", "PNG", "WAV", "FLAC", "AIFF", "PCM", "DOT", "UI", "GitHub",
    "Unlicense", "Hey Listen", "Timeline", "Workbench", "Synth", "Filter",
    "macOS", "Windows", "Linux", "s", "ms", "%", "0", "—", "·",
}

# Per-surface context appended to the shared style brief so ambiguous labels, technical
# descriptions and marketing copy each translate in the right register and vocabulary.
SURFACE_CONTEXT = {
    "analyzers": (
        "Frontend namespace `analyzers`: long About-panel descriptions for each audio "
        "analyzer tool. Explain what the tool shows, what it is for and how to read it, "
        "using precise audio-measurement terms. Preserve Markdown emphasis and paragraph "
        "breaks."
    ),
    "annotations": (
        "Frontend namespace `annotations`: the annotations panel and note editor. Users "
        "anchor written annotations to a moment or a range on the Timeline; cover titles, "
        "empty states, hints and actions."
    ),
    "compare": (
        "Frontend namespace `compare`: side-by-side comparison of two open projects or a "
        "saved reference. Covers A/B deltas, alignment and offset, mismatched settings, "
        "and read-only reference snapshots."
    ),
    "errors": (
        "Frontend namespace `errors`: error and validation messages shown in the app. Keep "
        "them concise and actionable: say what went wrong and what to do next."
    ),
    "graphs": (
        "Frontend namespace `graphs`: the Filter and Synth graph editors. Covers node "
        "labels, parameters, ports, subsystems, DOT interchange and graph warnings."
    ),
    "projects": (
        "Frontend namespace `projects`: project lifecycle, the `.heyl` file, save/open "
        "dialogs, undo/redo, storage modes and export actions."
    ),
    "shell": (
        "Frontend namespace `shell`: main window chrome. Covers menus, title bar, sidebar, "
        "toolbar, status messages, Workbench tabs, Timeline controls and keyboard "
        "shortcuts."
    ),
    "landing": (
        "Public website copy for the Hey Listen landing page: navigation, hero, feature "
        "sections, download and footer. Write clear, inviting, confident product copy "
        "without hype; keep feature names and technical terms consistent with the app."
    ),
    "ftl": (
        "Rust Fluent display catalogue (`app.ftl`) shown by the desktop app: menu items, "
        "dialogs, toasts and status messages. Short UI phrases; keep any Fluent "
        "placeholders intact. Analyzer display titles are kept canonical English and are "
        "not translated."
    ),
}


def surface_context(name: str) -> str:
    if name.startswith("app:"):
        key = name[4:]
        return SURFACE_CONTEXT.get(key, f"Application UI namespace `{key}`.")
    return SURFACE_CONTEXT.get(name, "Application UI copy.")
