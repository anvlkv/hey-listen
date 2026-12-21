//! Finding the running app's endpoint: the advertisement in the MCP settings store.
//!
//! Split from [`super`] because "where the app publishes itself" is a separate concern
//! from the byte pump.

use std::path::Path;

use crate::mcp::advertise::{self, Advertisement};
use crate::mcp::coop;

/// Read the advertised endpoint from the app data dir.
pub(super) fn read_advertisement() -> std::io::Result<Advertisement> {
    let path = advertise::store_path().ok_or_else(|| {
        std::io::Error::new(
            std::io::ErrorKind::NotFound,
            "could not resolve the app data directory",
        )
    })?;
    read_advertisement_at(&path)
}

/// Read the co-op endpoint's advertisement from the app data dir.
pub(super) fn read_coop_advertisement() -> std::io::Result<Advertisement> {
    let path = advertise::store_path().ok_or_else(|| {
        std::io::Error::new(
            std::io::ErrorKind::NotFound,
            "could not resolve the app data directory",
        )
    })?;
    read_coop_advertisement_at(&path)
}

/// Read the co-op advertisement at `path`.
pub(super) fn read_coop_advertisement_at(path: &Path) -> std::io::Result<Advertisement> {
    coop::read_at(path)
        .map(|advert| Advertisement {
            bound_port: advert.bound_port,
            pid: advert.pid,
            binary: advert.binary,
        })
        .map_err(|err| {
            std::io::Error::new(
                err.kind(),
                format!(
                    "co-op mode is off in Hey Listen, or the app isn't running ({})",
                    path.display()
                ),
            )
        })
}

/// Read the advertisement at `path` (shared with the bridge's attach loop, which must
/// re-read it when a restarted app has published a new endpoint).
pub(super) fn read_advertisement_at(path: &Path) -> std::io::Result<Advertisement> {
    advertise::read_at(path).map_err(|err| {
        std::io::Error::new(
            err.kind(),
            format!(
                "MCP is off in Hey Listen, or the app isn't running ({})",
                path.display()
            ),
        )
    })
}
