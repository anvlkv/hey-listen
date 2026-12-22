//! Install the bundled agent skills into a user-chosen folder (M48.C.5).
//!
//! The skills ship as a Tauri resource: `bundle.resources` in `tauri.conf.json`
//! lists `../.agents/skills/*/*.md`, which the bundler stages under
//! `$RESOURCE/_up_/.agents/skills/<name>/` (the bundler's `_up_` spelling for the
//! `../` prefix). `tauri dev` builds stage the same tree next to the executable, and a
//! debug build that has neither falls back to the checkout's `.agents/skills` via
//! `CARGO_MANIFEST_DIR`.
//!
//! The copy itself is `std::fs`, so the frontend needs no `fs` capability; the
//! destination is chosen with the existing `pick_directory` command.

use std::fs;
use std::path::{Path, PathBuf};

use serde::Serialize;
use tauri::{AppHandle, Manager, Runtime};

/// The summary of a skill copy: what was written and where.
#[derive(Debug, Clone, Serialize, ts_rs::TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct CopiedSkills {
    /// How many skill directories were copied (each with at least one `.md`).
    pub skills: usize,
    /// How many `.md` files were written.
    pub files: usize,
    /// The destination directory the skills were copied into.
    pub destination: String,
}

#[derive(Debug, thiserror::Error)]
pub enum SkillsError {
    #[error("could not copy the bundled skills: {0}")]
    Io(#[from] std::io::Error),
    #[error("the bundled skills were not found")]
    SourceMissing,
}

serialize_error_as_string!(SkillsError);

/// The directory holding one subdirectory per bundled skill.
///
/// Prefers the bundled resource (`$RESOURCE/_up_/.agents/skills`), and in a debug
/// build falls back to the checkout's `.agents/skills` when no bundle is staged.
pub(crate) fn bundled_skills_dir<R: Runtime>(app: &AppHandle<R>) -> Option<PathBuf> {
    if let Ok(resources) = app.path().resource_dir() {
        let bundled = resources.join("_up_").join(".agents").join("skills");
        if bundled.is_dir() {
            return Some(bundled);
        }
    }
    #[cfg(debug_assertions)]
    {
        let dev = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("..")
            .join(".agents")
            .join("skills");
        if dev.is_dir() {
            return Some(dev);
        }
    }
    None
}

/// Copy the bundled skills' `*.md` files into `destination`, preserving each `<name>/`
/// subdirectory, and report how many skills and files were copied.
#[tauri::command]
pub fn copy_skills(app: AppHandle, destination: String) -> Result<CopiedSkills, SkillsError> {
    let source = bundled_skills_dir(&app).ok_or(SkillsError::SourceMissing)?;
    let (skills, files) = copy_skill_tree(&source, Path::new(&destination))?;
    Ok(CopiedSkills {
        skills,
        files,
        destination,
    })
}

/// Copy `<source>/<name>/*.md` to `<destination>/<name>/`, returning the skill and file
/// counts. Only top-level `.md` files inside each skill directory are copied.
fn copy_skill_tree(source: &Path, destination: &Path) -> std::io::Result<(usize, usize)> {
    let mut skills = 0;
    let mut files = 0;
    for entry in fs::read_dir(source)? {
        let entry = entry?;
        let path = entry.path();
        if !path.is_dir() {
            continue;
        }
        let skill_dest = destination.join(entry.file_name());
        let mut copied_here = 0;
        for file in fs::read_dir(&path)? {
            let file = file?;
            let file_path = file.path();
            let is_markdown = file_path.is_file()
                && file_path.extension().and_then(|ext| ext.to_str()) == Some("md");
            if !is_markdown {
                continue;
            }
            fs::create_dir_all(&skill_dest)?;
            fs::copy(&file_path, skill_dest.join(file.file_name()))?;
            copied_here += 1;
        }
        if copied_here > 0 {
            skills += 1;
            files += copied_here;
        }
    }
    Ok((skills, files))
}
