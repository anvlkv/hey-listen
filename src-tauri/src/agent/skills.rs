//! The bundled skill documents exposed to the built-in agent (`read_skill`).
//!
//! The same `audio-analysis` and `rhai` markdown files the MCP popover's **Install
//! skills** copies ship with the app. Loading all of them into every run would spend
//! thousands of tokens on docs the model usually does not need, so the agent reads them
//! on demand: `read_skill { skill, file? }` returns one file plus the skill's file list.
//! The tool is agent-only (not part of the MCP catalog) and reads nothing outside the
//! bundled skill directories.

use std::path::{Path, PathBuf};

use rig::message::ToolName;
use rig::tool::{DynamicTool, ToolExecutionError, ToolOutput};
use serde_json::{json, Value};
use strum::VariantNames;

crate::id_enum! {
    kebab_case
    []
    []
    /// One bundled skill directory the built-in agent can read.
    pub enum SkillName {
        AudioAnalysis,
        Rhai,
    }
}

crate::wire_id!(SkillName, "bundled skill");

const DEFAULT_FILE: &str = "SKILL.md";

/// The `read_skill` dynamic tool rooted at the bundled skills directory.
pub fn tool(root: PathBuf) -> DynamicTool {
    let name = ToolName::new("read_skill").expect("valid tool name");
    let description = "Read a bundled Hey Listen skill document (`audio-analysis` or \
        `rhai`). `SKILL.md` is the skill's index; pass `file` for a sibling markdown file \
        it names. Use this when you need the complete analyzer catalog, graph conventions \
        or the full Rhai contract.";
    let parameters = json!({
        "type": "object",
        "properties": {
            "skill": {
                "type": "string",
                "enum": SkillName::VARIANTS,
                "description": "The bundled skill to read."
            },
            "file": {
                "type": "string",
                "description": "Markdown file inside the skill (default SKILL.md)."
            }
        },
        "required": ["skill"],
        "additionalProperties": false
    });
    DynamicTool::new(name, description, parameters, move |args| {
        let root = root.clone();
        Box::pin(async move {
            let doc = read_doc(&root, &args).map_err(ToolExecutionError::other)?;
            Ok(ToolOutput::json(doc))
        })
    })
}

/// Resolve one `read_skill` argument pair into the returned JSON payload.
fn read_doc(root: &Path, args: &Value) -> Result<Value, String> {
    let raw = args
        .get("skill")
        .and_then(Value::as_str)
        .ok_or_else(|| "`skill` is required".to_string())?;
    let skill: SkillName = raw.parse().map_err(|_| {
        format!(
            "unknown skill `{raw}` (expected one of {})",
            SkillName::VARIANTS.join(", ")
        )
    })?;
    let file = args
        .get("file")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .unwrap_or(DEFAULT_FILE);
    if !valid_file_name(file) {
        return Err("`file` must be a markdown filename inside the skill".to_string());
    }
    let dir = root.join(skill.as_ref());
    let files = markdown_files(&dir);
    let content = std::fs::read_to_string(dir.join(file)).map_err(|_| {
        format!(
            "no skill file `{file}` in `{skill}` (available: {})",
            files.join(", ")
        )
    })?;
    Ok(json!({
        "skill": skill,
        "file": file,
        "files": files,
        "content": content,
    }))
}

/// A bare markdown filename: no path separators, no traversal.
fn valid_file_name(file: &str) -> bool {
    file.ends_with(".md")
        && file.len() <= 64
        && !file.starts_with('.')
        && !file.contains("..")
        && file
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_' | b'.'))
}

/// The markdown files one skill directory holds, sorted.
fn markdown_files(dir: &Path) -> Vec<String> {
    let mut files: Vec<String> = std::fs::read_dir(dir)
        .map(|entries| {
            entries
                .filter_map(Result::ok)
                .map(|entry| entry.path())
                .filter(|path| path.is_file())
                .filter(|path| path.extension().and_then(|ext| ext.to_str()) == Some("md"))
                .filter_map(|path| {
                    path.file_name()
                        .and_then(|name| name.to_str())
                        .map(str::to_string)
                })
                .collect()
        })
        .unwrap_or_default();
    files.sort();
    files
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicU64, Ordering};

    static NEXT_DIR: AtomicU64 = AtomicU64::new(0);

    fn fixture() -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "hey-listen-agent-skills-{}-{}",
            std::process::id(),
            NEXT_DIR.fetch_add(1, Ordering::Relaxed)
        ));
        let _ = std::fs::remove_dir_all(&dir);
        for (skill, file, body) in [
            ("audio-analysis", "SKILL.md", "# router"),
            ("audio-analysis", "mcp.md", "# mcp"),
            ("rhai", "SKILL.md", "# rhai"),
        ] {
            let skill_dir = dir.join(skill);
            std::fs::create_dir_all(&skill_dir).expect("dir");
            std::fs::write(skill_dir.join(file), body).expect("write");
        }
        dir
    }

    #[test]
    fn a_sentinel_name_reads_its_default_file_and_lists_siblings() {
        let root = fixture();
        let doc = read_doc(&root, &json!({ "skill": "audio-analysis" })).expect("read");
        assert_eq!(doc["skill"], "audio-analysis");
        assert_eq!(doc["file"], "SKILL.md");
        assert_eq!(doc["content"], "# router");
        assert_eq!(doc["files"], json!(["SKILL.md", "mcp.md"]));

        let mcp = read_doc(
            &root,
            &json!({ "skill": "audio-analysis", "file": "mcp.md" }),
        )
        .expect("read file");
        assert_eq!(mcp["content"], "# mcp");
        let _ = std::fs::remove_dir_all(&root);
    }

    #[test]
    fn unknown_skills_missing_files_and_traversal_are_refused() {
        let root = fixture();
        let error = read_doc(&root, &json!({ "skill": "nope" })).unwrap_err();
        assert!(error.contains("unknown skill"), "{error}");
        let error = read_doc(&root, &json!({ "skill": "rhai", "file": "mcp.md" })).unwrap_err();
        assert!(error.contains("available: SKILL.md"), "{error}");
        let error = read_doc(
            &root,
            &json!({ "skill": "rhai", "file": "../audio-analysis/SKILL.md" }),
        )
        .unwrap_err();
        assert!(error.contains("markdown filename"), "{error}");
        let _ = std::fs::remove_dir_all(&root);
    }
}
