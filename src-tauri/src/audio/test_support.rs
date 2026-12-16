//! Shared helpers for unit tests across the audio modules.

/// Write a generated catalog to `src/bindings/<name>` (ts-rs cannot export values, only
/// types). `TS_RS_EXPORT_DIR` is resolved relative to the repo root, as ts-rs and cargo
/// tests may run from `src-tauri/`.
pub(crate) fn write_binding<T: serde::Serialize>(name: &str, value: &T) -> std::path::PathBuf {
    let mut dir = std::path::PathBuf::from(
        std::env::var("TS_RS_EXPORT_DIR").unwrap_or_else(|_| "src/bindings".to_string()),
    );
    if dir.is_relative() {
        dir = std::path::PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .expect("repo root")
            .join(dir);
    }
    std::fs::create_dir_all(&dir).expect("bindings dir");
    let path = dir.join(name);
    let text = serde_json::to_string_pretty(value).expect("catalog json");
    std::fs::write(&path, format!("{text}\n")).expect("write catalog");
    path
}
